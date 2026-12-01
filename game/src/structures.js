// Building: campfires, palisade walls and the workbench, with their costs.
// A wall blocks wolves; a campfire lights the night and deters them; the
// workbench lets Ash craft torches that widen the light she carries.
export const RECIPES = [
  { key: '1', kind: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Light + warmth. Wolves keep their distance.' },
  { key: '2', kind: 'wall', name: 'Palisade wall', cost: { wood: 4 }, blurb: 'Blocks wolves. Build a ring around camp.' },
  { key: '3', kind: 'workbench', name: 'Workbench', cost: { wood: 6, stone: 2 }, blurb: 'Unlocks torch crafting (key 4).' },
  { key: '4', kind: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, blurb: 'Carried light. Needs a workbench nearby.' },
];

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([k, v]) => (inventory[k] ?? 0) >= v);
}

export function payCost(inventory, cost) {
  for (const [k, v] of Object.entries(cost)) inventory[k] -= v;
}

export function hasWorkbench(structures) {
  return structures.some((s) => s.kind === 'workbench');
}

export function buildStructure(structures, kind, x, y) {
  const structure = { kind, x, y, radius: kind === 'wall' ? 26 : 30, hp: kind === 'wall' ? 60 : 999 };
  structures.push(structure);
  return structure;
}

// Wolves cannot pass a wall: push them back out of its circle.
export function collideWolvesWithWalls(wolves, structures) {
  const walls = structures.filter((s) => s.kind === 'wall');
  for (const wolf of wolves) {
    for (const wall of walls) {
      const dx = wolf.x - wall.x;
      const dy = wolf.y - wall.y;
      const d = Math.hypot(dx, dy);
      const min = wall.radius + wolf.radius - 4;
      if (d > 0 && d < min) {
        wolf.x = wall.x + (dx / d) * min;
        wolf.y = wall.y + (dy / d) * min;
      }
    }
  }
}

// The player cannot walk through walls or the workbench either.
export function collidePlayerWithStructures(player, structures) {
  for (const s of structures) {
    if (s.kind === 'campfire') continue;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy);
    const min = s.radius + player.radius - 6;
    if (d > 0 && d < min) {
      player.x = s.x + (dx / d) * min;
      player.y = s.y + (dy / d) * min;
    }
  }
}
