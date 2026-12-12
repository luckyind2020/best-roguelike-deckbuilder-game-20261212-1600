// Drownlight rules engine: run state, the branching descent map, turn-based
// card combat with telegraphed enemy intents, rewards, shop stock and events.
// Pure logic — rendering and input live in main.js. Every mutating combat
// action returns a list of presentation events ({fx, who, amount, ...}) so the
// UI can animate damage numbers, lunges and shakes without re-deriving rules.

import { Rng } from './rng.js';
import {
  CARD_BY_ID, CARDS, ENEMY_BY_ID, POTIONS, RELICS, STARTER_DECK,
  cardCost, cardFx, encounterFor,
} from './data.js';

export const FLOORS = 8; // room floors, then the boss floor

// ---------------------------------------------------------------- run state
export function newRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed, rng,
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: ['ember-vial'], potionSlots: 2,
    map: genMap(rng), nodeId: null, floor: -1,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0, startedAt: Date.now() },
    secondWickUsed: false, over: null,
  };
  return run;
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, id) {
  if (hasRelic(run, id)) return false;
  run.relics.push(id);
  if (id === 'ember-heart') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
  if (id === 'deep-pockets') {
    run.potionSlots += 1;
    const vial = run.rng.pick(POTIONS).id;
    if (run.potions.length < run.potionSlots) run.potions.push(vial);
  }
  return true;
}

export function gainGold(run, amount) {
  run.gold += amount;
  if (amount > 0) run.stats.goldEarned += amount;
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

// ---------------------------------------------------------------- the map
// FLOORS rows of 3–4 rooms, each room linked to 1–2 rooms on the next floor,
// then a single boss room. Types are weighted by depth with guarantees:
// a rest shrine before the boss, at least one market, elites only deeper down.
export function genMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const width = rng.int(3, 4);
    const row = [];
    for (let col = 0; col < width; col++) {
      row.push({
        id: `f${floor}c${col}`, floor, col, width,
        x: width === 1 ? 0.5 : Math.min(0.95, Math.max(0.05,
          0.10 + (col / (width - 1)) * 0.80 + (rng.next() - 0.5) * 0.11)),
        type: 'battle', edges: [], visited: false,
      });
    }
    rows.push(row);
  }
  const boss = { id: 'boss', floor: FLOORS, col: 0, width: 1, x: 0.5, type: 'boss', edges: [], visited: false };
  rows.push([boss]);

  // Link each room upward to the nearest one or two rooms on the next floor,
  // then repair any next-floor room nobody can reach.
  for (let floor = 0; floor < FLOORS; floor++) {
    const next = rows[floor + 1];
    for (const node of rows[floor]) {
      const sorted = [...next].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges = [sorted[0].id];
      if (next.length > 1 && rng.chance(0.55)) {
        const second = sorted.find((n) => n.id !== sorted[0].id && Math.abs(n.x - node.x) < 0.42);
        if (second) node.edges.push(second.id);
      }
    }
    for (const target of next) {
      if (!rows[floor].some((n) => n.edges.includes(target.id))) {
        const nearest = [...rows[floor]].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        if (!nearest.edges.includes(target.id)) nearest.edges.push(target.id);
      }
    }
  }

  // Room types.
  for (let floor = 1; floor < FLOORS; floor++) {
    for (const node of rows[floor]) {
      const table = [
        ['battle', 46], ['event', 16], ['rest', floor >= 3 ? 13 : 6],
        ['shop', floor >= 2 ? 11 : 4], ['treasure', 7],
        ['elite', floor >= 3 ? 13 : 0],
      ];
      node.type = rng.weighted(table);
    }
  }
  // Guarantees: pre-boss floor holds a rest shrine; some floor holds a market;
  // the second floor always offers a non-battle choice.
  const preBoss = rows[FLOORS - 1];
  if (!preBoss.some((n) => n.type === 'rest')) preBoss[rng.int(0, preBoss.length - 1)].type = 'rest';
  const all = rows.slice(0, FLOORS).flat();
  if (!all.some((n) => n.type === 'shop')) rows[3][0].type = 'shop';
  if (!rows[1].some((n) => n.type !== 'battle')) rows[1][0].type = 'event';
  return { rows, nodes: Object.fromEntries([...all, boss].map((n) => [n.id, n])) };
}

