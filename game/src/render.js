// Emberbound — DOM rendering for every screen.
// Big readable cards, intent bubbles and pile counters are deliberate:
// the game must explain itself in a single 1280x800 screenshot.

import { cardDef } from './cards.js';
import { intentClass, intentLabel } from './enemies.js';
import { NODE_INFO, nodePosition, reachableIds } from './map.js';

const screenEl = () => document.getElementById('screen');
const hudEl = () => document.getElementById('hud');

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderHud(run) {
  const floorText = run.floor <= 0 ? 'Trailhead' : `Floor ${run.floor} / 9`;
  hudEl().innerHTML = `
    <div class="brand">🔥 EMBERBOUND</div>
    <div class="hud-chip">❤️ HP <b>${run.hp} / ${run.maxHp}</b></div>
    <div class="hud-chip">🪙 Gold <b>${run.gold}</b></div>
    <div class="hud-chip">🗺️ <b>${floorText}</b></div>
    <div class="hud-chip">🃏 Deck <b>${run.deck.length} cards</b></div>
    <div class="spacer"></div>
    <div class="hint">Keys 1–5 play cards · E end turn · M mute</div>`;
}

export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.style.opacity = '0'; }, 2200);
}

export function cardHtml(entry, opts = {}) {
  const def = cardDef(entry);
  const classes = ['card', def.type, def.rarity];
  if (opts.mini) classes.push('mini');
  if (opts.unplayable) classes.push('unplayable');
  if (opts.selected) classes.push('selected');
  if (opts.extraClass) classes.push(opts.extraClass);
  const keyHint = opts.keyHint ? `<div class="key-hint">key ${opts.keyHint}</div>` : '';
  return `
    <div class="${classes.join(' ')}" ${opts.attrs || ''} title="${esc(def.name)}">
      <div class="cost">${def.cost}</div>
      <div class="cname">${esc(def.name)}</div>
      <div class="art">${def.icon}</div>
      <div class="ctype">${def.type}</div>
      <div class="ctext">${esc(def.text)}</div>
      <div class="rarity">★ ${def.rarity.toUpperCase()}</div>
      ${keyHint}
    </div>`;
}

export function renderTitle(run, demoCards) {
  screenEl().innerHTML = `
    <div class="screen center-screen">
      <div class="game-title">EMBERBOUND</div>
      <p class="game-sub">A roguelike deckbuilder. Climb the branching ash-road,
      draft a deck of ember, guard and draw cards, read every enemy's intent —
      and put out <b>The Kiln Heart</b> at the end of the map.</p>
      <div class="title-cards">${demoCards.map((e) => cardHtml(e, { mini: true })).join('')}</div>
      <div class="howto">
        <div class="panel"><h3>🗺️ Pick your path</h3>Battle, elite, rest, shop and treasure
        rooms branch toward the boss. Choose node by node.</div>
        <div class="panel"><h3>🃏 Build the deck</h3>Win fights, draft 1 of 3 cards,
        upgrade at campfires, buy and remove cards in shops.</div>
        <div class="panel"><h3>⚔️ Read the intent</h3>Enemies telegraph attacks, blocks
        and buffs. Spend 3 Energy wisely, block the big hits.</div>
      </div>
      <button class="btn" id="start-btn">▶ Start the Run</button>
    </div>`;
}

