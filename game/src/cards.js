// Emberbound — the card pool.
// 20 original cards in three families that talk to each other:
//   ember / burn  — set enemies alight, then cash the burn in
//   guard / block — turtle up, then turn block into damage
//   draw / energy — cycle the deck to find the combo pieces
// A card definition is plain data; combat.js interprets the effect fields.

export const CARDS = {
  // ---- starter deck pieces (also in the reward pool) ----
  ember_strike: {
    id: 'ember_strike', name: 'Ember Strike', type: 'attack', rarity: 'common',
    cost: 1, icon: '🔥', text: 'Deal 7 damage.',
    damage: 7,
  },
  ash_guard: {
    id: 'ash_guard', name: 'Ash Guard', type: 'skill', rarity: 'common',
    cost: 1, icon: '🛡️', text: 'Gain 7 Block.',
    block: 7,
  },
  kindle: {
    id: 'kindle', name: 'Kindle', type: 'skill', rarity: 'common',
    cost: 1, icon: '🕯️', text: 'Apply 3 Burn.',
    burn: 3,
  },
  // ---- attacks ----
  cinder_arc: {
    id: 'cinder_arc', name: 'Cinder Arc', type: 'attack', rarity: 'common',
    cost: 1, icon: '✨', text: 'Deal 5 damage to ALL enemies.',
    damage: 5, target: 'all',
  },
  twin_sparks: {
    id: 'twin_sparks', name: 'Twin Sparks', type: 'attack', rarity: 'common',
    cost: 1, icon: '⚡', text: 'Deal 4 damage twice.',
    damage: 4, hits: 2,
  },
  slag_hammer: {
    id: 'slag_hammer', name: 'Slag Hammer', type: 'attack', rarity: 'uncommon',
    cost: 2, icon: '🔨', text: 'Deal 15 damage. Apply 2 Vulnerable.',
    damage: 15, vulnerable: 2,
  },
  backdraft: {
    id: 'backdraft', name: 'Backdraft', type: 'attack', rarity: 'uncommon',
    cost: 1, icon: '🌋', text: 'Deal 4 damage, plus 2 per Burn on the target.',
    damage: 4, bonusPerBurn: 2,
  },
  shield_bash: {
    id: 'shield_bash', name: 'Shield Bash', type: 'attack', rarity: 'uncommon',
    cost: 1, icon: '🧱', text: 'Deal damage equal to your Block.',
    damageFromBlock: true,
  },
  meteor_fall: {
    id: 'meteor_fall', name: 'Meteor Fall', type: 'attack', rarity: 'rare',
    cost: 3, icon: '☄️', text: 'Deal 24 damage to ALL enemies. Exhaust.',
    damage: 24, target: 'all', exhaust: true,
  },
  pyre_blade: {
    id: 'pyre_blade', name: 'Pyre Blade', type: 'attack', rarity: 'rare',
    cost: 2, icon: '🗡️', text: 'Deal 11 damage. Gain 1 Strength.',
    damage: 11, strength: 1,
  },
  // ---- skills ----
  stone_skin: {
    id: 'stone_skin', name: 'Stone Skin', type: 'skill', rarity: 'common',
    cost: 2, icon: '🪨', text: 'Gain 14 Block.',
    block: 14,
  },
  smoke_step: {
    id: 'smoke_step', name: 'Smoke Step', type: 'skill', rarity: 'common',
    cost: 0, icon: '💨', text: 'Gain 4 Block. Draw 1 card.',
    block: 4, draw: 1,
  },
  fan_the_flames: {
    id: 'fan_the_flames', name: 'Fan the Flames', type: 'skill', rarity: 'uncommon',
    cost: 1, icon: '🪭', text: 'Double the Burn on ALL enemies.',
    doubleBurn: true,
  },
  crack_the_shell: {
    id: 'crack_the_shell', name: 'Crack the Shell', type: 'skill', rarity: 'common',
    cost: 1, icon: '💥', text: 'Apply 3 Vulnerable. Draw 1 card.',
    vulnerable: 3, draw: 1,
  },
  deep_breath: {
    id: 'deep_breath', name: 'Deep Breath', type: 'skill', rarity: 'uncommon',
    cost: 1, icon: '🌬️', text: 'Draw 3 cards. Exhaust.',
    draw: 3, exhaust: true,
  },
  second_wind: {
    id: 'second_wind', name: 'Second Wind', type: 'skill', rarity: 'uncommon',
    cost: 1, icon: '🍃', text: 'Gain 2 Energy. Exhaust.',
    energy: 2, exhaust: true,
  },
  ember_ward: {
    id: 'ember_ward', name: 'Ember Ward', type: 'skill', rarity: 'uncommon',
    cost: 1, icon: '🔶', text: 'Gain 6 Block. Apply 2 Burn to ALL enemies.',
    block: 6, burnAll: 2,
  },
  // ---- powers (stay in play for the rest of the fight) ----
  heart_of_coals: {
    id: 'heart_of_coals', name: 'Heart of Coals', type: 'power', rarity: 'rare',
    cost: 2, icon: '❤️‍🔥', text: 'At the start of your turn, apply 2 Burn to ALL enemies.',
    power: 'coals',
  },
  iron_resolve: {
    id: 'iron_resolve', name: 'Iron Resolve', type: 'power', rarity: 'uncommon',
    cost: 1, icon: '⚙️', text: 'At the start of your turn, gain 4 Block.',
    power: 'resolve',
  },
  battle_rhythm: {
    id: 'battle_rhythm', name: 'Battle Rhythm', type: 'power', rarity: 'rare',
    cost: 2, icon: '🥁', text: 'At the start of your turn, draw 1 extra card.',
    power: 'rhythm',
  },
  furnace_might: {
    id: 'furnace_might', name: 'Furnace Might', type: 'power', rarity: 'rare',
    cost: 2, icon: '🏭', text: 'Gain 2 Strength.',
    strength: 2,
  },
};

