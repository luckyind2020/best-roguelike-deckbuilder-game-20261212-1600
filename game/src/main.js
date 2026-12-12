// Drownlight — UI, input and screen flow. Rules live in engine.js, content in
// data.js, artwork in art.js, sound in audio.js. The stage is a fixed
// 1280x720 canvas scaled to fit the window; every screen re-renders from
// state, and combat actions return presentation events that we animate here.
//
// URL parameters: ?seed=N makes a run deterministic; ?shot=map|combat|reward|boss
// stages a seeded mid-run state for screenshots.

import { seedFromUrl, shotFromUrl } from './rng.js';
import {
  CARD_BY_ID, ENEMY_BY_ID, EVENTS, POTION_BY_ID, RELIC_BY_ID, STATUS,
  cardCost, cardText,
} from './data.js';
import {
  FLOORS, applyEventChoice, canAffordChoice, combatGold, endTurn, gainGold,
  gainRelic, genShop, hasRelic, heal, intentDamage, newRun, playCard,
  reachableNodes, rollCardRewards, rollPotion, rollRelic, startCombat, usePotion,
} from './engine.js';
import { NODE_ICONS, NODE_NAMES, backdrop, cardArt, enemyArt, heroArt } from './art.js';
import { isMuted, setMuted, sfx } from './audio.js';

const stage = document.getElementById('stage');

