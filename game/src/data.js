// Drownlight content tables: cards, enemies, keepsakes (relics), vials (potions)
// and flooded-vault events. Everything here is original to this game.
//
// Card effects use a tiny declarative DSL interpreted by engine.js:
//   { k:'dmg', v, hits }      damage to the chosen enemy (or all, if target:'all')
//   { k:'block', v }          gain Block (absorbs damage this turn)
//   { k:'draw', v }           draw cards      { k:'energy', v }  gain Flame (energy)
//   { k:'exposed'|'dulled'|'rot', v, all? }  apply a status to enemy / all enemies
//   { k:'might', v }          +Strength       { k:'heal', v }    restore HP
//   { k:'loseHp', v }         pay HP          { k:'gold', v }    gain brass tallies
//   { k:'thorns'|'regen'|'drawTurn'|'energyTurn', v }  lasting powers
//   { k:'dmgFromBlock' }      deal damage equal to your Block
//   { k:'exhaust' }           this card leaves the combat after use
// `up` overrides cost and/or fx when the card is upgraded at a rest shrine.
// Rules text is generated from fx (see cardText) so upgraded numbers never lie.

export const STATUS = {
  exposed: { name: 'Exposed', icon: '◎', blurb: 'Takes 50% more damage from attacks.' },
  dulled: { name: 'Dulled', icon: '◐', blurb: 'Deals 25% less attack damage.' },
  rot: { name: 'Brine-rot', icon: '☣', blurb: 'Loses HP equal to Brine-rot at turn start, then it fades by 1.' },
  might: { name: 'Might', icon: '✦', blurb: 'Attacks deal that much extra damage per hit.' },
  thorns: { name: 'Thornward', icon: '♆', blurb: 'Attackers take damage when they strike.' },
  regen: { name: 'Regrowth', icon: '❧', blurb: 'Restores HP at the start of each turn.' },
};

const C = (id, name, cost, type, rarity, target, art, fx, up, flavor) =>
  ({ id, name, cost, type, rarity, target, art, fx, up, flavor });

