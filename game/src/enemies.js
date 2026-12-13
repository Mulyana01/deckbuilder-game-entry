// Emberbound — bestiary and enemy behaviour.
// Every enemy telegraphs an INTENT above its head (attack X / block / buff /
// summon) so the player can plan block and kills around it. Intents are
// rolled from a small pattern table per species, scaled by floor depth.

export const SPECIES = {
  ash_imp: {
    id: 'ash_imp', name: 'Ash Imp', icon: '👺', hp: [24, 30],
    moves: [
      { kind: 'attack', amount: 6, weight: 3 },
      { kind: 'attack', amount: 4, hits: 2, weight: 2 },
      { kind: 'buff', amount: 1, weight: 1 },
    ],
  },
  cinder_wolf: {
    id: 'cinder_wolf', name: 'Cinder Wolf', icon: '🐺', hp: [30, 38],
    moves: [
      { kind: 'attack', amount: 8, weight: 3 },
      { kind: 'attack', amount: 5, hits: 2, weight: 2 },
      { kind: 'guard', amount: 7, weight: 1 },
    ],
  },
  slag_golem: {
    id: 'slag_golem', name: 'Slag Golem', icon: '🗿', hp: [52, 64],
    moves: [
      { kind: 'attack', amount: 11, weight: 3 },
      { kind: 'guard', amount: 12, weight: 2 },
      { kind: 'buff', amount: 2, weight: 1 },
    ],
  },
  hex_moth: {
    id: 'hex_moth', name: 'Hex Moth', icon: '🦋', hp: [26, 34],
    moves: [
      { kind: 'attack', amount: 7, weight: 2 },
      { kind: 'buff', amount: 1, weight: 2 },
      { kind: 'guard', amount: 8, weight: 2 },
    ],
  },
  magma_brute: {
    id: 'magma_brute', name: 'Magma Brute', icon: '👹', hp: [66, 80],
    moves: [
      { kind: 'attack', amount: 14, weight: 3 },
      { kind: 'attack', amount: 7, hits: 2, weight: 2 },
      { kind: 'buff', amount: 2, weight: 1 },
    ],
  },
  ember_witch: {
    id: 'ember_witch', name: 'Ember Witch', icon: '🧙‍♀️', hp: [58, 70],
    moves: [
      { kind: 'attack', amount: 10, weight: 3 },
      { kind: 'summon', weight: 1 },
      { kind: 'buff', amount: 2, weight: 1 },
      { kind: 'guard', amount: 10, weight: 1 },
    ],
  },
  // The boss that ends the run.
  kiln_heart: {
    id: 'kiln_heart', name: 'The Kiln Heart', icon: '🌋', hp: [165, 165], boss: true,
    moves: [
      { kind: 'attack', amount: 16, weight: 3 },
      { kind: 'attack', amount: 8, hits: 3, weight: 2 },
      { kind: 'summon', weight: 1 },
      { kind: 'buff', amount: 3, weight: 1 },
      { kind: 'guard', amount: 18, weight: 1 },
    ],
  },
};

// Encounter tables by room kind. Later floors draw from the harder rows.
const ENCOUNTERS = {
  battle: [
    ['ash_imp'],
    ['ash_imp', 'ash_imp'],
    ['cinder_wolf'],
    ['hex_moth', 'ash_imp'],
    ['cinder_wolf', 'ash_imp'],
    ['slag_golem'],
    ['hex_moth', 'hex_moth'],
    ['cinder_wolf', 'hex_moth'],
    ['magma_brute'],
    ['slag_golem', 'ash_imp'],
  ],
  elite: [
    ['magma_brute', 'ash_imp'],
    ['ember_witch'],
    ['slag_golem', 'hex_moth'],
    ['magma_brute', 'cinder_wolf'],
  ],
  boss: [['kiln_heart']],
};

let enemySerial = 1;

export function spawnEncounter(rng, kind, floor) {
  const table = ENCOUNTERS[kind] || ENCOUNTERS.battle;
  // Bias toward the back of the table as the run climbs.
  const reach = Math.min(table.length, 4 + Math.floor(floor / 2));
  const group = table[rng.int(0, reach - 1)];
  return group.map((id) => spawnEnemy(rng, id, floor));
}

export function spawnEnemy(rng, speciesId, floor) {
  const species = SPECIES[speciesId];
  const scale = species.boss ? 1 : 1 + Math.max(0, floor - 1) * 0.06;
  const hp = Math.round(rng.int(species.hp[0], species.hp[1]) * scale);
  const enemy = {
    uid: enemySerial++,
    species: speciesId,
    name: species.name,
    icon: species.icon,
    boss: Boolean(species.boss),
    hp,
    maxHp: hp,
    block: 0,
    burn: 0,
    vulnerable: 0,
    strength: 0,
    intent: null,
  };
  enemy.intent = rollIntent(rng, enemy, floor);
  return enemy;
}

// Pick the next telegraphed move. Summons stop at 3 enemies on the field.
export function rollIntent(rng, enemy, floor, fieldSize = 1) {
  const species = SPECIES[enemy.species];
  const bonus = Math.floor(Math.max(0, floor - 1) / 3);
  const pool = [];
  for (const move of species.moves) {
    if (move.kind === 'summon' && fieldSize >= 3) continue;
    for (let i = 0; i < move.weight; i++) pool.push(move);
  }
  const chosen = rng.pick(pool.length ? pool : species.moves);
  const intent = { kind: chosen.kind, hits: chosen.hits || 1 };
  if (chosen.kind === 'attack') intent.amount = chosen.amount + bonus;
  if (chosen.kind === 'guard') intent.amount = chosen.amount + bonus;
  if (chosen.kind === 'buff') intent.amount = chosen.amount;
  return intent;
}

// The words shown in the intent bubble above an enemy's head.
export function intentLabel(enemy) {
  const intent = enemy.intent;
  if (!intent) return '…';
  if (intent.kind === 'attack') {
    const perHit = intent.amount + enemy.strength;
    const times = intent.hits > 1 ? ` ×${intent.hits}` : '';
    return `⚔️ Attack ${perHit}${times}`;
  }
  if (intent.kind === 'guard') return `🛡️ Block ${intent.amount}`;
  if (intent.kind === 'buff') return `💪 Buff +${intent.amount} Str`;
  if (intent.kind === 'summon') return '🌀 Summon';
  return intent.kind;
}

export function intentClass(enemy) {
  if (!enemy.intent) return '';
  if (enemy.intent.kind === 'guard') return 'guard';
  if (enemy.intent.kind === 'buff' || enemy.intent.kind === 'summon') return 'buff';
  return '';
}
