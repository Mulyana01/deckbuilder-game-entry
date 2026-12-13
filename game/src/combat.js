// Emberbound — turn-based card combat.
// Rules in one place: draw 5, 3 energy, block absorbs damage then expires,
// Burn ticks at the start of the enemy turn, Vulnerable makes hits land
// half again as hard, Strength adds to every attack hit. The UI in
// render.js only displays what this module decides.

import { cardDef } from './cards.js';
import { rollIntent, spawnEnemy } from './enemies.js';

export function startCombat(run, enemies) {
  const combat = {
    enemies,
    drawPile: run.rng.shuffle(run.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    block: 0,
    strength: 0,
    powers: [],
    turn: 1,
    log: 'Your turn — play cards, then End Turn (E).',
    events: [], // floating numbers for the renderer: {target, text, kind}
    over: false,
    won: false,
  };
  drawCards(run, combat, 5);
  return combat;
}

export function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.log = 'Discard pile shuffled back into the deck.';
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function damageEnemy(combat, enemy, raw) {
  let amount = raw;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  combat.events.push({
    target: enemy.uid,
    text: dealt > 0 ? `-${dealt}` : 'Blocked',
    kind: dealt > 0 ? 'damage' : 'block',
  });
  return dealt;
}

function damagePlayer(run, combat, raw) {
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const dealt = raw - blocked;
  run.hp = Math.max(0, run.hp - dealt);
  combat.events.push({
    target: 'player',
    text: dealt > 0 ? `-${dealt}` : 'Blocked',
    kind: dealt > 0 ? 'hurt' : 'block',
  });
  return dealt;
}

export function needsTarget(def) {
  if (def.target === 'all' || def.burnAll || def.doubleBurn) return false;
  return Boolean(def.damage || def.damageFromBlock || def.burn || def.vulnerable);
}

// Play hand[index] at targetUid (or the first living enemy when omitted).
// Returns true when the card was actually played.
export function playCard(run, combat, index, targetUid) {
  if (combat.over) return false;
  const entry = combat.hand[index];
  if (!entry) return false;
  const def = cardDef(entry);
  if (def.cost > combat.energy) {
    combat.log = `Not enough Energy for ${def.name} (needs ${def.cost}).`;
    return false;
  }
  const alive = aliveEnemies(combat);
  const target = alive.find((e) => e.uid === targetUid) || alive[0];

  combat.energy -= def.cost;
  combat.hand.splice(index, 1);

  const hits = def.hits || 1;
  if (def.damageFromBlock) {
    if (target) damageEnemy(combat, target, combat.block + combat.strength);
  } else if (def.damage) {
    const targets = def.target === 'all' ? alive : target ? [target] : [];
    for (const enemy of targets) {
      for (let h = 0; h < hits; h++) {
        let raw = def.damage + combat.strength;
        if (def.bonusPerBurn) raw += def.bonusPerBurn * enemy.burn;
        damageEnemy(combat, enemy, raw);
      }
    }
  }
  if (def.block) {
    combat.block += def.block;
    combat.events.push({ target: 'player', text: `🛡️ +${def.block}`, kind: 'block' });
  }
  if (def.burn && target) target.burn += def.burn;
  if (def.burnAll) for (const enemy of alive) enemy.burn += def.burnAll;
  if (def.doubleBurn) for (const enemy of alive) enemy.burn *= 2;
  if (def.vulnerable && target) target.vulnerable += def.vulnerable;
  if (def.strength) combat.strength += def.strength;
  if (def.energy) combat.energy += def.energy;
  if (def.power) combat.powers.push(def.power);
  if (def.draw) drawCards(run, combat, def.draw);

  if (def.type === 'power') {
    combat.exhaustPile.push(entry); // powers leave the deck for this fight
  } else if (def.exhaust) {
    combat.exhaustPile.push(entry);
  } else {
    combat.discardPile.push(entry);
  }
  combat.log = `Played ${def.name}.`;
  run.stats.cardsPlayed++;
  checkEnd(run, combat);
  return true;
}

function checkEnd(run, combat) {
  if (run.hp <= 0) {
    combat.over = true;
    combat.won = false;
    combat.log = 'You fall among the ashes…';
  } else if (aliveEnemies(combat).length === 0) {
    combat.over = true;
    combat.won = true;
    combat.log = 'Victory! The way onward is clear.';
  }
}

// End the player turn: enemies act on their telegraphed intents, burn
// ticks, then a fresh hand and energy arrive.
export function endTurn(run, combat) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];

  for (const enemy of aliveEnemies(combat)) {
    if (enemy.burn > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.burn);
      combat.events.push({ target: enemy.uid, text: `🔥 -${enemy.burn}`, kind: 'damage' });
      enemy.burn = Math.max(0, enemy.burn - 1);
    }
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    if (enemy.hp <= 0) continue;

    const intent = enemy.intent;
    enemy.block = 0;
    if (intent.kind === 'attack') {
      for (let h = 0; h < (intent.hits || 1); h++) {
        damagePlayer(run, combat, intent.amount + enemy.strength);
        if (run.hp <= 0) break;
      }
    } else if (intent.kind === 'guard') {
      enemy.block += intent.amount;
      combat.events.push({ target: enemy.uid, text: `🛡️ +${intent.amount}`, kind: 'block' });
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.amount;
      combat.events.push({ target: enemy.uid, text: `💪 +${intent.amount}`, kind: 'buff' });
    } else if (intent.kind === 'summon' && aliveEnemies(combat).length < 3) {
      const helper = spawnEnemy(run.rng, 'ash_imp', run.floor);
      combat.enemies.push(helper);
      combat.events.push({ target: helper.uid, text: 'Summoned!', kind: 'buff' });
    }
    if (run.hp <= 0) break;
  }
  checkEnd(run, combat);
  if (combat.over) return;

  combat.turn++;
  combat.energy = combat.maxEnergy;
  combat.block = 0;
  for (const power of combat.powers) {
    if (power === 'coals') for (const e of aliveEnemies(combat)) e.burn += 2;
    if (power === 'resolve') combat.block += 4;
  }
  const extraDraw = combat.powers.filter((p) => p === 'rhythm').length;
  drawCards(run, combat, 5 + extraDraw);
  const field = aliveEnemies(combat).length;
  for (const enemy of aliveEnemies(combat)) {
    enemy.intent = rollIntent(run.rng, enemy, run.floor, field);
  }
  combat.log = `Turn ${combat.turn} — energy refreshed, new hand drawn.`;
}