export const CARDS = [
  // ---- starter deck (10 cards) ----
  C('strike', 'Lantern Strike', 1, 'attack', 'starter', 'enemy', 'flame',
    [{ k: 'dmg', v: 7 }], { fx: [{ k: 'dmg', v: 10 }] }, 'The flame remembers every hand that held it.'),
  C('guard', 'Hold the Light', 1, 'skill', 'starter', 'self', 'shield',
    [{ k: 'block', v: 6 }], { fx: [{ k: 'block', v: 9 }] }, 'Cup your hands. The dark leans closer.'),
  C('shove', 'Silt Shove', 1, 'attack', 'starter', 'enemy', 'wave',
    [{ k: 'dmg', v: 5 }, { k: 'dulled', v: 1 }], { fx: [{ k: 'dmg', v: 7 }, { k: 'dulled', v: 2 }] },
    'Mud in the eyes buys a heartbeat.'),
  // ---- common attacks ----
  C('ember-arc', 'Ember Arc', 1, 'attack', 'common', 'enemy', 'arc',
    [{ k: 'dmg', v: 8 }], { fx: [{ k: 'dmg', v: 11 }] }, 'A crescent of sparks over black water.'),
  C('twin-wicks', 'Twin Wicks', 1, 'attack', 'common', 'enemy', 'twin',
    [{ k: 'dmg', v: 4, hits: 2 }], { fx: [{ k: 'dmg', v: 5, hits: 2 }] }, 'Two small flames, twice as rude.'),
  C('glass-shard', 'Tideglass Shard', 0, 'attack', 'common', 'enemy', 'shard',
    [{ k: 'dmg', v: 4 }], { fx: [{ k: 'dmg', v: 6 }] }, 'The sea files its teeth on the shore.'),
  C('drench', 'Drench', 1, 'attack', 'common', 'all', 'wave',
    [{ k: 'dmg', v: 5 }], { fx: [{ k: 'dmg', v: 7 }] }, 'Everyone gets wet. Everyone.'),
  C('hookline', 'Hook & Line', 1, 'attack', 'common', 'enemy', 'hook',
    [{ k: 'dmg', v: 7 }, { k: 'draw', v: 1 }], { fx: [{ k: 'dmg', v: 9 }, { k: 'draw', v: 1 }] },
    'Something always bites down here.'),
  C('salt-bite', 'Salt Bite', 1, 'attack', 'common', 'enemy', 'salt',
    [{ k: 'dmg', v: 5 }, { k: 'rot', v: 3 }], { fx: [{ k: 'dmg', v: 6 }, { k: 'rot', v: 5 }] },
    'It festers in the shape of a prayer.'),
  // ---- common skills ----
  C('brace', 'Brace the Door', 1, 'skill', 'common', 'self', 'door',
    [{ k: 'block', v: 8 }], { fx: [{ k: 'block', v: 11 }] }, 'Oak, iron, and stubbornness.'),
  C('kindle', 'Kindle', 0, 'skill', 'common', 'self', 'flame',
    [{ k: 'energy', v: 1 }, { k: 'exhaust' }], { fx: [{ k: 'energy', v: 2 }, { k: 'exhaust' }] },
    'Blow gently. Something older blows back.'),
  C('survey', 'Survey the Dark', 1, 'skill', 'common', 'self', 'eye',
    [{ k: 'draw', v: 2 }], { cost: 0, fx: [{ k: 'draw', v: 2 }] }, 'Count the drips. Name the shadows.'),
  C('oil-slick', 'Oil Slick', 1, 'skill', 'common', 'all', 'oil',
    [{ k: 'dulled', v: 1, all: true }, { k: 'exposed', v: 1, all: true }],
    { fx: [{ k: 'dulled', v: 2, all: true }, { k: 'exposed', v: 2, all: true }] },
    'Lamp oil on wet stone: a keeper’s trick.'),
  C('bandage', 'Salt Bandage', 1, 'skill', 'common', 'self', 'bandage',
    [{ k: 'block', v: 4 }, { k: 'heal', v: 3 }, { k: 'exhaust' }],
    { fx: [{ k: 'block', v: 6 }, { k: 'heal', v: 5 }, { k: 'exhaust' }] }, 'Stings like honesty.'),
  // ---- uncommon attacks ----
  C('bell-toll', 'Bell Toll', 2, 'attack', 'uncommon', 'all', 'bell',
    [{ k: 'dmg', v: 9 }, { k: 'dulled', v: 1, all: true }],
    { fx: [{ k: 'dmg', v: 12 }, { k: 'dulled', v: 2, all: true }] },
    'The drowned chapel still keeps the hour.'),
  C('grapple', 'Grappling Chain', 2, 'attack', 'uncommon', 'enemy', 'chain',
    [{ k: 'dmg', v: 10 }, { k: 'exposed', v: 2 }], { fx: [{ k: 'dmg', v: 13 }, { k: 'exposed', v: 3 }] },
    'It holds. Whatever it holds, it holds.'),
  C('riptide', 'Riptide', 2, 'attack', 'uncommon', 'enemy', 'wave',
    [{ k: 'dmg', v: 5, hits: 3 }], { fx: [{ k: 'dmg', v: 6, hits: 3 }] },
    'The current takes its fee in flesh.'),
  C('lantern-swing', 'Lantern Swing', 2, 'attack', 'uncommon', 'enemy', 'lantern',
    [{ k: 'dmgFromBlock' }], { fx: [{ k: 'block', v: 4 }, { k: 'dmgFromBlock' }] },
    'A wall, swung like a mace.'),
  C('brine-lance', 'Brine Lance', 2, 'attack', 'uncommon', 'enemy', 'lance',
    [{ k: 'dmg', v: 14 }], { fx: [{ k: 'dmg', v: 18 }] }, 'Frozen seawater, sharpened by spite.'),
  C('rot-bloom', 'Rot Bloom', 1, 'attack', 'uncommon', 'all', 'bloom',
    [{ k: 'rot', v: 4, all: true }], { fx: [{ k: 'rot', v: 6, all: true }] },
    'Flowers grow in the flooded dark. Do not pick them.'),
  // ---- uncommon skills & powers ----
  C('tidewall', 'Tidewall', 2, 'skill', 'uncommon', 'self', 'wall',
    [{ k: 'block', v: 14 }], { fx: [{ k: 'block', v: 18 }] }, 'The sea stands up and says no.'),
  C('second-breath', 'Second Breath', 1, 'skill', 'uncommon', 'self', 'breath',
    [{ k: 'draw', v: 2 }, { k: 'energy', v: 1 }, { k: 'exhaust' }],
    { fx: [{ k: 'draw', v: 3 }, { k: 'energy', v: 1 }, { k: 'exhaust' }] },
    'Air pockets hide in drowned rooms.'),
  C('blood-oil', 'Blood & Oil', 0, 'skill', 'uncommon', 'self', 'drop',
    [{ k: 'loseHp', v: 3 }, { k: 'energy', v: 2 }, { k: 'exhaust' }],
    { fx: [{ k: 'loseHp', v: 2 }, { k: 'energy', v: 2 }, { k: 'exhaust' }] },
    'Anything burns, if you are desperate enough.'),
  C('thorn-rosary-card', 'Thorn Rosary', 1, 'power', 'uncommon', 'self', 'rosary',
    [{ k: 'thorns', v: 3 }], { fx: [{ k: 'thorns', v: 5 }] }, 'Count the beads. Bleed a little.'),
  C('keeper-stance', 'Keeper’s Stance', 1, 'power', 'uncommon', 'self', 'stance',
    [{ k: 'might', v: 2 }], { fx: [{ k: 'might', v: 3 }] }, 'Feet planted. Flame high.'),
  C('mending-verse', 'Mending Verse', 1, 'power', 'uncommon', 'self', 'verse',
    [{ k: 'regen', v: 2 }], { fx: [{ k: 'regen', v: 3 }] }, 'Sung low, so the water cannot hear.'),
  C('gilded-verse', 'Gilded Verse', 1, 'skill', 'uncommon', 'self', 'coin',
    [{ k: 'gold', v: 12 }, { k: 'block', v: 5 }, { k: 'exhaust' }],
    { fx: [{ k: 'gold', v: 20 }, { k: 'block', v: 7 }, { k: 'exhaust' }] },
    'The vault pays for a good performance.'),
  // ---- rare ----
  C('sunken-sun', 'The Sunken Sun', 3, 'attack', 'rare', 'all', 'sun',
    [{ k: 'dmg', v: 16 }, { k: 'exposed', v: 2, all: true }],
    { fx: [{ k: 'dmg', v: 20 }, { k: 'exposed', v: 3, all: true }] },
    'It fell here long ago. It has not gone out.'),
  C('executioner-bell', 'Executioner’s Bell', 2, 'attack', 'rare', 'enemy', 'bell',
    [{ k: 'dmg', v: 12 }, { k: 'rot', v: 6 }], { fx: [{ k: 'dmg', v: 15 }, { k: 'rot', v: 8 }] },
    'One toll for the guilty. Two for the rest.'),
  C('perpetual-flame', 'Perpetual Flame', 2, 'power', 'rare', 'self', 'flame',
    [{ k: 'energyTurn', v: 1 }], { cost: 1, fx: [{ k: 'energyTurn', v: 1 }] },
    'It does not gutter. It does not forgive.'),
  C('cartographer', 'Cartographer’s Eye', 1, 'power', 'rare', 'self', 'eye',
    [{ k: 'drawTurn', v: 1 }], { cost: 0, fx: [{ k: 'drawTurn', v: 1 }] },
    'Every corridor, memorised. Every exit, doubted.'),
  C('floodgate', 'Open the Floodgate', 2, 'skill', 'rare', 'self', 'gate',
    [{ k: 'block', v: 10 }, { k: 'draw', v: 2 }, { k: 'energy', v: 1 }],
    { fx: [{ k: 'block', v: 13 }, { k: 'draw', v: 3 }, { k: 'energy', v: 1 }] },
    'Let the whole vault in at once.'),
  C('last-verse', 'The Last Verse', 3, 'attack', 'rare', 'enemy', 'verse',
    [{ k: 'dmg', v: 9, hits: 3 }], { fx: [{ k: 'dmg', v: 11, hits: 3 }] },
    'The hymn ends. So does everything else.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'shove', 'survey',
];

// Effective cost / effects of a card instance { id, up }.
export function cardCost(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up?.cost !== undefined ? def.up.cost : def.cost;
}
export function cardFx(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up?.fx ? def.up.fx : def.fx;
}

// Human rules text generated from the effect list (numbers always match the upgrade).
export function cardText(inst) {
  const def = CARD_BY_ID[inst.id];
  const parts = [];
  for (const e of cardFx(inst)) {
    switch (e.k) {
      case 'dmg':
        parts.push(`Deal <b>${e.v}</b> damage${e.hits > 1 ? ` <b>${e.hits}</b> times` : ''}${def.target === 'all' ? ' to ALL enemies' : ''}.`);
        break;
      case 'dmgFromBlock': parts.push('Deal damage equal to your <b>Block</b>.'); break;
      case 'block': parts.push(`Gain <b>${e.v} Block</b>.`); break;
      case 'draw': parts.push(`Draw <b>${e.v}</b> card${e.v > 1 ? 's' : ''}.`); break;
      case 'energy': parts.push(`Gain <b>${e.v} Flame</b>.`); break;
      case 'exposed': parts.push(`Apply <b>${e.v} Exposed</b>${e.all ? ' to ALL enemies' : ''}.`); break;
      case 'dulled': parts.push(`Apply <b>${e.v} Dulled</b>${e.all ? ' to ALL enemies' : ''}.`); break;
      case 'rot': parts.push(`Apply <b>${e.v} Brine-rot</b>${e.all ? ' to ALL enemies' : ''}.`); break;
      case 'might': parts.push(`Gain <b>${e.v} Might</b>.`); break;
      case 'heal': parts.push(`Heal <b>${e.v} HP</b>.`); break;
      case 'loseHp': parts.push(`Lose <b>${e.v} HP</b>.`); break;
      case 'gold': parts.push(`Gain <b>${e.v} tallies</b>.`); break;
      case 'thorns': parts.push(`Gain <b>${e.v} Thornward</b>.`); break;
      case 'regen': parts.push(`Gain <b>${e.v} Regrowth</b>.`); break;
      case 'drawTurn': parts.push('Draw <b>1</b> extra card each turn.'); break;
      case 'energyTurn': parts.push('Gain <b>1</b> extra Flame each turn.'); break;
      case 'exhaust': parts.push('<i>Exhaust.</i>'); break;
      default: break;
    }
  }
  return parts.join(' ');
}

export const RARITY_PRICE = { common: [45, 65], uncommon: [70, 95], rare: [130, 170] };

// ---------------------------------------------------------------- enemies
// Move kinds: attack (dmg x hits), block, buff (might/block), debuff (apply status
// to the keeper), mixed. `weight` steers the intent roll; `after` forces a follow-up
// move name so bosses can telegraph two-beat patterns.
const E = (id, name, hp, art, kind, moves, blurb) => ({ id, name, hp, art, kind, moves, blurb });

export const ENEMIES = [
  E('silt-husk', 'Silt Husk', [22, 28], 'husk', 'normal', [
    { name: 'Mud Slap', kind: 'attack', dmg: 6, weight: 3 },
    { name: 'Pack Mud', kind: 'block', block: 8, weight: 1 },
    { name: 'Choking Silt', kind: 'debuff', apply: { dulled: 1 }, weight: 1 },
  ], 'A drowned porter, still carrying nothing.'),
  E('lantern-eel', 'Lantern Eel', [19, 25], 'eel', 'normal', [
    { name: 'Snap', kind: 'attack', dmg: 4, hits: 2, weight: 3 },
    { name: 'Glow Lure', kind: 'debuff', apply: { exposed: 1 }, weight: 1 },
  ], 'Its light is not for you.'),
  E('bell-ringer', 'Drowned Bell-Ringer', [29, 36], 'ringer', 'normal', [
    { name: 'Rope Pull', kind: 'attack', dmg: 9, weight: 2 },
    { name: 'Toll', kind: 'debuff', apply: { dulled: 2 }, weight: 1 },
    { name: 'Brace', kind: 'block', block: 10, weight: 1 },
  ], 'He rings for a congregation of water.'),
  E('glass-crab', 'Tideglass Crab', [26, 33], 'crab', 'normal', [
    { name: 'Pincer', kind: 'attack', dmg: 7, weight: 2 },
    { name: 'Shell Up', kind: 'block', block: 12, weight: 2 },
    { name: 'Shard Spray', kind: 'attack', dmg: 4, hits: 2, weight: 1 },
  ], 'Armoured in the vault’s broken windows.'),
  E('choir-waif', 'Choir Waif', [24, 30], 'waif', 'normal', [
    { name: 'Shriek', kind: 'attack', dmg: 6, weight: 2 },
    { name: 'Harmonise', kind: 'buff', might: 2, weight: 1 },
    { name: 'Cold Verse', kind: 'debuff', apply: { rot: 2 }, weight: 1 },
  ], 'She sings the hymn backwards now.'),
  E('vault-warden', 'Vault Warden', [38, 47], 'warden', 'normal', [
    { name: 'Halberd Arc', kind: 'attack', dmg: 11, weight: 2 },
    { name: 'Shield Wall', kind: 'block', block: 14, weight: 1 },
    { name: 'Mark', kind: 'debuff', apply: { exposed: 2 }, weight: 1 },
  ], 'The keys on its belt open nothing anymore.'),
  E('ink-squid', 'Ledger Squid', [28, 36], 'squid', 'normal', [
    { name: 'Ink Lash', kind: 'attack', dmg: 6, hits: 2, weight: 2 },
    { name: 'Blot', kind: 'debuff', apply: { dulled: 1, exposed: 1 }, weight: 1 },
  ], 'It keeps the accounts of the drowned.'),
  E('candle-knight', 'Candle Knight', [35, 43], 'knight', 'normal', [
    { name: 'Wax Blade', kind: 'attack', dmg: 10, weight: 2 },
    { name: 'Melt & Mend', kind: 'buff', block: 10, might: 1, weight: 1 },
  ], 'His flame is the only one allowed to burn.'),
  // ---- elites ----
  E('abbess', 'The Sunken Abbess', [68, 78], 'abbess', 'elite', [
    { name: 'Censer Swing', kind: 'attack', dmg: 12, weight: 2 },
    { name: 'Drowning Psalm', kind: 'debuff', apply: { dulled: 2, rot: 2 }, weight: 1 },
    { name: 'Veil of Silt', kind: 'block', block: 16, weight: 1 },
    { name: 'Ascend', kind: 'buff', might: 3, weight: 1 },
  ], 'She baptises visitors. Permanently.'),
  E('engine', 'The Flood Engine', [80, 92], 'engine', 'elite', [
    { name: 'Piston Slam', kind: 'attack', dmg: 14, weight: 2 },
    { name: 'Pressure Jets', kind: 'attack', dmg: 5, hits: 3, weight: 1 },
    { name: 'Repressurise', kind: 'buff', block: 18, might: 2, weight: 1 },
  ], 'Built to hold the sea back. It holds grudges instead.'),
  E('mirror-keeper', 'The Mirror Keeper', [63, 73], 'mirror', 'elite', [
    { name: 'Reflected Strike', kind: 'attack', dmg: 8, hits: 2, weight: 2 },
    { name: 'Your Own Voice', kind: 'debuff', apply: { exposed: 2 }, weight: 1 },
    { name: 'Polished Guard', kind: 'block', block: 15, weight: 1 },
  ], 'He wears your face, slightly wetter.'),
  // ---- boss ----
  E('drownlight-heart', 'Heart of the Drownlight', [148, 162], 'heart', 'boss', [
    { name: 'Tidal Crush', kind: 'attack', dmg: 16, weight: 2 },
    { name: 'Choir of the Deep', kind: 'debuff', apply: { dulled: 2, exposed: 1 }, weight: 1 },
    { name: 'Swell', kind: 'buff', block: 20, might: 2, weight: 1 },
    { name: 'Undertow', kind: 'attack', dmg: 6, hits: 3, weight: 1 },
  ], 'The vault’s heart, beating out the tide. Put out its light — or feed it yours.'),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter pools by depth so early floors stay fair.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['drownlight-heart'];
  if (kind === 'elite') return [rng.pick(['abbess', 'engine', 'mirror-keeper'])];
  const early = ['silt-husk', 'lantern-eel', 'glass-crab', 'choir-waif'];
  const mid = [...early, 'bell-ringer', 'ink-squid'];
  const late = [...mid, 'vault-warden', 'candle-knight'];
  const pool = floor <= 2 ? early : floor <= 5 ? mid : late;
  const count = floor <= 1 ? 1 : rng.weighted([[1, 5], [2, 4], [3, floor >= 6 ? 1 : 0]]);
  return Array.from({ length: count }, () => rng.pick(pool));
}

// ---------------------------------------------------------------- keepsakes (relics)
const R = (id, name, icon, text) => ({ id, name, icon, text });
export const RELICS = [
  R('ember-heart', 'Ember Heart', '❤', 'Raise max HP by 10 and heal 10.'),
  R('iron-lantern', 'Iron Lantern', '🏮', 'Start every combat with 6 Block.'),
  R('tideglass-lens', 'Tideglass Lens', '◉', 'Draw 2 extra cards on the first turn of combat.'),
  R('salt-candle', 'Salt Candle', '🕯', 'Heal 4 extra HP after every combat you win.'),
  R('fisher-hook', 'Fisher’s Hook', '⚓', 'Your first attack each combat deals 6 extra damage.'),
  R('widow-bell', 'Widow’s Bell', '🔔', 'Gain 1 extra Flame on the first turn against elites and the boss.'),
  R('paper-boat', 'Paper Boat', '⛵', 'Card rewards offer 4 choices instead of 3.'),
  R('thorn-rosary', 'Thorn Rosary', '♆', 'Start every combat with 3 Thornward.'),
  R('deep-pockets', 'Deep Pockets', '🧥', 'Carry 1 extra vial, and gain a random vial now.'),
  R('brass-compass', 'Brass Compass', '🧭', 'Shop prices are 25% lower.'),
  R('drowned-crown', 'Drowned Crown', '♛', 'Gain 1 extra Flame every turn.'),
  R('second-wick', 'Second Wick', '✧', 'The first time you would die, survive at 30% HP instead.'),
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// ---------------------------------------------------------------- vials (potions)
const P = (id, name, icon, color, text, target) => ({ id, name, icon, color, text, target });
export const POTIONS = [
  P('ember-vial', 'Ember Vial', '🔥', '#ff8a3c', 'Deal 14 damage to an enemy.', 'enemy'),
  P('brine-vial', 'Brine Vial', '💧', '#4cc3ff', 'Gain 14 Block.', 'self'),
  P('swift-vial', 'Swift Vial', '🌀', '#9be15d', 'Draw 3 cards.', 'self'),
  P('fury-vial', 'Fury Vial', '✦', '#ffd23c', 'Gain 2 Might.', 'self'),
  P('mending-vial', 'Mending Vial', '❧', '#7be0a3', 'Heal 14 HP.', 'self'),
  P('rot-vial', 'Rot Vial', '☣', '#b6e34c', 'Apply 6 Brine-rot to ALL enemies.', 'all'),
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

// ---------------------------------------------------------------- events
// Choice effects are interpreted in engine.js by `fx` kind.
export const EVENTS = [
  {
    id: 'shrine', title: 'A Shrine Above the Waterline',
    body: 'Candles burn here, impossibly dry. Someone tends this place — or something remembers tending it. A brass bowl waits for an offering.',
    choices: [
      { label: 'Offer 40 tallies', sub: 'Heal 18 HP', fx: { kind: 'payHeal', gold: 40, heal: 18 } },
      { label: 'Take the candles', sub: 'Gain a random keepsake, lose 6 HP', fx: { kind: 'relicHurt', hp: 6 } },
      { label: 'Leave it be', sub: 'Nothing happens', fx: { kind: 'nothing' } },
    ],
  },
  {
    id: 'flooded-library', title: 'The Flooded Library',
    body: 'Shelves lean like tired mourners. One book floats, dry, its pages turning by themselves. It shows a verse you almost recognise.',
    choices: [
      { label: 'Learn the verse', sub: 'Add a random rare card to your deck', fx: { kind: 'rareCard' } },
      { label: 'Burn it for warmth', sub: 'Heal 12 HP', fx: { kind: 'heal', heal: 12 } },
      { label: 'Close it gently', sub: 'Gain 35 tallies from its bookmark', fx: { kind: 'gold', gold: 35 } },
    ],
  },
  {
    id: 'drowned-merchant', title: 'The Drowned Merchant',
    body: '“Tallies for trinkets, keeper?” The merchant’s smile is mostly teeth and riverweed. “No refunds. No returns. No mercy.”',
    choices: [
      { label: 'Trade a memory', sub: 'Remove a random card, gain 60 tallies', fx: { kind: 'removeGold', gold: 60 } },
      { label: 'Buy a vial', sub: 'Pay 30 tallies, gain a random vial', fx: { kind: 'buyPotion', gold: 30 } },
      { label: 'Walk away', sub: 'Nothing happens', fx: { kind: 'nothing' } },
    ],
  },
  {
    id: 'air-pocket', title: 'An Air Pocket',
    body: 'A pocket of sweet, dry air under an upturned hull. For a moment you can breathe like the world above still exists.',
    choices: [
      { label: 'Rest a while', sub: 'Heal 14 HP', fx: { kind: 'heal', heal: 14 } },
      { label: 'Search the hull', sub: 'Gain 45 tallies or lose 8 HP to a trap', fx: { kind: 'gamble', gold: 45, hp: 8 } },
      { label: 'Meditate', sub: 'Upgrade a random card', fx: { kind: 'upgradeRandom' } },
    ],
  },
  {
    id: 'weeping-statue', title: 'The Weeping Statue',
    body: 'A saint of the vault weeps seawater into a font. The water glows faintly where your lantern touches it.',
    choices: [
      { label: 'Drink', sub: 'Raise max HP by 6', fx: { kind: 'maxHp', v: 6 } },
      { label: 'Fill a vial', sub: 'Gain a Mending Vial', fx: { kind: 'potion', id: 'mending-vial' } },
      { label: 'Pray', sub: 'Upgrade a random card', fx: { kind: 'upgradeRandom' } },
    ],
  },
];