export function renderMap(run) {
  const reachable = new Set(reachableIds(run.map, run.currentNodeId));
  const lines = [];
  for (const node of run.map.nodes) {
    const from = nodePosition(node, run.map.floors);
    for (const nextId of node.next) {
      const toNode = run.map.byId.get(nextId);
      const to = nodePosition(toNode, run.map.floors);
      const hot = node.id === run.currentNodeId;
      lines.push(`<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"
        stroke="${hot ? '#ffb35c' : 'rgba(255,210,170,.32)'}" stroke-width="${hot ? 5 : 3}"
        stroke-dasharray="${hot ? '0' : '7 7'}" stroke-linecap="round"/>`);
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const pos = nodePosition(node, run.map.floors);
    const info = NODE_INFO[node.kind];
    const classes = ['node'];
    if (node.kind === 'boss') classes.push('boss');
    if (node.visited && node.id !== run.currentNodeId) classes.push('done');
    if (node.id === run.currentNodeId) classes.push('current');
    if (reachable.has(node.id)) classes.push('reachable');
    return `<div class="${classes.join(' ')}" data-node="${node.id}"
      style="left:${pos.x}px; top:${pos.y}px" title="${info.label}">
      <div>${node.id === run.currentNodeId ? '🧙' : info.icon}</div><small>${info.label}</small></div>`;
  }).join('');
  const legend = ['battle', 'elite', 'rest', 'shop', 'treasure', 'boss']
    .map((kind) => `<span>${NODE_INFO[kind].icon} ${NODE_INFO[kind].label}</span>`).join('');
  screenEl().innerHTML = `
    <div class="screen">
      <div id="map-title">
        <h2>🗺️ The Ash-Road</h2>
        <p>Every road ends at <b>The Kiln Heart 🌋</b>. Click a glowing room to travel there.</p>
      </div>
      <div id="map-wrap">
        <svg id="map-svg" viewBox="0 0 1180 520">${lines.join('')}</svg>
        ${nodes}
      </div>
      <div id="map-legend">${legend}</div>
    </div>`;
}

