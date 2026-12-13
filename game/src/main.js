// Emberbound — a roguelike deckbuilder in the browser.
// Climb a branching map of battle / elite / rest / shop / treasure rooms,
// draft cards after every win, read enemy intents, block the big hits,
// and defeat The Kiln Heart at the end of the ash-road.
// No network, no external assets: DOM cards, emoji sprites, WebAudio bleeps.

import { sfx, toggleMute } from './audio.js';
import { cardDef, draftRewards, newEntry, starterDeck } from './cards.js';
import { endTurn as combatEndTurn, needsTarget, playCard, startCombat } from './combat.js';
import { spawnEncounter } from './enemies.js';
import { bindInput } from './input.js';
import { generateMap, NODE_INFO, reachableIds } from './map.js';
import { makeRng, seedFromUrl } from './random.js';
import {
  renderCombat, renderEnd, renderHud, renderMap, renderRemovePicker,
  renderRest, renderReward, renderShop, renderTitle, renderTreasure,
  renderUpgradePicker, toast,
} from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const REMOVE_COST = 75;

function newRun(seed) {
  const rng = makeRng(seed);
  const map = generateMap(rng);
  return {
    seed,
    rng,
    map,
    currentNodeId: map.startId,
    floor: 0,
    hp: 72,
    maxHp: 72,
    gold: 60,
    deck: starterDeck(),
    stats: { kills: 0, cardsPlayed: 0, startedAt: Date.now() },
  };
}

const game = {
  run: newRun(seedFromUrl()),
  screen: 'title',
  combat: null,
  roomKind: null,
  roomLabel: '',
  pendingReward: null,
  shopStock: [],
  treasure: null,
  selectedHand: null,
};

function draw() {
  renderHud(game.run);
  const run = game.run;
  if (game.screen === 'title') {
    renderTitle(run, [newEntry('meteor_fall'), newEntry('heart_of_coals'), newEntry('slag_hammer')]);
  } else if (game.screen === 'map') {
    renderMap(run);
  } else if (game.screen === 'combat') {
    renderCombat(run, game.combat, game.roomLabel);
  } else if (game.screen === 'reward') {
    renderReward(run, game.pendingReward.choices, game.pendingReward.gold);
  } else if (game.screen === 'rest') {
    renderRest(run);
  } else if (game.screen === 'upgrade') {
    renderUpgradePicker(run);
  } else if (game.screen === 'shop') {
    renderShop(run, game.shopStock, REMOVE_COST);
  } else if (game.screen === 'remove') {
    renderRemovePicker(run);
  } else if (game.screen === 'treasure') {
    renderTreasure(run, game.treasure.gold, game.treasure.card);
  } else if (game.screen === 'victory') {
    renderEnd(run, true);
  } else if (game.screen === 'defeat') {
    renderEnd(run, false);
  }
}

function goMap() {
  game.screen = 'map';
  game.combat = null;
  draw();
}

function enterRoom(node) {
  const run = game.run;
  run.currentNodeId = node.id;
  node.visited = true;
  run.floor = node.floor + 1;
  game.roomKind = node.kind;
  const info = NODE_INFO[node.kind];
  game.roomLabel = `${info.icon} ${info.label} · Floor ${run.floor}`;

  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    const enemies = spawnEncounter(run.rng, node.kind, run.floor);
    game.combat = startCombat(run, enemies);
    game.screen = 'combat';
    sfx.attack();
  } else if (node.kind === 'rest') {
    game.screen = 'rest';
    sfx.heal();
  } else if (node.kind === 'shop') {
    game.shopStock = draftRewards(run.rng, 3).map((entry) => ({
      entry,
      price: { common: 45, uncommon: 75, rare: 130 }[cardDef(entry).rarity] + run.rng.int(0, 15),
      sold: false,
    }));
    game.screen = 'shop';
    sfx.gold();
  } else if (node.kind === 'treasure') {
    game.treasure = {
      gold: run.rng.int(40, 85),
      card: draftRewards(run.rng, 1)[0],
    };
    game.screen = 'treasure';
    sfx.gold();
  }
  draw();
}

function finishCombat() {
  const run = game.run;
  const combat = game.combat;
  run.stats.kills += combat.enemies.filter((e) => e.hp <= 0).length;
  if (!combat.won) {
    game.screen = 'defeat';
    sfx.defeat();
    draw();
    return;
  }
  if (game.roomKind === 'boss') {
    run.gold += 150;
    game.screen = 'victory';
    sfx.victory();
    draw();
    return;
  }
  const gold = game.roomKind === 'elite' ? run.rng.int(55, 85) : run.rng.int(18, 38);
  run.gold += gold;
  game.pendingReward = { choices: draftRewards(run.rng, 3), gold };
  game.screen = 'reward';
  sfx.victory();
  draw();
}

