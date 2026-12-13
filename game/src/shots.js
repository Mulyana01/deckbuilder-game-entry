// Emberbound — screenshot scenes (?shot=cover|map|reward|boss&seed=7).
// Each scene jumps straight into a rich, honest game state using the real
// run/combat machinery: a full hand with energy and intents, the branching
// map, a 1-of-3 draft, and the boss fight. No mock UI, no fake numbers.

import { draftRewards, newEntry } from './cards.js';
import { startCombat } from './combat.js';
import { spawnEnemy } from './enemies.js';

export function shotFromUrl() {
  const shot = new URLSearchParams(location.search).get('shot');
  return ['cover', 'map', 'reward', 'boss'].includes(shot) ? shot : null;
}

// A mid-run deck: starters plus drafted synergy pieces, one upgraded.
function seasonedDeck(run) {
  run.deck = [
    newEntry('ember_strike'), newEntry('ember_strike'),
    { id: 'ember_strike', upgraded: true },
    newEntry('ash_guard'), newEntry('ash_guard'), newEntry('ash_guard'),
    newEntry('kindle'), newEntry('smoke_step'),
    newEntry('cinder_arc'), newEntry('backdraft'),
    newEntry('ember_ward'), newEntry('fan_the_flames'),
    newEntry('heart_of_coals'), newEntry('deep_breath'),
  ];
  run.gold = 132;
}

export function applyShot(game, shot) {
  const run = game.run;
  if (shot === 'map') {
    seasonedDeck(run);
    run.floor = 3;
    run.hp = 57;
    // Walk a plausible route so visited/current/reachable all show.
    let node = run.map.byId.get(run.currentNodeId);
    for (let step = 0; step < 3 && node.next.length; step++) {
      const nextId = node.next[Math.min(1, node.next.length - 1)];
      node = run.map.byId.get(nextId);
      node.visited = true;
      run.currentNodeId = node.id;
    }
    game.screen = 'map';
    return;
  }

  if (shot === 'reward') {
    seasonedDeck(run);
    run.floor = 4;
    run.hp = 49;
    game.pendingReward = {
      choices: [
        newEntry('meteor_fall'),
        { id: 'slag_hammer', upgraded: false },
        newEntry('battle_rhythm'),
      ],
      gold: 38,
      afterBoss: false,
    };
    game.screen = 'reward';
    return;
  }

  if (shot === 'boss') {
    seasonedDeck(run);
    run.floor = 9;
    run.hp = 44;
    const boss = spawnEnemy(run.rng, 'kiln_heart', 9);
    boss.hp = 121;
    boss.burn = 6;
    boss.vulnerable = 2;
    boss.intent = { kind: 'attack', amount: 16, hits: 1 };
    const imp = spawnEnemy(run.rng, 'ash_imp', 9);
    imp.intent = { kind: 'buff', amount: 1, hits: 1 };
    game.combat = startCombat(run, [boss, imp]);
    game.combat.hand = [
      newEntry('backdraft'), newEntry('ash_guard'), newEntry('kindle'),
      newEntry('cinder_arc'), newEntry('smoke_step'),
    ];
    game.combat.block = 9;
    game.combat.strength = 1;
    game.combat.turn = 4;
    game.combat.log = 'The Kiln Heart winds up a 16-damage blow — block it or burn it down!';
    game.roomLabel = '🌋 BOSS · Floor 9';
    game.roomKind = 'boss';
    game.screen = 'combat';
    return;
  }

  // cover: a lively mid-fight — full hand, energy orb, intents, all piles.
  seasonedDeck(run);
  run.floor = 3;
  run.hp = 61;
  const wolf = spawnEnemy(run.rng, 'cinder_wolf', 3);
  wolf.hp = 26;
  wolf.burn = 4;
  wolf.intent = { kind: 'attack', amount: 8, hits: 1 };
  const moth = spawnEnemy(run.rng, 'hex_moth', 3);
  moth.intent = { kind: 'guard', amount: 8, hits: 1 };
  const imp = spawnEnemy(run.rng, 'ash_imp', 3);
  imp.vulnerable = 2;
  imp.intent = { kind: 'attack', amount: 4, hits: 2 };
  game.combat = startCombat(run, [wolf, moth, imp]);
  game.combat.hand = [
    { id: 'ember_strike', upgraded: true },
    newEntry('ash_guard'),
    newEntry('kindle'),
    newEntry('cinder_arc'),
    newEntry('backdraft'),
  ];
  game.combat.discardPile = [newEntry('smoke_step'), newEntry('ash_guard')];
  game.combat.exhaustPile = [newEntry('deep_breath')];
  game.combat.block = 7;
  game.combat.turn = 2;
  game.combat.log = 'Wolf attacks for 8, Imp strikes twice — spend 3 Energy, then End Turn.';
  game.roomLabel = '⚔️ Battle · Floor 3';
  game.roomKind = 'battle';
  game.screen = 'combat';
}

// Keep the draft helper referenced for future scenes without dead imports.
export { draftRewards };
