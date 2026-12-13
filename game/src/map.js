// Emberbound — the branching room map that ends the run.
// 8 floors of rooms fan out left-to-right and converge on the boss.
// The whole map is always visible; the player picks one reachable node
// at a time, so route planning (elite for loot vs rest to heal) is the game.

export const NODE_INFO = {
  start: { icon: '🚪', label: 'Start' },
  battle: { icon: '⚔️', label: 'Battle' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🏕️', label: 'Rest' },
  shop: { icon: '🛒', label: 'Shop' },
  treasure: { icon: '💎', label: 'Treasure' },
  boss: { icon: '🌋', label: 'BOSS' },
};

const FLOORS = 8; // columns 0..7, then the boss column

export function generateMap(rng) {
  const nodes = [];
  const byId = new Map();
  const add = (floor, lane, kind) => {
    const node = {
      id: `n${nodes.length}`,
      floor,
      lane,
      kind,
      next: [],
      visited: false,
    };
    nodes.push(node);
    byId.set(node.id, node);
    return node;
  };

  const start = add(-1, 1, 'start');
  start.visited = true;
  const columns = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const lanes = floor === 0 ? [0, 1, 2] : [0, 1, 2];
    const column = lanes.map((lane) => add(floor, lane, kindFor(rng, floor, lane)));
    columns.push(column);
  }
  const boss = add(FLOORS, 1, 'boss');

  // Wire edges: start feeds floor 0, each node reaches the same lane and
  // its neighbours on the next floor, the last floor converges on the boss.
  const link = (from, to) => {
    if (!from.next.includes(to.id)) from.next.push(to.id);
  };
  for (const node of columns[0]) link(start, node);
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    for (const node of columns[floor]) {
      for (const target of columns[floor + 1]) {
        if (Math.abs(target.lane - node.lane) <= 1 && rng.chance(0.78)) {
          link(node, target);
        }
      }
      if (node.next.length === 0) link(node, columns[floor + 1][node.lane]);
    }
    // Guarantee every node on the next floor is reachable from somewhere.
    for (const target of columns[floor + 1]) {
      const hasParent = columns[floor].some((n) => n.next.includes(target.id));
      if (!hasParent) link(columns[floor][target.lane], target);
    }
  }
  for (const node of columns[FLOORS - 1]) link(node, boss);

  return { nodes, byId, startId: start.id, bossId: boss.id, floors: FLOORS };
}

function kindFor(rng, floor, lane) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) return lane === 1 ? 'rest' : rng.pick(['battle', 'shop']);
  const roll = rng.next();
  if (floor >= 2 && roll < 0.14) return 'elite';
  if (roll < 0.26) return 'rest';
  if (roll < 0.38) return 'shop';
  if (roll < 0.48) return 'treasure';
  return 'battle';
}

// Pixel position inside the 1180x520 map board.
export function nodePosition(node, floors) {
  const x = 78 + ((node.floor + 1) / (floors + 1)) * 1024;
  const laneY = [108, 260, 412];
  return { x, y: laneY[node.lane] };
}

export function reachableIds(map, currentId) {
  const current = map.byId.get(currentId);
  return current ? current.next.slice() : [];
}