function statusChips(fighter, isPlayer) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="status block">🛡️ Block ${fighter.block}</span>`);
  if (fighter.burn > 0) chips.push(`<span class="status burn">🔥 Burn ${fighter.burn}</span>`);
  if (fighter.vulnerable > 0) chips.push(`<span class="status vuln">💔 Vulnerable ${fighter.vulnerable}</span>`);
  if (fighter.strength > 0) chips.push(`<span class="status str">💪 Strength +${fighter.strength}</span>`);
  if (isPlayer && fighter.powers && fighter.powers.length) {
    const names = { coals: '❤️‍🔥 Coals', resolve: '⚙️ Resolve', rhythm: '🥁 Rhythm' };
    for (const power of fighter.powers) chips.push(`<span class="status str">${names[power]}</span>`);
  }
  return chips.join('') || '<span class="status" style="opacity:.55">no status</span>';
}

export function renderCombat(run, combat, roomLabel) {
  const alive = combat.enemies.filter((e) => e.hp > 0);
  let enemyCursor = 44;
  const enemyHtml = combat.enemies.map((enemy, i) => {
    const width = enemy.boss ? 320 : 250;
    const right = enemyCursor + (combat.enemies.length === 1 ? 180 : 0);
    enemyCursor += width + 22;
    const dead = enemy.hp <= 0;
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    return `
      <div class="fighter enemy ${dead ? 'dead' : 'targetable'} ${enemy.boss ? 'boss-fighter' : ''}"
           data-enemy="${enemy.uid}" style="right:${right}px; width:${enemy.boss ? 320 : 250}px">
        <div class="intent ${intentClass(enemy)}">${dead ? '💀 Defeated' : intentLabel(enemy)}</div>
        <div class="sprite">${enemy.icon}</div>
        <div class="fname">${esc(enemy.name)}</div>
        <div class="hpbar"><div class="fill" style="width:${hpPct}%"></div>
          <span>❤️ ${enemy.hp} / ${enemy.maxHp}</span></div>
        <div class="status-row">${statusChips(enemy, false)}</div>
      </div>`;
  }).join('');

  const playerPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const handHtml = combat.hand.map((entry, i) => {
    const def = cardDef(entry);
    return cardHtml(entry, {
      unplayable: def.cost > combat.energy,
      keyHint: i < 5 ? String(i + 1) : '',
      attrs: `data-hand="${i}"`,
    });
  }).join('');

  screenEl().innerHTML = `
    <div class="screen">
      <div id="arena">
        <div id="floor-banner">${esc(roomLabel)} · Turn ${combat.turn} · ${alive.length} ${alive.length === 1 ? 'enemy' : 'enemies'} standing</div>
        <div id="combat-log">${esc(combat.log)}</div>
        <div class="fighter" id="player-fighter" style="left:56px">
          <div class="intent guard">🧙 You · 🛡️ Block ${combat.block}</div>
          <div class="sprite">🧙</div>
          <div class="fname">Ember Adept</div>
          <div class="hpbar player"><div class="fill" style="width:${playerPct}%"></div>
            <span>❤️ ${run.hp} / ${run.maxHp}</span></div>
          <div class="status-row">${statusChips(combat, true)}</div>
        </div>
        ${enemyHtml}
      </div>
      <div id="combat-bottom">
        <div class="pile">
          <div class="stack">🃏<div class="count">${combat.drawPile.length}</div></div>
          <div class="plabel">Draw Pile</div>
        </div>
        <div id="energy-box">
          <div id="energy-orb"><div class="e-num">${combat.energy}/${combat.maxEnergy}</div>
            <div class="e-lab">⚡ ENERGY</div></div>
          <button class="btn" id="end-turn">End Turn ⏭</button>
        </div>
        <div id="hand">${handHtml || '<div style="font-size:19px;color:#e8cdb4;padding-bottom:90px">Hand empty — End Turn (E)</div>'}</div>
        <div class="pile discard">
          <div class="stack">♻️<div class="count">${combat.discardPile.length}</div></div>
          <div class="plabel">Discard</div>
        </div>
        <div class="pile exhaust">
          <div class="stack">🌫️<div class="count">${combat.exhaustPile.length}</div></div>
          <div class="plabel">Exhaust</div>
        </div>
      </div>
    </div>`;
  flushFloaters(combat);
}

function flushFloaters(combat) {
  for (const event of combat.events) {
    const host = event.target === 'player'
      ? document.getElementById('player-fighter')
      : document.querySelector(`[data-enemy="${event.target}"]`);
    if (!host) continue;
    const el = document.createElement('div');
    el.className = 'float-num';
    el.textContent = event.text;
    el.style.left = `${70 + Math.random() * 90}px`;
    el.style.top = '70px';
    if (event.kind === 'hurt') el.style.color = '#ff8a7a';
    if (event.kind === 'block') el.style.color = '#9fdcff';
    if (event.kind === 'buff') el.style.color = '#d9b3ff';
    host.appendChild(el);
    if (event.kind === 'damage' || event.kind === 'hurt') {
      host.classList.add('shake');
    }
  }
  combat.events = [];
}

export function deckStripHtml(run) {
  const names = run.deck.map((entry) => cardDef(entry).name).join(' · ');
  return `<div class="deck-strip panel">
    <span>🃏 Your deck (${run.deck.length}):</span>
    <span class="deck-names">${esc(names)}</span></div>`;
}

export function renderReward(run, choices, goldWon) {
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>🏆 Victory! +${goldWon} Gold</h2>
      <p class="sub">Choose <b>1 of 3</b> cards to add to your deck — this is how the deck gets stronger.</p>
      <div class="choice-row">
        ${choices.map((entry, i) => cardHtml(entry, { attrs: `data-reward="${i}"` })).join('')}
      </div>
      ${deckStripHtml(run)}
      <button class="btn ghost" id="skip-reward">Skip — take no card</button>
    </div>`;
}

export function renderRest(run) {
  const heal = Math.round(run.maxHp * 0.3);
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>🏕️ Campfire Rest</h2>
      <p class="sub">The ash-road pauses. HP ${run.hp} / ${run.maxHp} · Deck ${run.deck.length} cards. Choose one:</p>
      <div class="big-choice-row">
        <div class="big-choice panel" id="rest-heal">
          <div class="icon">🛌</div><h3>Rest &amp; Heal</h3>
          <p>Recover <b>${heal} HP</b> (30% of max). Safe, simple, sometimes exactly right.</p>
        </div>
        <div class="big-choice panel" id="rest-upgrade">
          <div class="icon">🔨</div><h3>Upgrade a Card</h3>
          <p>Forge one card in your deck into its stronger <b>+</b> version for the rest of the run.</p>
        </div>
      </div>
      ${deckStripHtml(run)}
    </div>`;
}

export function renderUpgradePicker(run) {
  const cards = run.deck.map((entry, i) => cardHtml(entry, {
    mini: true,
    unplayable: entry.upgraded,
    attrs: `data-upgrade="${i}"`,
  })).join('');
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>🔨 Choose a card to upgrade</h2>
      <p class="sub">Upgraded cards hit harder, block more, or cost less — forever.</p>
      <div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center;max-width:1160px">${cards}</div>
    </div>`;
}