const handlers = {
  startRun() {
    game.run = newRun(seedFromUrl());
    game.combat = null;
    game.screen = 'map';
    sfx.click();
    toast('Choose a glowing room to begin the climb.');
    draw();
  },
  confirm() {
    if (game.screen === 'title' || game.screen === 'victory' || game.screen === 'defeat') {
      handlers.startRun();
    }
  },
  toggleMute() {
    toast(toggleMute() ? '🔇 Sound off' : '🔊 Sound on');
  },
  travel(nodeId) {
    if (game.screen !== 'map') return;
    if (!reachableIds(game.run.map, game.run.currentNodeId).includes(nodeId)) return;
    sfx.click();
    enterRoom(game.run.map.byId.get(nodeId));
  },
  playHand(index) {
    if (game.screen !== 'combat' || !game.combat || game.combat.over) return;
    const entry = game.combat.hand[index];
    if (!entry) return;
    const def = cardDef(entry);
    if (def.cost > game.combat.energy) {
      toast(`⚡ Not enough Energy for ${def.name} (needs ${def.cost})`);
      return;
    }
    // Targeted cards aim at the first living enemy unless the player
    // first clicked a specific enemy to mark it (see pickEnemy).
    const targetUid = game.selectedTarget;
    if (playCard(game.run, game.combat, index, targetUid)) {
      if (def.type === 'attack') sfx.attack();
      else if (def.block) sfx.block();
      else sfx.play();
      draw();
      if (game.combat.over) setTimeout(finishCombat, 900);
    }
  },
  pickEnemy(uid) {
    if (game.screen !== 'combat') return;
    game.selectedTarget = uid;
    const enemy = game.combat.enemies.find((e) => e.uid === uid);
    if (enemy && enemy.hp > 0) {
      toast(`🎯 Targeting ${enemy.name} — now play an attack card.`);
      document.querySelectorAll('.enemy').forEach((el) => {
        el.classList.toggle('selected', Number(el.dataset.enemy) === uid);
      });
    }
  },
  endTurn() {
    if (game.screen !== 'combat' || !game.combat || game.combat.over) return;
    const hpBefore = game.run.hp;
    combatEndTurn(game.run, game.combat);
    if (game.run.hp < hpBefore) sfx.hurt();
    else sfx.draw();
    draw();
    if (game.combat.over) setTimeout(finishCombat, 900);
  },
  takeReward(index) {
    if (game.screen !== 'reward') return;
    const entry = game.pendingReward.choices[index];
    if (!entry) return;
    game.run.deck.push(entry);
    toast(`🃏 ${cardDef(entry).name} added to your deck (${game.run.deck.length} cards).`);
    sfx.gold();
    goMap();
  },
  skipReward() {
    if (game.screen !== 'reward') return;
    toast('Skipped the draft — a lean deck draws better.');
    goMap();
  },
  restHeal() {
    if (game.screen !== 'rest') return;
    const heal = Math.round(game.run.maxHp * 0.3);
    game.run.hp = Math.min(game.run.maxHp, game.run.hp + heal);
    toast(`🛌 Rested: +${heal} HP.`);
    sfx.heal();
    goMap();
  },
  restUpgrade() {
    if (game.screen !== 'rest') return;
    game.screen = 'upgrade';
    draw();
  },
  upgradeCard(index) {
    if (game.screen !== 'upgrade') return;
    const entry = game.run.deck[index];
    if (!entry || entry.upgraded) {
      toast('That card is already upgraded.');
      return;
    }
    entry.upgraded = true;
    toast(`🔨 ${cardDef(entry).name} forged!`);
    sfx.gold();
    goMap();
  },
  buyCard(index) {
    if (game.screen !== 'shop') return;
    const item = game.shopStock[index];
    if (!item || item.sold) return;
    if (game.run.gold < item.price) {
      toast(`🪙 Need ${item.price} gold — you have ${game.run.gold}.`);
      return;
    }
    game.run.gold -= item.price;
    item.sold = true;
    game.run.deck.push(item.entry);
    toast(`🛒 Bought ${cardDef(item.entry).name}.`);
    sfx.gold();
    draw();
  },
  shopRemove() {
    if (game.screen !== 'shop') return;
    if (game.run.gold < REMOVE_COST) {
      toast(`🪙 Card removal costs ${REMOVE_COST} gold.`);
      return;
    }
    game.screen = 'remove';
    draw();
  },
  removeCard(index) {
    if (game.screen !== 'remove') return;
    const [gone] = game.run.deck.splice(index, 1);
    game.run.gold -= REMOVE_COST;
    toast(`🗑️ Removed ${cardDef(gone).name} from the deck.`);
    game.screen = 'shop';
    draw();
  },
  leaveRoom() {
    if (game.screen === 'shop') goMap();
  },
  treasureTake() {
    if (game.screen !== 'treasure') return;
    game.run.gold += game.treasure.gold;
    game.run.deck.push(game.treasure.card);
    toast(`💎 +${game.treasure.gold} gold and ${cardDef(game.treasure.card).name}.`);
    sfx.gold();
    goMap();
  },
  treasureLeave() {
    if (game.screen !== 'treasure') return;
    game.run.gold += game.treasure.gold;
    toast(`💎 +${game.treasure.gold} gold.`);
    sfx.gold();
    goMap();
  },
};

// Drifting embers behind every screen — pure CSS animation, seeded spots.
function spawnEmbers() {
  const stage = document.getElementById('stage');
  const rng = makeRng(20261213);
  for (let i = 0; i < 26; i++) {
    const ember = document.createElement('div');
    ember.className = 'ember';
    const size = 4 + rng.next() * 9;
    ember.style.width = `${size}px`;
    ember.style.height = `${size}px`;
    ember.style.left = `${rng.next() * 1260}px`;
    ember.style.bottom = `${rng.next() * 160 - 30}px`;
    ember.style.animationDuration = `${7 + rng.next() * 9}s`;
    ember.style.animationDelay = `${-rng.next() * 12}s`;
    stage.appendChild(ember);
  }
}

spawnEmbers();
bindInput(handlers);

const shot = shotFromUrl();
if (shot) applyShot(game, shot);
draw();