const S = {
  screen: 'title', // title | map | combat | reward | shop | rest | event | treasure | end
  run: null, combat: null, shop: null, reward: null, event: null, treasure: null,
  overlay: null, // null | 'deck' | 'help' | 'pile-draw' | 'pile-discard' | 'pick-upgrade' | 'pick-remove'
  selected: null, // hand index awaiting a target
  potionAim: null, // potion index awaiting a target
  busy: false, log: [], endKind: null, notice: '',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (v, max) => Math.max(0, Math.min(100, (v / max) * 100));

// ---------------------------------------------------------------- scaling
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

// ---------------------------------------------------------------- fragments
function cardHtml(inst, { key = null, playable = null, extra = '', attrs = '' } = {}) {
  const def = CARD_BY_ID[inst.id];
  const cls = ['card', `rarity-${def.rarity}`, extra,
    playable === true ? 'playable' : playable === false ? 'unplayable' : ''].join(' ');
  return `<div class="${cls}" ${attrs} data-card-id="${def.id}">
    <div class="cost-orb">${cardCost(inst)}</div>
    ${inst.up ? '<div class="up-badge">✦+</div>' : ''}
    <div class="card-inner">
      <div class="card-name">${esc(def.name)}${inst.up ? ' +' : ''}</div>
      <div class="card-art">${cardArt(def.art)}</div>
      <div class="card-type">${def.type}</div>
      <div class="card-text">${cardText(inst)}</div>
      <div class="card-flavor">${esc(def.flavor)}</div>
    </div>
    ${key !== null ? `<div class="key-hint">${key}</div>` : ''}
  </div>`;
}

function statusChips(status) {
  return Object.entries(status)
    .filter(([k, v]) => v > 0 && STATUS[k])
    .map(([k, v]) => `<span class="status-chip ${k}" data-tip="${STATUS[k].name}: ${STATUS[k].blurb}">${STATUS[k].icon} ${STATUS[k].name} ${v}</span>`)
    .join('');
}

function hudHtml() {
  const run = S.run;
  if (!run) return '';
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<div class="relic-chip" data-tip="${esc(r.name)} — ${esc(r.text)}">${r.icon}</div>`;
  }).join('');
  const vials = Array.from({ length: run.potionSlots }, (_, i) => {
    const id = run.potions[i];
    if (!id) return '<div class="vial-chip empty" data-tip="Empty vial slot">·</div>';
    const p = POTION_BY_ID[id];
    const usable = S.screen === 'combat' && S.combat && !S.combat.over;
    return `<button class="vial-chip ${usable ? 'usable' : ''}" data-action="potion" data-index="${i}"
      data-tip="${esc(p.name)} — ${esc(p.text)}${usable ? ' Click to use.' : ''}">${p.icon}</button>`;
  }).join('');
  return `<div class="hud">
    <div class="brand">DROWNLIGHT</div>
    <div class="stat"><span class="ico">❤</span>
      <div class="hpbar"><div style="width:${pct(run.hp, run.maxHp)}%"></div><span>${run.hp} / ${run.maxHp}</span></div>
    </div>
    <div class="stat"><span class="ico">🪙</span>${run.gold}</div>
    <div class="stat"><span class="ico">🃏</span>${run.deck.length}</div>
    <div class="stat" style="color:#9fd8f2">Floor ${Math.max(0, run.floor + 1)} / ${FLOORS + 1}</div>
    <div class="spacer"></div>
    <div class="relics">${relics}</div>
    <div style="display:flex;gap:5px">${vials}</div>
    <button class="hud-btn" data-action="deck">Deck (D)</button>
    <button class="hud-btn" data-action="help">? (H)</button>
    <button class="hud-btn" data-action="mute">${isMuted() ? '🔇' : '🔊'}</button>
  </div>`;
}

function overlayHtml() {
  if (!S.overlay) return '';
  if (S.overlay === 'help') {
    return `<div class="overlay" data-action="close-overlay"><div class="panel fade-in" style="width:820px">
      <h2>How to Play</h2>
      <div class="help-cols">
        <div><h3>The Descent</h3>
          You are the last lantern-keeper. Cross <b>${FLOORS} floors</b> of the flooded vault and put out the
          <b>Heart of the Drownlight</b>. Choose your path on the map: battles build your deck, elites guard
          keepsakes, shrines heal or upgrade, markets sell cards.</div>
        <div><h3>Combat</h3>
          Each turn draw <b>5 cards</b> with <b>3 Flame</b> to spend. Click a card (or press
          <kbd>1</kbd>–<kbd>9</kbd>), then click a target if asked. <b>Block</b> absorbs damage but fades
          each turn. Enemy <b>intents</b> above their heads tell you exactly what they will do.</div>
        <div><h3>Statuses</h3>
          <b>◎ Exposed</b> +50% damage taken · <b>◐ Dulled</b> −25% damage dealt ·
          <b>☣ Brine-rot</b> poison that ticks each turn · <b>✦ Might</b> +damage per hit ·
          <b>♆ Thornward</b> reflects attacks · <b>❧ Regrowth</b> heals each turn.</div>
        <div><h3>Keys</h3>
          <kbd>Space</kbd>/<kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>H</kbd> help ·
          <kbd>M</kbd> mute · <kbd>Esc</kbd> close / cancel targeting.<br>
          After each battle pick <b>1 of 3 cards</b> (or skip). A lean deck beats a fat one.</div>
      </div>
      <div style="text-align:center;margin-top:22px"><button class="big-btn" data-action="close-overlay">Back to the Dark</button></div>
    </div></div>`;
  }
  const pickMode = S.overlay === 'pick-upgrade' || S.overlay === 'pick-remove';
  let title = 'Your Deck';
  let cards = S.run.deck;
  if (S.overlay === 'pile-draw') { title = 'Draw Pile'; cards = S.combat.drawPile; }
  if (S.overlay === 'pile-discard') { title = 'Discard Pile'; cards = S.combat.discard; }
  if (S.overlay === 'pick-upgrade') title = 'Choose a Card to Upgrade';
  if (S.overlay === 'pick-remove') title = 'Choose a Card to Remove';
  const sorted = cards.map((inst, i) => ({ inst, i }))
    .sort((a, b) => CARD_BY_ID[a.inst.id].name.localeCompare(CARD_BY_ID[b.inst.id].name));
  return `<div class="overlay"><div class="panel fade-in" style="width:980px">
    <h2>${title} <span style="font-size:17px;color:#9fd8f2">(${cards.length} cards)</span></h2>
    <div class="deck-grid">${sorted.map(({ inst, i }) =>
      cardHtml(inst, {
        extra: pickMode && !(S.overlay === 'pick-upgrade' && inst.up) ? 'pickable' : '',
        attrs: pickMode ? `data-action="pick-card" data-index="${i}"` : '',
      })).join('') || '<p style="color:#9fd8f2">Empty.</p>'}
    </div>
    <div style="text-align:center;margin-top:16px"><button class="ghost-btn" data-action="close-overlay">Close (Esc)</button></div>
  </div></div>`;
}

// ---------------------------------------------------------------- screens
function titleHtml() {
  return `<div class="screen">${backdrop('title')}
    <div class="title-wrap">
      <div class="title-kicker">A roguelike deckbuilder</div>
      <h1 class="game-title">DROWNLIGHT</h1>
      <p class="title-sub">The vault flooded a century ago. Your lantern is the last light down there —<br>
      build your deck of verses, choose your path, and put out the Heart.</p>
      <div class="title-menu">
        <button class="big-btn" data-action="new-run">🏮 &nbsp;New Run</button>
        <button class="ghost-btn" data-action="help">How to Play</button>
      </div>
    </div>
    <div class="title-hero">${heroArt()}</div>
    <div class="title-foot">Keyboard + mouse · 9 floors · 33 cards · 12 keepsakes · seeded runs (?seed=N)</div>
  </div>`;
}

function mapHtml() {
  const run = S.run;
  const reach = new Set(reachableNodes(run).map((n) => n.id));
  const yOf = (floor) => 95 - floor * (90 / FLOORS);
  let edges = '';
  for (const row of run.map.rows) {
    for (const node of row) {
      for (const toId of node.edges) {
        const to = run.map.nodes[toId];
        const active = node.id === run.nodeId && reach.has(toId);
        const travelled = node.visited && to.visited;
        edges += `<line x1="${node.x * 100}" y1="${yOf(node.floor)}" x2="${to.x * 100}" y2="${yOf(to.floor)}"
          stroke="${active ? '#ffd23c' : travelled ? '#c9973f' : '#3d6478'}"
          stroke-width="${active ? 3.4 : 2.2}" stroke-dasharray="${travelled || active ? '0' : '5 5'}"
          opacity="${active ? 0.95 : travelled ? 0.85 : 0.55}" vector-effect="non-scaling-stroke"/>`;
      }
    }
  }
  let nodes = '';
  for (const row of run.map.rows) {
    for (const node of row) {
      const cls = ['map-node',
        node.type === 'boss' ? 'boss-node' : node.type === 'elite' ? 'elite-node' : node.type === 'rest' ? 'rest-node' : node.type === 'shop' ? 'shop-node' : '',
        node.visited ? 'visited' : '', node.id === run.nodeId ? 'current' : '',
        reach.has(node.id) ? 'reachable' : 'locked'].join(' ');
      nodes += `<button class="${cls}" style="left:${node.x * 100}%;top:${yOf(node.floor)}%"
        ${reach.has(node.id) ? `data-action="enter-node" data-id="${node.id}"` : 'disabled'}
        data-tip="${NODE_NAMES[node.type]} — floor ${node.floor + 1}">
        ${node.id === run.nodeId ? '🏮' : NODE_ICONS[node.type]}
        <span class="node-label">${node.type === 'boss' ? 'THE HEART' : NODE_NAMES[node.type].split(' ').pop().toUpperCase()}</span>
      </button>`;
    }
  }
  const floorTags = run.map.rows.map((row, f) =>
    `<div class="floor-tag" style="top:${yOf(f)}%">${f === FLOORS ? 'Boss' : `Floor ${f + 1}`}</div>`).join('');
  return `<div class="screen">${backdrop('map')}${hudHtml()}
    <div class="map-head"><h2>Choose Your Descent</h2>
      <p>${S.notice || 'Glowing rooms are within reach. ⚔ battle · ♛ elite · 🔥 rest · ⚖ market · ? strange room · ✦ cache · ♥ the Heart'}</p></div>
    <div class="map-field">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${floorTags}${nodes}
    </div>
  </div>`;
}

function intentHtml(combat, enemy) {
  const move = enemy.intent;
  if (!move || enemy.hp <= 0) return '';
  if (move.kind === 'attack') {
    const { dmg, hits } = intentDamage(combat, enemy);
    return `<div class="intent" data-tip="${esc(move.name)}: will deal ${dmg}${hits > 1 ? ` × ${hits}` : ''} damage.">
      <span class="intent-icon">⚔</span>${dmg}${hits > 1 ? `×${hits}` : ''}<span style="font-size:12px;opacity:.85">${esc(move.name.trim())}</span></div>`;
  }
  if (move.kind === 'block') {
    return `<div class="intent block" data-tip="${esc(move.name)}: will gain ${move.block} Block."><span class="intent-icon">🛡</span>${move.block}</div>`;
  }
  if (move.kind === 'debuff') {
    const text = Object.entries(move.apply).map(([k, v]) => `${STATUS[k].icon}${v}`).join(' ');
    return `<div class="intent debuff" data-tip="${esc(move.name)}: will afflict you."><span class="intent-icon">☣</span>${text}<span style="font-size:12px;opacity:.85">${esc(move.name.trim())}</span></div>`;
  }
  return `<div class="intent buff" data-tip="${esc(move.name)}: will grow stronger."><span class="intent-icon">⬆</span><span style="font-size:12.5px">${esc(move.name.trim())}</span></div>`;
}

function fighterHtml(combat, enemy, index, total) {
  const spread = total === 1 ? [880] : total === 2 ? [700, 970] : [590, 830, 1070];
  const scale = enemy.kind === 'boss' ? 1.28 : enemy.kind === 'elite' ? 1.12 : 1;
  const width = Math.round(212 * scale);
  const targetable = (S.selected !== null || S.potionAim !== null) && enemy.hp > 0;
  return `<div class="fighter ${enemy.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}"
      data-fighter="${enemy.uid}" data-action="target-enemy" data-index="${index}"
      style="left:${spread[index]}px;width:${width}px;bottom:${enemy.kind === 'boss' ? 222 : 240}px">
    ${intentHtml(combat, enemy)}
    ${enemyArt(enemy.art)}
    <div class="name-plate">${esc(enemy.name)}</div>
    <div class="hp-line">
      ${enemy.block > 0 ? `<span class="block-chip">🛡 ${enemy.block}</span>` : ''}
      <div class="hpbar"><div style="width:${pct(enemy.hp, enemy.maxHp)}%"></div><span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span></div>
    </div>
    <div class="status-row">${statusChips(enemy.status)}</div>
  </div>`;
}

function combatHtml() {
  const run = S.run;
  const combat = S.combat;
  const hand = combat.hand;
  const mid = (hand.length - 1) / 2;
  const handHtml = hand.map((inst, i) => {
    const rot = (i - mid) * 4.2;
    const lift = Math.abs(i - mid) * 7;
    return `<div style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${10 + i}">
      ${cardHtml(inst, {
        key: i + 1, playable: cardCost(inst) <= combat.energy && !S.busy,
        extra: S.selected === i ? 'selected raised' : '',
        attrs: `data-action="play-card" data-index="${i}"`,
      })}</div>`;
  }).join('');
  const heroStatus = statusChips(combat.status);
  return `<div class="screen">${backdrop(combat.kind === 'boss' ? 'boss' : 'teal')}${hudHtml()}
    <div class="combat-field">
      <div class="combat-log">${S.log.slice(0, 5).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <div class="fighter hero" data-fighter="player">
        ${heroArt()}
        <div class="name-plate">Lantern-Keeper</div>
        <div class="hp-line">
          ${combat.playerBlock > 0 ? `<span class="block-chip">🛡 ${combat.playerBlock}</span>` : ''}
          <div class="hpbar"><div style="width:${pct(run.hp, run.maxHp)}%"></div><span>${run.hp} / ${run.maxHp}</span></div>
        </div>
        <div class="status-row">${heroStatus}</div>
      </div>
      ${combat.enemies.map((e, i) => fighterHtml(combat, e, i, combat.enemies.length)).join('')}
      ${S.selected !== null || S.potionAim !== null
        ? '<div class="target-hint">Choose a target — click an enemy (Esc to cancel)</div>' : ''}
      <div class="energy-orb" data-tip="Flame: spent to play cards, refilled each turn.">
        <div><div class="energy-num">${combat.energy}<span style="font-size:20px;opacity:.75">/${combat.maxEnergy}</span></div>
        <div class="energy-label">FLAME</div></div>
      </div>
      <button class="pile draw-pile" data-action="pile-draw" data-tip="Draw pile — click to inspect">
        <div><div class="pile-count">${combat.drawPile.length}</div><div class="pile-label">Draw</div></div>
      </button>
      <button class="pile discard-pile" data-action="pile-discard" data-tip="Discard pile — click to inspect">
        <div><div class="pile-count">${combat.discard.length}</div><div class="pile-label">Discard</div></div>
      </button>
      <button class="end-turn" data-action="end-turn" ${S.busy || combat.over ? 'disabled style="opacity:.5"' : ''}>
        End Turn<small>SPACE / E · TURN ${combat.turn}</small></button>
      <div class="hand">${handHtml}</div>
    </div>
  </div>`;
}

function deckSideHtml() {
  const run = S.run;
  const counts = { attack: 0, skill: 0, power: 0 };
  let upgraded = 0;
  for (const inst of run.deck) { counts[CARD_BY_ID[inst.id].type] += 1; if (inst.up) upgraded += 1; }
  return `<aside class="panel deck-side">
    <h3>🃏 Your Deck · ${run.deck.length}</h3>
    <div class="deck-row"><span>⚔ Attacks</span><b>${counts.attack}</b></div>
    <div class="deck-row"><span>🛡 Skills</span><b>${counts.skill}</b></div>
    <div class="deck-row"><span>✦ Powers</span><b>${counts.power}</b></div>
    <div class="deck-row"><span>Upgraded</span><b>${upgraded}</b></div>
    <div class="deck-row"><span>❤ Health</span><b>${run.hp}/${run.maxHp}</b></div>
    <div class="deck-row"><span>🪙 Tallies</span><b>${run.gold}</b></div>
    <div class="deck-row" style="border:none"><span>Keepsakes</span><b>${run.relics.length}</b></div>
  </aside>`;
}

function rewardHtml() {
  const r = S.reward;
  const loot = [
    r.gold ? `<span class="loot-chip">🪙 +${r.gold} tallies</span>` : '',
    r.relic ? `<span class="loot-chip" data-tip="${esc(RELIC_BY_ID[r.relic].text)}">${RELIC_BY_ID[r.relic].icon} ${esc(RELIC_BY_ID[r.relic].name)}</span>` : '',
    r.potion ? `<span class="loot-chip">${POTION_BY_ID[r.potion].icon} ${esc(POTION_BY_ID[r.potion].name)}</span>` : '',
  ].join('');
  return `<div class="screen">${backdrop('teal')}${hudHtml()}${deckSideHtml()}
    <div class="scene-wrap">
      <h2>${r.title}</h2>
      <p class="scene-sub">${r.sub}</p>
      <div class="loot-line">${loot}</div>
      <div class="reward-row rise-in">${r.cards.map((inst, i) =>
        cardHtml(inst, { attrs: `data-action="take-reward" data-index="${i}"` })).join('')}
      </div>
      <div style="margin-top:38px"><button class="ghost-btn" data-action="skip-reward">Skip — keep the deck lean</button></div>
    </div>
  </div>`;
}

function shopHtml() {
  const run = S.run;
  const shop = S.shop;
  const tag = (price, sold) => sold
    ? '<div class="price-tag cant">SOLD</div>'
    : `<div class="price-tag ${run.gold < price ? 'cant' : ''}">🪙 ${price}</div>`;
  return `<div class="screen">${backdrop('map')}${hudHtml()}
    <div class="scene-wrap">
      <h2>⚖ The Tally Market</h2>
      <p class="scene-sub">“Everything the river took, keeper. Prices are… fluid.” &nbsp;·&nbsp; You hold 🪙 ${run.gold}</p>
      <div class="shop-grid">${shop.cards.map((item, i) =>
        `<div style="position:relative">${cardHtml(item.inst, { playable: !item.sold && run.gold >= item.price, attrs: `data-action="buy-card" data-index="${i}"` })}${tag(item.price, item.sold)}</div>`).join('')}
      </div>
      <div class="shop-side">
        ${shop.relic ? `<div class="panel shop-item" data-action="buy-relic">
          <div class="shop-icon">${RELIC_BY_ID[shop.relic.id].icon}</div>
          <h3>${esc(RELIC_BY_ID[shop.relic.id].name)}</h3><p>${esc(RELIC_BY_ID[shop.relic.id].text)}</p>
          ${tag(shop.relic.price, shop.relic.sold)}${shop.relic.sold ? '<div class="sold-stamp">SOLD</div>' : ''}
        </div>` : ''}
        <div class="panel shop-item" data-action="buy-potion">
          <div class="shop-icon">${POTION_BY_ID[shop.potion.id].icon}</div>
          <h3>${esc(POTION_BY_ID[shop.potion.id].name)}</h3><p>${esc(POTION_BY_ID[shop.potion.id].text)}</p>
          ${tag(shop.potion.price, shop.potion.sold)}${shop.potion.sold ? '<div class="sold-stamp">SOLD</div>' : ''}
        </div>
        <div class="panel shop-item" data-action="buy-remove">
          <div class="shop-icon">✂</div>
          <h3>Card Removal</h3><p>The merchant eats one card from your deck. A lean deck draws its best verses.</p>
          ${tag(shop.removePrice, shop.removed)}${shop.removed ? '<div class="sold-stamp">DONE</div>' : ''}
        </div>
      </div>
      <div style="margin-top:44px"><button class="big-btn" data-action="leave">Leave the Market</button></div>
    </div>
  </div>`;
}

function restHtml() {
  const healAmt = Math.floor(S.run.maxHp * 0.3);
  return `<div class="screen">${backdrop('teal')}${hudHtml()}
    <div class="scene-wrap">
      <div class="rest-fire">🔥</div>
      <h2>Rest Shrine</h2>
      <p class="scene-sub">Dry stone, warm coals, and a moment the water cannot touch.</p>
      <div class="choice-list">
        <button class="choice-btn" data-action="rest-heal">
          <div class="choice-title">🛏 Rest</div><div class="choice-sub">Heal ${healAmt} HP (30% of max). Currently ${S.run.hp}/${S.run.maxHp}.</div>
        </button>
        <button class="choice-btn" data-action="rest-upgrade">
          <div class="choice-title">🔨 Hone a Verse</div><div class="choice-sub">Upgrade a card in your deck — stronger numbers, sometimes cheaper.</div>
        </button>
      </div>
    </div>
  </div>`;
}

function eventHtml() {
  const ev = S.event;
  return `<div class="screen">${backdrop('map')}${hudHtml()}
    <div class="scene-wrap">
      <div style="font-size:52px">?</div>
      <h2>${esc(ev.def.title)}</h2>
      <p class="event-body">${esc(ev.def.body)}</p>
      ${ev.result
        ? `<p class="event-body" style="color:#ffd9a0">${esc(ev.result)}</p>
           <div style="margin-top:30px"><button class="big-btn" data-action="leave">Descend Further</button></div>`
        : `<div class="choice-list">${ev.def.choices.map((choice, i) => `
            <button class="choice-btn" data-action="event-choice" data-index="${i}" ${canAffordChoice(S.run, choice) ? '' : 'disabled'}>
              <div class="choice-title">${esc(choice.label)}</div><div class="choice-sub">${esc(choice.sub)}</div>
            </button>`).join('')}
          </div>`}
    </div>
  </div>`;
}

function treasureHtml() {
  const t = S.treasure;
  return `<div class="screen">${backdrop('teal')}${hudHtml()}
    <div class="scene-wrap">
      <div style="font-size:96px;filter:drop-shadow(0 0 36px rgba(255,210,60,.7))">🧰</div>
      <h2>Sunken Cache</h2>
      <p class="scene-sub">A strongbox the river forgot. The lock gives up without a fight.</p>
      <div class="loot-line">
        <span class="loot-chip">🪙 +${t.gold} tallies</span>
        ${t.relic ? `<span class="loot-chip" data-tip="${esc(RELIC_BY_ID[t.relic].text)}">${RELIC_BY_ID[t.relic].icon} ${esc(RELIC_BY_ID[t.relic].name)}</span>` : ''}
        ${t.potion ? `<span class="loot-chip">${POTION_BY_ID[t.potion].icon} ${esc(POTION_BY_ID[t.potion].name)}</span>` : ''}
      </div>
      <div style="margin-top:44px"><button class="big-btn" data-action="leave">Take It &amp; Descend</button></div>
    </div>
  </div>`;
}

function endHtml() {
  const run = S.run;
  const win = S.endKind === 'win';
  const mins = Math.max(1, Math.round((Date.now() - run.stats.startedAt) / 60000));
  const stats = [
    [win ? FLOORS + 1 : Math.max(0, run.floor + 1), 'Floors reached'],
    [run.stats.battles, 'Battles fought'],
    [run.stats.elites, 'Elites slain'],
    [run.deck.length, 'Cards in deck'],
    [run.relics.length, 'Keepsakes'],
    [`${mins}m`, 'Time below'],
  ];
  return `<div class="screen">${backdrop(win ? 'title' : 'boss')}${hudHtml()}
    <div class="end-wrap fade-in">
      <div style="font-size:64px">${win ? '🌅' : '🕯'}</div>
      <h2 class="end-title ${win ? 'win' : 'lose'}">${win ? 'THE LIGHT RETURNS' : 'THE LANTERN GOES OUT'}</h2>
      <p class="end-flavor">${win
        ? 'The Heart sighs, dims, and lets go. Water drains from the vault like a held breath released — and somewhere above, dawn finds the stairs.'
        : `On floor ${Math.max(1, run.floor + 1)} the dark finally cups its hands around your flame. The vault keeps another keeper.`}</p>
      <div class="stats-grid">${stats.map(([n, label]) =>
        `<div class="stat-box"><div class="stat-num">${n}</div><div class="stat-name">${label}</div></div>`).join('')}
      </div>
      <div style="display:flex;gap:16px">
        <button class="big-btn" data-action="new-run">🏮 &nbsp;New Run</button>
        <button class="ghost-btn" data-action="deck">View Final Deck</button>
      </div>
      <p style="margin-top:18px;color:#7fa3b5;font-size:13px">Seed ${run.seed} · ${run.stats.cardsPlayed} cards played · ${run.stats.damageDealt} damage dealt · ${run.stats.goldEarned} tallies earned</p>
    </div>
  </div>`;
}

function render() {
  const screens = {
    title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml,
    shop: shopHtml, rest: restHtml, event: eventHtml, treasure: treasureHtml, end: endHtml,
  };
  stage.innerHTML = screens[S.screen]() + overlayHtml();
}

// ---------------------------------------------------------------- flow
function logLine(text) {
  S.log.unshift(text);
  S.log = S.log.slice(0, 6);
}

function startRun(seed) {
  S.run = newRun(seed);
  S.combat = null; S.selected = null; S.potionAim = null; S.overlay = null;
  S.log = []; S.notice = ''; S.endKind = null;
  S.screen = 'map';
  sfx.bell();
  render();
}

function enterNode(id) {
  const run = S.run;
  const node = run.map.nodes[id];
  node.visited = true;
  run.nodeId = id;
  run.floor = node.floor;
  S.notice = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    S.combat = startCombat(run, node.type === 'battle' ? 'normal' : node.type);
    S.log = [`${node.type === 'boss' ? 'The Heart beats below.' : 'Something stirs in the water…'}`];
    S.screen = 'combat';
    sfx.bell();
    render();
    banner(node.type === 'boss' ? 'THE HEART OF THE DROWNLIGHT' : node.type === 'elite' ? 'ELITE' : `FLOOR ${node.floor + 1}`);
  } else if (node.type === 'shop') {
    S.shop = genShop(run);
    S.screen = 'shop';
    sfx.gold();
    render();
  } else if (node.type === 'rest') {
    S.screen = 'rest';
    sfx.heal();
    render();
  } else if (node.type === 'event') {
    S.event = { def: run.rng.pick(EVENTS), result: null };
    S.screen = 'event';
    render();
  } else if (node.type === 'treasure') {
    const gold = run.rng.int(45, 75);
    gainGold(run, gold);
    const relic = rollRelic(run);
    if (relic) gainRelic(run, relic);
    let potion = null;
    if (run.potions.length < run.potionSlots && run.rng.chance(0.6)) {
      potion = rollPotion(run);
      run.potions.push(potion);
    }
    S.treasure = { gold, relic, potion };
    S.screen = 'treasure';
    sfx.gold();
    render();
  }
}

function toMap(notice = '') {
  S.screen = 'map';
  S.combat = null;
  S.selected = null;
  S.potionAim = null;
  S.notice = notice;
  render();
}

function finishCombat() {
  const run = S.run;
  const combat = S.combat;
  if (combat.over === 'lost') {
    S.endKind = 'lose';
    S.screen = 'end';
    sfx.defeat();
    render();
    return;
  }
  if (combat.kind === 'boss') {
    S.endKind = 'win';
    S.screen = 'end';
    sfx.victory();
    render();
    return;
  }
  const gold = combatGold(run, combat.kind);
  gainGold(run, gold);
  let relic = null;
  if (combat.kind === 'elite') {
    relic = rollRelic(run);
    if (relic) gainRelic(run, relic);
  }
  let potion = null;
  if (run.potions.length < run.potionSlots && run.rng.chance(combat.kind === 'elite' ? 0.7 : 0.35)) {
    potion = rollPotion(run);
    run.potions.push(potion);
  }
  S.reward = {
    title: combat.kind === 'elite' ? 'Elite Slain!' : 'The Water Settles',
    sub: 'Choose a verse to add to your deck — or skip and stay lean.',
    cards: rollCardRewards(run), gold, relic, potion,
  };
  S.screen = 'reward';
  sfx.victory();
  render();
}

// ---------------------------------------------------------------- animation
function banner(text) {
  const el = document.createElement('div');
  el.className = 'turn-banner';
  el.textContent = text;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function floatNum(who, text, cls = '') {
  const el = stage.querySelector(`[data-fighter="${who}"]`);
  if (!el) return;
  const stageRect = stage.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const r = el.getBoundingClientRect();
  const num = document.createElement('div');
  num.className = `float-num ${cls}`;
  num.textContent = text;
  num.style.left = `${(r.left - stageRect.left) / scale + r.width / scale / 2}px`;
  num.style.top = `${(r.top - stageRect.top) / scale + 30}px`;
  stage.appendChild(num);
  setTimeout(() => num.remove(), 1100);
}

function animateEvents(events, { heroLunge = false } = {}) {
  let delay = 0;
  let lastActor = null;
  for (const e of events) {
    const at = delay;
    const run = () => {
      switch (e.fx) {
        case 'hit': {
          if (e.amount > 0) floatNum(e.who, `-${e.amount}`, e.rot ? 'status' : '');
          else if (e.blocked > 0) floatNum(e.who, `🛡 ${e.blocked}`, 'blocked');
          const el = stage.querySelector(`[data-fighter="${e.who}"]`);
          if (el && e.amount > 0) { el.classList.remove('shaking'); void el.offsetWidth; el.classList.add('shaking'); }
          if (e.who === 'player' && e.amount > 0) sfx.hurt(); else if (e.amount >= 14) sfx.bigHit(); else sfx.attack();
          break;
        }
        case 'block': floatNum(e.who, `🛡 +${e.amount}`, 'blocked'); sfx.block(); break;
        case 'heal': floatNum(e.who, `+${e.amount} ❤`, 'heal'); sfx.heal(); break;
        case 'gold': floatNum('player', `+${e.amount} 🪙`, 'gold'); sfx.gold(); break;
        case 'status': floatNum(e.who, `${STATUS[e.status].icon} ${STATUS[e.status].name} ${e.amount}`, 'status'); break;
        case 'revive': floatNum('player', '✧ SECOND WICK!', 'heal'); banner('THE SECOND WICK CATCHES'); sfx.power(); break;
        case 'enemyAct': {
          lastActor = e.who;
          const el = stage.querySelector(`[data-fighter="${e.who}"]`);
          if (el && e.kind === 'attack') { el.classList.remove('lunging'); void el.offsetWidth; el.classList.add('lunging'); }
          logLine(`${nameOf(e.who)} uses ${e.move.trim()}.`);
          break;
        }
        case 'shake':
          stage.classList.remove('screen-shake'); void stage.offsetWidth; stage.classList.add('screen-shake');
          break;
        case 'death': logLine(`${nameOf(e.who)} sinks beneath the water.`); sfx.death(); break;
        case 'power': sfx.power(); break;
        case 'draw': sfx.draw(); break;
        case 'potion': sfx.potion(); break;
        default: break;
      }
    };
    if (e.fx === 'enemyAct') delay += 420;
    else if (e.fx === 'hit' || e.fx === 'status' || e.fx === 'block') delay += 240;
    setTimeout(run, at);
  }
  if (heroLunge) {
    const hero = stage.querySelector('[data-fighter="player"]');
    if (hero) { hero.classList.remove('lunging'); void hero.offsetWidth; hero.classList.add('lunging'); }
  }
  return delay;
}

function nameOf(uid) {
  if (uid === 'player') return 'Lantern-Keeper';
  const enemy = S.combat?.enemies.find((e) => e.uid === uid);
  return enemy ? enemy.name : 'Something';
}

// ---------------------------------------------------------------- combat input
function tryPlayCard(index) {
  if (S.busy || !S.combat || S.combat.over) return;
  const inst = S.combat.hand[index];
  if (!inst) return;
  const def = CARD_BY_ID[inst.id];
  if (cardCost(inst) > S.combat.energy) { logLine('Not enough Flame.'); render(); return; }
  const livingEnemies = S.combat.enemies.filter((e) => e.hp > 0);
  if (def.target === 'enemy' && livingEnemies.length > 1) {
    S.selected = S.selected === index ? null : index;
    S.potionAim = null;
    sfx.click();
    render();
    return;
  }
  const targetIndex = def.target === 'enemy' ? S.combat.enemies.indexOf(livingEnemies[0]) : 0;
  doPlayCard(index, targetIndex);
}

function doPlayCard(index, targetIndex) {
  const inst = S.combat.hand[index];
  const def = CARD_BY_ID[inst.id];
  const events = playCard(S.run, S.combat, index, targetIndex);
  if (!events) return;
  S.selected = null;
  logLine(`You play ${def.name}${inst.up ? ' +' : ''}.`);
  sfx.playCard();
  render();
  const wait = animateEvents(events, { heroLunge: def.type === 'attack' });
  afterCombatAction(wait);
}

function afterCombatAction(wait) {
  if (S.combat?.over) {
    S.busy = true;
    setTimeout(() => { S.busy = false; finishCombat(); }, Math.max(750, wait + 350));
  }
}

function doEndTurn() {
  if (S.busy || !S.combat || S.combat.over) return;
  S.selected = null;
  S.potionAim = null;
  S.busy = true;
  const events = endTurn(S.run, S.combat);
  sfx.turn();
  render();
  const wait = animateEvents(events);
  setTimeout(() => {
    S.busy = false;
    if (S.combat?.over) finishCombat();
    else { banner(`TURN ${S.combat.turn}`); render(); }
  }, wait + 420);
}

function tryPotion(index) {
  if (S.screen !== 'combat' || S.busy || !S.combat || S.combat.over) return;
  const id = S.run.potions[index];
  if (!id) return;
  const def = POTION_BY_ID[id];
  const livingEnemies = S.combat.enemies.filter((e) => e.hp > 0);
  if (def.target === 'enemy' && livingEnemies.length > 1) {
    S.potionAim = S.potionAim === index ? null : index;
    S.selected = null;
    render();
    return;
  }
  const targetIndex = def.target === 'enemy' ? S.combat.enemies.indexOf(livingEnemies[0]) : 0;
  doPotion(index, targetIndex);
}

function doPotion(index, targetIndex) {
  const events = usePotion(S.run, S.combat, index, targetIndex);
  if (!events) return;
  S.potionAim = null;
  render();
  const wait = animateEvents(events);
  afterCombatAction(wait);
}

// ---------------------------------------------------------------- actions
stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (S.selected !== null || S.potionAim !== null) { S.selected = null; S.potionAim = null; render(); }
    return;
  }
  const action = el.dataset.action;
  const index = Number(el.dataset.index);
  const run = S.run;
  switch (action) {
    case 'new-run': startRun(seedFromUrl()); break;
    case 'help': S.overlay = 'help'; sfx.click(); render(); break;
    case 'deck': if (run) { S.overlay = 'deck'; sfx.click(); render(); } break;
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'close-overlay':
      if (event.target === el || el.tagName === 'BUTTON') { S.overlay = null; render(); }
      break;
    case 'enter-node': sfx.click(); enterNode(el.dataset.id); break;
    case 'play-card': tryPlayCard(index); break;
    case 'target-enemy':
      if (S.selected !== null) doPlayCard(S.selected, index);
      else if (S.potionAim !== null) doPotion(S.potionAim, index);
      break;
    case 'end-turn': doEndTurn(); break;
    case 'potion': tryPotion(index); break;
    case 'pile-draw': S.overlay = 'pile-draw'; render(); break;
    case 'pile-discard': S.overlay = 'pile-discard'; render(); break;
    case 'take-reward': {
      const inst = S.reward.cards[index];
      run.deck.push(inst);
      sfx.power();
      toMap(`“${CARD_BY_ID[inst.id].name}” added to your deck. Choose your next room.`);
      break;
    }
    case 'skip-reward': toMap('You leave the verse unread. Choose your next room.'); break;
    case 'leave': sfx.click(); toMap('Choose your next room.'); break;
    case 'buy-card': {
      const item = S.shop.cards[index];
      if (!item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true; run.deck.push(item.inst); sfx.gold();
      }
      render();
      break;
    }
    case 'buy-relic': {
      const item = S.shop.relic;
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true; gainRelic(run, item.id); sfx.power();
      }
      render();
      break;
    }
    case 'buy-potion': {
      const item = S.shop.potion;
      if (!item.sold && run.gold >= item.price && run.potions.length < run.potionSlots) {
        run.gold -= item.price; item.sold = true; run.potions.push(item.id); sfx.potion();
      }
      render();
      break;
    }
    case 'buy-remove':
      if (!S.shop.removed && run.gold >= S.shop.removePrice && run.deck.length > 5) {
        S.overlay = 'pick-remove';
        render();
      }
      break;
    case 'rest-heal': {
      const amt = Math.floor(run.maxHp * 0.3);
      heal(run, amt);
      sfx.heal();
      toMap(`Rested by the shrine fire. Healed ${amt} HP.`);
      break;
    }
    case 'rest-upgrade': S.overlay = 'pick-upgrade'; render(); break;
    case 'pick-card': {
      if (S.overlay === 'pick-upgrade') {
        const inst = run.deck[index];
        if (inst.up) break;
        inst.up = true;
        S.overlay = null;
        sfx.power();
        toMap(`“${CARD_BY_ID[inst.id].name} +” honed at the shrine.`);
      } else if (S.overlay === 'pick-remove') {
        const [gone] = run.deck.splice(index, 1);
        run.gold -= S.shop.removePrice;
        S.shop.removed = true;
        S.overlay = null;
        sfx.gold();
        S.screen = 'shop';
        render();
        logLine(`Removed ${CARD_BY_ID[gone.id].name}.`);
      }
      break;
    }
    case 'event-choice': {
      const choice = S.event.def.choices[index];
      const result = applyEventChoice(run, choice);
      if (result !== null) {
        S.event.result = result;
        if (run.hp <= 0) {
          if (hasRelic(run, 'second-wick') && !run.secondWickUsed) {
            run.secondWickUsed = true;
            run.hp = Math.max(1, Math.floor(run.maxHp * 0.3));
            S.event.result += ' Your Second Wick catches — you live.';
          } else {
            S.endKind = 'lose';
            S.screen = 'end';
            sfx.defeat();
          }
        } else sfx.click();
      }
      render();
      break;
    }
    default: break;
  }
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (S.overlay) S.overlay = null;
    else { S.selected = null; S.potionAim = null; }
    render();
    return;
  }
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (key === 'h') { S.overlay = S.overlay === 'help' ? null : 'help'; render(); return; }
  if (key === 'd' && S.run) { S.overlay = S.overlay === 'deck' ? null : 'deck'; render(); return; }
  if (S.overlay) return;
  if (S.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startRun(seedFromUrl()); return; }
  if (S.screen === 'combat') {
    if (key === ' ' || key === 'e') { event.preventDefault(); doEndTurn(); return; }
    const n = Number.parseInt(key, 10);
    if (n >= 1 && n <= 9) tryPlayCard(n - 1);
  }
});

// ---------------------------------------------------------------- shot staging
// Deterministic mid-run states for the four dossier screenshots. These use the
// real engine and renderer — just with a hand-built run behind them.
function stagedRun(seed) {
  const run = newRun(seed);
  run.hp = 54; run.maxHp = 82; run.gold = 168;
  run.deck.push(
    { id: 'ember-arc', up: true }, { id: 'bell-toll', up: false },
    { id: 'tidewall', up: false }, { id: 'keeper-stance', up: false },
    { id: 'grapple', up: true }, { id: 'rot-bloom', up: false },
  );
  gainRelic(run, 'ember-heart');
  gainRelic(run, 'iron-lantern');
  gainRelic(run, 'tideglass-lens');
  run.potions = ['ember-vial', 'brine-vial'];
  // Walk a plausible path to floor 4 so the map shows travelled rooms.
  let node = run.map.rows[0][1];
  for (let floor = 0; floor <= 4; floor++) {
    node.visited = true;
    run.nodeId = node.id;
    run.floor = node.floor;
    if (floor < 4) node = run.map.nodes[node.edges[0]];
  }
  S.run = run;
  return run;
}

function stageShot(shot, seed) {
  const run = stagedRun(seed);
  if (shot === 'map') {
    S.screen = 'map';
    S.notice = 'Floor 5 — the Heart waits above. Glowing rooms are within reach.';
  } else if (shot === 'combat' || shot === 'boss') {
    S.combat = startCombat(run, shot === 'boss' ? 'boss' : 'normal');
    const combat = S.combat;
    if (shot === 'combat') {
      // Two distinct enemies with clear intents, statuses up, block on the keeper.
      const stageEnemy = (id, hp, moveName) => {
        const def = ENEMY_BY_ID[id];
        return {
          uid: `${id}-shot`, defId: id, name: def.name, art: def.art, kind: def.kind,
          hp, maxHp: def.hp[1], block: 0,
          status: { exposed: 0, dulled: 0, rot: 0, might: 0, thorns: 0, regen: 0, drawTurn: 0, energyTurn: 0 },
          intent: def.moves.find((m) => m.name === moveName), lastMove: moveName,
        };
      };
      combat.enemies = [
        stageEnemy('bell-ringer', 24, 'Rope Pull'),
        stageEnemy('glass-crab', 31, 'Pincer'),
      ];
      combat.enemies[0].status.exposed = 2;
      combat.enemies[0].status.rot = 4;
      combat.enemies[1].block = 8;
      combat.playerBlock = 11;
      combat.status.might = 2;
      combat.status.thorns = 3;
      combat.turn = 3;
      combat.hand = [
        { id: 'bell-toll', up: false }, { id: 'ember-arc', up: true },
        { id: 'tidewall', up: false }, { id: 'grapple', up: true }, { id: 'kindle', up: false },
      ];
      combat.energy = 3;
      S.log = ['Glass Crab uses Shell Up.', 'You play Lantern Strike.', 'Brine-rot bites for 4.'];
    } else {
      run.floor = FLOORS;
      const boss = combat.enemies[0];
      boss.hp = 121;
      boss.status.exposed = 1;
      boss.block = 12;
      combat.playerBlock = 9;
      combat.status.might = 3;
      combat.status.regen = 2;
      combat.turn = 6;
      run.hp = 41;
      combat.hand = [
        { id: 'sunken-sun', up: false }, { id: 'twin-wicks', up: true },
        { id: 'second-breath', up: false }, { id: 'brine-lance', up: true }, { id: 'guard', up: true },
      ];
      combat.energy = 3;
      S.log = ['The Heart uses Swell.', 'You play Grappling Chain +.', 'Thornward stings for 3.'];
    }
    S.screen = 'combat';
  } else if (shot === 'reward') {
    S.reward = {
      title: 'Elite Slain!',
      sub: 'Choose a verse to add to your deck — or skip and stay lean.',
      cards: [
        { id: 'executioner-bell', up: false },
        { id: 'perpetual-flame', up: false },
        { id: 'riptide', up: true },
      ],
      gold: 47, relic: 'widow-bell', potion: 'fury-vial',
    };
    gainRelic(run, 'widow-bell');
    S.screen = 'reward';
  }
  render();
}

// ---------------------------------------------------------------- boot
const shot = shotFromUrl();
if (shot) stageShot(shot, seedFromUrl());
else render();