export function renderShop(run, stock, removeCost) {
  const items = stock.map((item, i) => `
    <div class="shop-item">
      ${cardHtml(item.entry, { attrs: `data-shop="${i}"`, extraClass: item.sold ? 'sold' : '' })}
      <div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price} gold`}</div>
    </div>`).join('');
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>🛒 Ember Merchant</h2>
      <p class="sub">You carry <b>🪙 ${run.gold} gold</b>. Click a card to buy it, or thin the deck:</p>
      <div class="shop-grid">${items}</div>
      <div style="display:flex;gap:16px">
        <button class="btn ghost" id="shop-remove" ${run.gold < removeCost ? 'disabled' : ''}>
          🗑️ Remove a card from deck — ${removeCost} gold</button>
        <button class="btn" id="shop-leave">Leave shop ▶</button>
      </div>
      ${deckStripHtml(run)}
    </div>`;
}

export function renderRemovePicker(run) {
  const cards = run.deck.map((entry, i) => cardHtml(entry, {
    mini: true,
    attrs: `data-remove="${i}"`,
  })).join('');
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>🗑️ Remove which card?</h2>
      <p class="sub">A leaner deck draws its best cards more often.</p>
      <div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center;max-width:1160px">${cards}</div>
    </div>`;
}

export function renderTreasure(run, goldFound, cardFound) {
  screenEl().innerHTML = `
    <div class="screen choice-screen">
      <h2>💎 Treasure Cache</h2>
      <p class="sub">Among the cooling slag you find <b>🪙 ${goldFound} gold</b> and a card worth keeping:</p>
      <div class="choice-row">${cardHtml(cardFound, { attrs: 'data-treasure="take"' })}</div>
      ${deckStripHtml(run)}
      <div style="display:flex;gap:16px">
        <button class="btn" id="treasure-take">Take gold + card</button>
        <button class="btn ghost" id="treasure-leave">Take gold only</button>
      </div>
    </div>`;
}

export function renderEnd(run, won) {
  const minutes = Math.max(1, Math.round((Date.now() - run.stats.startedAt) / 60000));
  screenEl().innerHTML = `
    <div class="screen center-screen">
      <div style="font-size:110px;line-height:1">${won ? '🏆' : '💀'}</div>
      <div class="end-title ${won ? '' : 'lost'}">${won ? 'THE KILN IS COLD' : 'ASHES TO ASHES'}</div>
      <p class="game-sub">${won
        ? 'The Kiln Heart cracks, cools, and goes dark. Your deck carried you the whole ash-road.'
        : `The run ends on floor ${run.floor}. The deck remembers — draft sharper, block the telegraphed hits, and climb again.`}</p>
      <div class="stats">
        <div class="stat panel"><div class="num">${run.floor} / 9</div><div class="lab">Floor reached</div></div>
        <div class="stat panel"><div class="num">${run.stats.kills}</div><div class="lab">Enemies felled</div></div>
        <div class="stat panel"><div class="num">${run.deck.length}</div><div class="lab">Cards in deck</div></div>
        <div class="stat panel"><div class="num">${run.gold}</div><div class="lab">Gold held</div></div>
        <div class="stat panel"><div class="num">${minutes}m</div><div class="lab">Run time</div></div>
      </div>
      ${deckStripHtml(run)}
      <button class="btn" id="again-btn">↻ New Run</button>
    </div>`;
}
