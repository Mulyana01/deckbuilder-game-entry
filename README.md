# Emberbound — Roguelike Deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mulyana01/deckbuilder-game-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mulyana01/deckbuilder-game-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder that runs in one browser page — no build
step, no network, no external assets. Climb the branching ash-road, draft a
deck of ember / guard / draw cards, read every enemy's telegraphed intent,
and put out **The Kiln Heart** at the end of the map.

## How to play

- **Pick your path.** The whole map is visible: battle ⚔️, elite 💀, rest 🏕️,
  shop 🛒 and treasure 💎 rooms branch across 8 floors toward the boss 🌋.
  Click a glowing room to travel there, node by node.
- **Fight with cards.** Each turn you draw 5 cards and get **3 Energy**.
  Click a card (or press **1–5**) to play it; click an enemy first to aim
  targeted cards at it. Press **E** or *End Turn* when you are done.
- **Read the intent.** Every enemy shows what it will do next — *Attack X*,
  *Block*, *Buff*, *Summon* — above its head. Block absorbs damage, then
  expires at the start of your next turn.
- **Build the deck.** Winning a fight drafts **1 of 3** cards. Rest sites heal
  30% or upgrade a card to its stronger `+` version. Shops sell cards and can
  remove one from your deck for 75 gold. Treasure gives gold plus a card.
- **Synergies.** 20 original cards in three families: *ember/burn* (Kindle,
  Fan the Flames, Backdraft), *guard/block* (Ash Guard, Shield Bash,
  Iron Resolve) and *draw/energy* (Deep Breath, Second Wind, Battle Rhythm),
  plus powers that stay in play all fight. Statuses: 🔥 Burn ticks each enemy
  turn, 💔 Vulnerable makes hits land 50% harder, 💪 Strength boosts attacks.
- **Win / lose.** Kill The Kiln Heart to win the run; fall to 0 HP and the
  run ends. Either way you get run statistics and a fresh climb. **M** mutes.

Add `?seed=N` to the URL to replay the exact same map and shuffles.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Screenshot scenes: `?shot=cover|map|reward|boss&seed=7` jump straight into a
mid-fight hand, the branching map, a 1-of-3 draft, and the boss fight.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and all CSS (1280×800 stage, big readable cards) |
| `game/src/main.js` | Run orchestration: screens, rooms, rewards, shop, rest |
| `game/src/cards.js` | The 20-card pool, starter deck, upgrades, draft weights |
| `game/src/enemies.js` | Bestiary, encounters, telegraphed intent rolls |
| `game/src/map.js` | Branching room-map generation and layout |
| `game/src/combat.js` | Turn rules: energy, block, burn, vulnerable, powers |
| `game/src/render.js` | DOM rendering for every screen |
| `game/src/input.js` | Mouse + keyboard (1–5, E, M, Enter) |
| `game/src/shots.js` | Screenshot scenes |
| `game/src/random.js` | Seeded RNG (xorshift32) |
| `game/src/audio.js` | WebAudio bleeps, no sound files |
| `main.ts` / `serve.ts` | make.fun hand-in and local static server |
| `vendor/makefun-game.ts` | Vendored make.fun dossier library (unmodified) |
