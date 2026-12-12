[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) [![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/luckyind2020/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) [![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/luckyind2020/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Drownlight 🏮

An original roguelike deckbuilder for desktop browsers. The vault flooded a century
ago; you are the last lantern-keeper, descending nine floors of drowned halls with a
deck of verses, a belt of vials, and one small flame. At the bottom beats the
**Heart of the Drownlight**. Put it out — or feed it yours.

Everything is hand-written static files: no libraries, no network requests, no image
or audio files. All artwork is inline SVG drawn in code, all sound is synthesized
with WebAudio, and every run is reproducible from a seed (`?seed=N`).

![The descent map](screenshots/1-map.jpg)
![Turn-based combat with telegraphed intents](screenshots/2-combat.jpg)

## How to play

- **Choose your path** on the branching map: ⚔ flooded halls, ♛ elites guarding
  keepsakes, 🔥 rest shrines, ⚖ tally markets, ? strange rooms, ✦ sunken caches,
  and ♥ the Heart on the final floor.
- **Fight turn-based card battles.** Draw 5 cards a turn with 3 **Flame** to spend.
  Enemy **intents** float above their heads — you always know what is coming.
  **Block** absorbs damage but fades each turn.
- **Build your deck.** After each battle, pick 1 of 3 cards (or skip — a lean deck
  draws its best verses). Upgrade cards at rest shrines, buy and remove cards at
  markets, collect keepsakes (relics) with run-changing effects, and spend vials
  (potions) at the right moment.
- **Win** by defeating the Heart; **die** and the vault keeps another keeper.
  Either way you get a run summary: floors, battles, deck, keepsakes and time.

### Controls

| Input | Action |
|---|---|
| Click card, then click enemy | Play a targeted card |
| `1`–`9` | Play the card in that hand slot |
| `Space` / `E` | End turn |
| `D` | Deck viewer |
| `H` / `Esc` | Help / close overlay, cancel targeting |
| `M` | Mute |
| Click a vial (top bar) | Use it in combat |
| Click draw / discard piles | Inspect them |

### Statuses

◎ **Exposed** (+50% damage taken) · ◐ **Dulled** (−25% damage dealt) ·
☣ **Brine-rot** (poison, ticks each turn) · ✦ **Might** (+damage per hit) ·
♆ **Thornward** (reflects attacks) · ❧ **Regrowth** (heals each turn)

## Content

- **33 cards** — 3 starters plus common / uncommon / rare attacks, skills and
  powers, every one upgradeable (e.g. *Bell Toll*, *The Sunken Sun*,
  *Perpetual Flame*, *Grappling Chain*, *Rot Bloom*).
- **12 enemies** — Silt Husks, Lantern Eels, Drowned Bell-Ringers, Tideglass
  Crabs, Choir Waifs, Vault Wardens, Ledger Squids, Candle Knights; three elites
  (the Sunken Abbess, the Flood Engine, the Mirror Keeper) and the boss.
- **12 keepsakes** — Ember Heart, Iron Lantern, Tideglass Lens, Salt Candle,
  Fisher's Hook, Widow's Bell, Paper Boat, Thorn Rosary, Deep Pockets, Brass
  Compass, Drowned Crown, Second Wick.
- **6 vials**, **5 strange-room events**, a shop with card removal, rest shrines
  (heal or upgrade), treasure caches, and seeded map generation with guaranteed
  rest/market placement.

Balance was tuned with a headless simulation bot playing full runs through the
rules engine (a decent greedy bot wins a bit over half its runs — winnable, losable).

## Run locally

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080>. Add `?seed=7` for a deterministic run, or
`?shot=map|combat|reward|boss&seed=7` for the staged screenshot states in
`shots.json`.

To produce the make.fun dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page (loads `game/src/main.js`)
- `game/src/data.js` — cards, enemies, keepsakes, vials, events
- `game/src/engine.js` — run state, map generation, combat rules, rewards, shop
- `game/src/art.js` — all SVG artwork (backdrop, keeper, enemies, card scenes)
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/rng.js` — seeded RNG
- `game/src/main.js` — screens, input, animation, screenshot staging
- `main.ts` / `serve.ts` — dossier builder / local static server (Node 22)
- `screenshots/` — the four dossier screenshots

MIT licensed. Original theme, names, art and code throughout.