// Rooms the keeper may enter next: floor 0 at the start, else the current
// room's outgoing edges.
export function reachableNodes(run) {
  if (run.nodeId === null) return run.map.rows[0];
  return run.map.nodes[run.nodeId].edges.map((id) => run.map.nodes[id]);
}

// ---------------------------------------------------------------- combat
function freshStatus() {
  return { exposed: 0, dulled: 0, rot: 0, might: 0, thorns: 0, regen: 0, drawTurn: 0, energyTurn: 0 };
}

export function startCombat(run, kind) {
  const ids = encounterFor(run.rng, run.floor, kind);
  const enemies = ids.map((id, i) => {
    const def = ENEMY_BY_ID[id];
    const hp = run.rng.int(def.hp[0], def.hp[1]);
    const enemy = {
      uid: `${id}-${i}`, defId: id, name: def.name, art: def.art, kind: def.kind,
      hp, maxHp: hp, block: 0, status: freshStatus(), intent: null, lastMove: null,
    };
    enemy.intent = rollIntent(run, enemy);
    return enemy;
  });
  const combat = {
    kind, enemies, turn: 1, over: null,
    drawPile: run.rng.shuffled(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, playerBlock: 0, status: freshStatus(),
    firstAttackUsed: false, cardsThisTurn: 0,
  };
  if (hasRelic(run, 'iron-lantern')) combat.playerBlock += 6;
  if (hasRelic(run, 'thorn-rosary')) combat.status.thorns += 3;
  if (hasRelic(run, 'drowned-crown')) combat.maxEnergy += 1;
  combat.energy = combat.maxEnergy;
  if ((kind === 'elite' || kind === 'boss') && hasRelic(run, 'widow-bell')) combat.energy += 1;
  drawCards(run, combat, 5 + (hasRelic(run, 'tideglass-lens') ? 2 : 0));
  run.stats.battles += 1;
  if (kind === 'elite') run.stats.elites += 1;
  return combat;
}

export function rollIntent(run, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  // Avoid three identical non-attack moves in a row so fights keep moving.
  const pool = def.moves.filter((m) => !(m.kind !== 'attack' && enemy.lastMove === m.name && run.rng.chance(0.75)));
  const move = run.rng.weighted(pool.map((m) => [m, m.weight ?? 1]));
  enemy.lastMove = move.name;
  return move;
}

// The number the intent badge shows for an attack move, after Might/Dulled.
export function intentDamage(combat, enemy) {
  const move = enemy.intent;
  if (!move || move.kind !== 'attack') return null;
  let dmg = move.dmg + enemy.status.might;
  if (enemy.status.dulled > 0) dmg = Math.floor(dmg * 0.75);
  if (combat.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return { dmg: Math.max(0, dmg), hits: move.hits ?? 1 };
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = run.rng.shuffled(combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function hurtEnemy(run, combat, enemy, raw, events) {
  let dmg = raw;
  if (enemy.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  events.push({ fx: 'hit', who: enemy.uid, amount: dealt, blocked });
  if (dealt >= 16) events.push({ fx: 'shake' });
  if (enemy.hp <= 0) events.push({ fx: 'death', who: enemy.uid });
  return dealt;
}

function hurtPlayer(run, combat, raw, events, source = null) {
  let dmg = raw;
  if (combat.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ fx: 'hit', who: 'player', amount: dealt, blocked });
  if (dealt >= 14) events.push({ fx: 'shake' });
  if (source && combat.status.thorns > 0 && source.hp > 0) {
    source.hp -= combat.status.thorns;
    events.push({ fx: 'hit', who: source.uid, amount: combat.status.thorns, blocked: 0, thorns: true });
    if (source.hp <= 0) events.push({ fx: 'death', who: source.uid });
  }
  if (run.hp <= 0 && hasRelic(run, 'second-wick') && !run.secondWickUsed) {
    run.secondWickUsed = true;
    run.hp = Math.max(1, Math.floor(run.maxHp * 0.3));
    events.push({ fx: 'revive', who: 'player', amount: run.hp });
  }
  return dealt;
}

function checkOver(run, combat, events) {
  if (combat.over) return;
  if (run.hp <= 0) {
    combat.over = 'lost';
    events.push({ fx: 'defeat' });
  } else if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = 'won';
    // The lantern's warmth knits small wounds after every won fight; the
    // Salt Candle keepsake doubles down on it.
    const mend = 3 + (hasRelic(run, 'salt-candle') ? 4 : 0);
    heal(run, mend);
    events.push({ fx: 'heal', who: 'player', amount: mend });
    events.push({ fx: 'victory' });
  }
}

const living = (combat) => combat.enemies.filter((e) => e.hp > 0);

// Play hand[handIndex] at enemies[targetIndex] (ignored for self/all cards).
// Returns presentation events, or null if the play is illegal.
export function playCard(run, combat, handIndex, targetIndex = 0) {
  if (combat.over) return null;
  const inst = combat.hand[handIndex];
  if (!inst) return null;
  const def = CARD_BY_ID[inst.id];
  const cost = cardCost(inst);
  if (cost > combat.energy) return null;
  const target = combat.enemies[targetIndex];
  if (def.target === 'enemy' && (!target || target.hp <= 0)) return null;

  combat.energy -= cost;
  combat.hand.splice(handIndex, 1);
  combat.cardsThisTurn += 1;
  run.stats.cardsPlayed += 1;
  const events = [{ fx: 'play', card: inst }];
  let exhausted = def.type === 'power';

  for (const e of cardFx(inst)) {
    switch (e.k) {
      case 'dmg': {
        const targets = def.target === 'all' ? living(combat) : [target];
        for (const t of targets) {
          for (let h = 0; h < (e.hits ?? 1) && t.hp > 0; h++) {
            let base = e.v + combat.status.might;
            if (!combat.firstAttackUsed && hasRelic(run, 'fisher-hook')) base += 6;
            combat.firstAttackUsed = true;
            hurtEnemy(run, combat, t, base, events);
          }
        }
        break;
      }
      case 'dmgFromBlock': {
        const base = combat.playerBlock + combat.status.might;
        combat.firstAttackUsed = true;
        hurtEnemy(run, combat, target, base, events);
        break;
      }
      case 'block':
        combat.playerBlock += e.v;
        events.push({ fx: 'block', who: 'player', amount: e.v });
        break;
      case 'draw': drawCards(run, combat, e.v); events.push({ fx: 'draw', amount: e.v }); break;
      case 'energy': combat.energy += e.v; events.push({ fx: 'energy', amount: e.v }); break;
      case 'exposed': case 'dulled': case 'rot': {
        const targets = e.all ? living(combat) : [target];
        for (const t of targets) {
          t.status[e.k] += e.v;
          events.push({ fx: 'status', who: t.uid, status: e.k, amount: e.v });
        }
        break;
      }
      case 'might': combat.status.might += e.v; events.push({ fx: 'status', who: 'player', status: 'might', amount: e.v }); break;
      case 'thorns': combat.status.thorns += e.v; events.push({ fx: 'status', who: 'player', status: 'thorns', amount: e.v }); break;
      case 'regen': combat.status.regen += e.v; events.push({ fx: 'status', who: 'player', status: 'regen', amount: e.v }); break;
      case 'drawTurn': combat.status.drawTurn += e.v; events.push({ fx: 'power', who: 'player' }); break;
      case 'energyTurn': combat.status.energyTurn += e.v; events.push({ fx: 'power', who: 'player' }); break;
      case 'heal': heal(run, e.v); events.push({ fx: 'heal', who: 'player', amount: e.v }); break;
      case 'loseHp': run.hp -= e.v; events.push({ fx: 'hit', who: 'player', amount: e.v, blocked: 0 }); break;
      case 'gold': gainGold(run, e.v); events.push({ fx: 'gold', amount: e.v }); break;
      case 'exhaust': exhausted = true; break;
      default: break;
    }
  }
  (exhausted ? combat.exhaust : combat.discard).push(inst);
  checkOver(run, combat, events);
  return events;
}

// Use potions[index]; targetIndex for enemy-target vials.
export function usePotion(run, combat, index, targetIndex = 0) {
  if (combat.over) return null;
  const id = run.potions[index];
  if (!id) return null;
  const events = [{ fx: 'potion', id }];
  const target = combat.enemies[targetIndex];
  switch (id) {
    case 'ember-vial': if (!target || target.hp <= 0) return null; hurtEnemy(run, combat, target, 14, events); break;
    case 'brine-vial': combat.playerBlock += 14; events.push({ fx: 'block', who: 'player', amount: 14 }); break;
    case 'swift-vial': drawCards(run, combat, 3); events.push({ fx: 'draw', amount: 3 }); break;
    case 'fury-vial': combat.status.might += 2; events.push({ fx: 'status', who: 'player', status: 'might', amount: 2 }); break;
    case 'mending-vial': heal(run, 14); events.push({ fx: 'heal', who: 'player', amount: 14 }); break;
    case 'rot-vial':
      for (const t of living(combat)) { t.status.rot += 6; events.push({ fx: 'status', who: t.uid, status: 'rot', amount: 6 }); }
      break;
    default: return null;
  }
  run.potions.splice(index, 1);
  checkOver(run, combat, events);
  return events;
}

// End the keeper's turn: hand is discarded, each living enemy acts on its
// telegraphed intent (Brine-rot ticks first), then a fresh turn begins.
export function endTurn(run, combat) {
  if (combat.over) return [];
  const events = [{ fx: 'endTurn' }];
  combat.discard.push(...combat.hand);
  combat.hand = [];
  if (combat.status.exposed > 0) combat.status.exposed -= 1;
  if (combat.status.dulled > 0) combat.status.dulled -= 1;

  for (const enemy of living(combat)) {
    if (combat.over) break;
    // Brine-rot bites before the enemy moves.
    if (enemy.status.rot > 0) {
      enemy.hp -= enemy.status.rot;
      events.push({ fx: 'hit', who: enemy.uid, amount: enemy.status.rot, blocked: 0, rot: true });
      enemy.status.rot -= 1;
      if (enemy.hp <= 0) { events.push({ fx: 'death', who: enemy.uid }); continue; }
    }
    enemy.block = 0;
    const move = enemy.intent;
    events.push({ fx: 'enemyAct', who: enemy.uid, move: move.name, kind: move.kind });
    if (move.kind === 'attack') {
      let base = move.dmg + enemy.status.might;
      if (enemy.status.dulled > 0) base = Math.floor(base * 0.75);
      for (let h = 0; h < (move.hits ?? 1); h++) {
        hurtPlayer(run, combat, base, events, enemy);
        if (run.hp <= 0 || enemy.hp <= 0) break;
      }
    }
    if (move.block) { enemy.block += move.block; events.push({ fx: 'block', who: enemy.uid, amount: move.block }); }
    if (move.might) { enemy.status.might += move.might; events.push({ fx: 'status', who: enemy.uid, status: 'might', amount: move.might }); }
    if (move.apply) {
      for (const [status, v] of Object.entries(move.apply)) {
        combat.status[status] += v;
        events.push({ fx: 'status', who: 'player', status, amount: v });
      }
    }
    if (enemy.status.exposed > 0) enemy.status.exposed -= 1;
    if (enemy.status.dulled > 0) enemy.status.dulled -= 1;
    enemy.intent = rollIntent(run, enemy);
    checkOver(run, combat, events);
  }
  checkOver(run, combat, events);
  if (combat.over) return events;

  // New keeper turn.
  combat.turn += 1;
  combat.cardsThisTurn = 0;
  combat.playerBlock = 0;
  combat.energy = combat.maxEnergy + combat.status.energyTurn;
  if (combat.status.regen > 0) {
    heal(run, combat.status.regen);
    events.push({ fx: 'heal', who: 'player', amount: combat.status.regen });
  }
  if (combat.status.rot > 0) {
    run.hp -= combat.status.rot;
    events.push({ fx: 'hit', who: 'player', amount: combat.status.rot, blocked: 0, rot: true });
    combat.status.rot -= 1;
    checkOver(run, combat, events);
    if (combat.over) return events;
  }
  drawCards(run, combat, 5 + combat.status.drawTurn);
  events.push({ fx: 'newTurn', turn: combat.turn });
  return events;
}

// ---------------------------------------------------------------- rewards
export function rollCardRewards(run, count = null) {
  const n = count ?? (hasRelic(run, 'paper-boat') ? 4 : 3);
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const picks = [];
  const seen = new Set();
  let guard = 0;
  while (picks.length < n && guard++ < 200) {
    const rarity = run.rng.weighted([['common', 62], ['uncommon', 30], ['rare', 8]]);
    const options = pool.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (options.length === 0) continue;
    const card = run.rng.pick(options);
    seen.add(card.id);
    picks.push({ id: card.id, up: run.rng.chance(0.12) });
  }
  return picks;
}

export function rollRelic(run) {
  const options = RELICS.filter((r) => !hasRelic(run, r.id));
  return options.length ? run.rng.pick(options).id : null;
}

export function rollPotion(run) {
  return run.rng.pick(POTIONS).id;
}

export function combatGold(run, kind) {
  if (kind === 'elite') return run.rng.int(38, 55);
  if (kind === 'boss') return run.rng.int(90, 120);
  return run.rng.int(14, 26);
}

// ---------------------------------------------------------------- shop
export function genShop(run) {
  const discount = hasRelic(run, 'brass-compass') ? 0.75 : 1;
  const price = (lo, hi) => Math.round(run.rng.int(lo, hi) * discount);
  const cards = rollCardRewards(run, 5).map((inst) => {
    const rarity = CARD_BY_ID[inst.id].rarity;
    const [lo, hi] = { common: [45, 65], uncommon: [70, 95], rare: [130, 170] }[rarity];
    return { inst, price: price(lo, hi), sold: false };
  });
  const relicId = rollRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: price(140, 180), sold: false } : null,
    potion: { id: rollPotion(run), price: price(38, 55), sold: false },
    removePrice: price(60, 60),
    removed: false,
  };
}

// ---------------------------------------------------------------- events
// Applies an event choice; returns a result sentence for the UI. Choices that
// cannot be afforded return null and change nothing.
export function applyEventChoice(run, choice) {
  const fx = choice.fx;
  switch (fx.kind) {
    case 'nothing': return 'You move on, lantern high.';
    case 'payHeal':
      if (run.gold < fx.gold) return null;
      run.gold -= fx.gold; heal(run, fx.heal);
      return `The candles flare kindly. Healed ${fx.heal} HP.`;
    case 'relicHurt': {
      run.hp -= fx.hp;
      const id = rollRelic(run);
      if (id) { gainRelic(run, id); return `The dark takes its toll (−${fx.hp} HP), but you leave with a keepsake.`; }
      gainGold(run, 50);
      return `The dark takes its toll (−${fx.hp} HP). You pocket 50 tallies instead.`;
    }
    case 'rareCard': {
      const rares = CARDS.filter((c) => c.rarity === 'rare');
      const card = run.rng.pick(rares);
      run.deck.push({ id: card.id, up: false });
      return `“${card.name}” joins your deck. The book closes itself.`;
    }
    case 'heal': heal(run, fx.heal); return `Warmth returns to your hands. Healed ${fx.heal} HP.`;
    case 'gold': gainGold(run, fx.gold); return `You gain ${fx.gold} tallies.`;
    case 'removeGold': {
      if (run.deck.length <= 5) return null;
      const i = run.rng.int(0, run.deck.length - 1);
      const [gone] = run.deck.splice(i, 1);
      gainGold(run, fx.gold);
      return `The merchant eats the memory of “${CARD_BY_ID[gone.id].name}”. +${fx.gold} tallies.`;
    }
    case 'buyPotion':
      if (run.gold < fx.gold || run.potions.length >= run.potionSlots) return null;
      run.gold -= fx.gold;
      run.potions.push(rollPotion(run));
      return 'A vial changes hands. It sloshes ominously.';
    case 'gamble':
      if (run.rng.chance(0.6)) { gainGold(run, fx.gold); return `A strongbox! +${fx.gold} tallies.`; }
      run.hp -= fx.hp;
      return `A rusted trap snaps shut. −${fx.hp} HP.`;
    case 'upgradeRandom': {
      const options = run.deck.filter((c) => !c.up);
      if (options.length === 0) { heal(run, 8); return 'Your deck already shines. Healed 8 HP.'; }
      const card = run.rng.pick(options);
      card.up = true;
      return `“${CARD_BY_ID[card.id].name}” is upgraded.`;
    }
    case 'maxHp': run.maxHp += fx.v; heal(run, fx.v); return `The water is cold and kind. Max HP +${fx.v}.`;
    case 'potion':
      if (run.potions.length >= run.potionSlots) { gainGold(run, 25); return 'Your belt is full; you sell the vial for 25 tallies.'; }
      run.potions.push(fx.id);
      return 'You fill a vial with glowing water.';
    default: return 'Nothing happens.';
  }
}

export function canAffordChoice(run, choice) {
  const fx = choice.fx;
  if (fx.gold && (fx.kind === 'payHeal' || fx.kind === 'buyPotion') && run.gold < fx.gold) return false;
  if (fx.kind === 'buyPotion' && run.potions.length >= run.potionSlots) return false;
  if (fx.kind === 'removeGold' && run.deck.length <= 5) return false;
  return true;
}