// The deck every run starts with: 10 cards, a taste of all three families.
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'kindle', 'smoke_step',
];

export const REWARD_POOL = Object.keys(CARDS);

// A deck entry is a card id plus an upgrade flag. Upgrading (at a rest site)
// makes numbers bigger and cost sometimes smaller; the name gains a '+'.
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.upgraded) return { ...base, upgraded: false };
  const up = { ...base, upgraded: true, name: base.name + '+' };
  if (up.damage) up.damage += up.damage >= 14 ? 6 : 3;
  if (up.block) up.block += 4;
  if (up.burn) up.burn += 2;
  if (up.burnAll) up.burnAll += 1;
  if (up.vulnerable) up.vulnerable += 1;
  if (up.draw) up.draw += 1;
  if (up.strength) up.strength += 1;
  if (up.cost >= 2 && !up.damage) up.cost -= 1;
  up.text = describeCard(up);
  return up;
}

// Rebuild the rules text from the numbers, so upgraded cards stay honest.
export function describeCard(def) {
  const parts = [];
  if (def.damageFromBlock) parts.push('Deal damage equal to your Block.');
  else if (def.damage) {
    let line = `Deal ${def.damage} damage`;
    if (def.hits) line += ` ${def.hits} times`;
    if (def.target === 'all') line += ' to ALL enemies';
    if (def.bonusPerBurn) line += `, plus ${def.bonusPerBurn} per Burn on the target`;
    parts.push(line + '.');
  }
  if (def.block) parts.push(`Gain ${def.block} Block.`);
  if (def.burn) parts.push(`Apply ${def.burn} Burn.`);
  if (def.burnAll) parts.push(`Apply ${def.burnAll} Burn to ALL enemies.`);
  if (def.doubleBurn) parts.push('Double the Burn on ALL enemies.');
  if (def.vulnerable) parts.push(`Apply ${def.vulnerable} Vulnerable.`);
  if (def.strength) parts.push(`Gain ${def.strength} Strength.`);
  if (def.draw) parts.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.energy) parts.push(`Gain ${def.energy} Energy.`);
  if (def.power === 'coals') parts.push('At the start of your turn, apply 2 Burn to ALL enemies.');
  if (def.power === 'resolve') parts.push('At the start of your turn, gain 4 Block.');
  if (def.power === 'rhythm') parts.push('At the start of your turn, draw 1 extra card.');
  if (def.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function newEntry(id) {
  return { id, upgraded: false };
}

export function starterDeck() {
  return STARTER_DECK.map(newEntry);
}

// Rarity-weighted reward draft: 1 of 3, rares stay special.
export function draftRewards(rng, count = 3) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const rarity = CARDS[id].rarity;
    const copies = rarity === 'common' ? 6 : rarity === 'uncommon' ? 3 : 1;
    for (let i = 0; i < copies; i++) weighted.push(id);
  }
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const id = rng.pick(weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map(newEntry);
}
