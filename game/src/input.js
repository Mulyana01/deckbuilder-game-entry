// Emberbound — mouse and keyboard input.
// One delegated click handler reads data-* attributes the renderer set,
// so re-rendering a screen never loses its wiring. Keys: 1-5 play the
// matching hand card, E ends the turn, M mutes, Enter starts a run.

export function bindInput(handlers) {
  document.getElementById('screen').addEventListener('click', (event) => {
    const el = event.target;
    const closest = (selector) => el.closest(selector);

    const hand = closest('[data-hand]');
    if (hand) return handlers.playHand(Number(hand.dataset.hand));
    const enemy = closest('[data-enemy]');
    if (enemy) return handlers.pickEnemy(Number(enemy.dataset.enemy));
    const node = closest('[data-node]');
    if (node) return handlers.travel(node.dataset.node);
    const reward = closest('[data-reward]');
    if (reward) return handlers.takeReward(Number(reward.dataset.reward));
    const shop = closest('[data-shop]');
    if (shop) return handlers.buyCard(Number(shop.dataset.shop));
    const upgrade = closest('[data-upgrade]');
    if (upgrade) return handlers.upgradeCard(Number(upgrade.dataset.upgrade));
    const remove = closest('[data-remove]');
    if (remove) return handlers.removeCard(Number(remove.dataset.remove));

    const byId = {
      'start-btn': handlers.startRun,
      'again-btn': handlers.startRun,
      'end-turn': handlers.endTurn,
      'skip-reward': handlers.skipReward,
      'rest-heal': handlers.restHeal,
      'rest-upgrade': handlers.restUpgrade,
      'shop-remove': handlers.shopRemove,
      'shop-leave': handlers.leaveRoom,
      'treasure-take': handlers.treasureTake,
      'treasure-leave': handlers.treasureLeave,
    };
    const action = byId[el.id] || byId[closest('[id]')?.id];
    if (action) action();
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '5') handlers.playHand(Number(key) - 1);
    else if (key === 'e') handlers.endTurn();
    else if (key === 'm') handlers.toggleMute();
    else if (key === 'enter') handlers.confirm();
  });
}
