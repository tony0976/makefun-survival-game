// The vale itself: terrain, gatherable nodes, and the day/night clock.
// Nothing here knows about drawing; render.js reads this state.
import { clamp, makeSeededRandom, pickRandom } from './util.js';

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;
export const DAY_LENGTH = 150; // seconds per full day/night cycle

// timeOfDay runs 0..1: 0.00 dawn, 0.25 noon, 0.50 dusk, 0.75 midnight.
export function isNight(timeOfDay) {
  return timeOfDay >= 0.52 || timeOfDay < 0.04;
}

export function daylightLevel(timeOfDay) {
  if (timeOfDay < 0.04) return 0.25 + (timeOfDay / 0.04) * 0.55;
  if (timeOfDay < 0.46) return 0.8 + Math.sin(((timeOfDay - 0.04) / 0.42) * Math.PI) * 0.2;
  if (timeOfDay < 0.52) return 0.8 - ((timeOfDay - 0.46) / 0.06) * 0.55;
  if (timeOfDay < 0.96) return 0.25;
  return 0.25 + ((timeOfDay - 0.96) / 0.04) * 0.55;
}

export function phaseName(timeOfDay) {
  if (timeOfDay < 0.04) return 'Dawn';
  if (timeOfDay < 0.46) return 'Day';
  if (timeOfDay < 0.52) return 'Dusk';
  if (timeOfDay < 0.96) return 'Night';
  return 'Dawn';
}

export function createWorld(seed) {
  const rng = makeSeededRandom(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    grassTufts: [],
    flowers: [],
    pond: { x: 1850, y: 1350, radius: 190 },
  };
  const farFromSpawn = (x, y) => Math.hypot(x - 1200, y - 900) > 160;
  const farFromPond = (x, y) => Math.hypot(x - world.pond.x, y - world.pond.y) > world.pond.radius + 60;
  const scatter = (count, minGap) => {
    const placed = [];
    let tries = 0;
    while (placed.length < count && tries < count * 30) {
      tries++;
      const x = 80 + rng() * (WORLD_WIDTH - 160);
      const y = 80 + rng() * (WORLD_HEIGHT - 160);
      if (!farFromSpawn(x, y) || !farFromPond(x, y)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
      placed.push({ x, y });
    }
    return placed;
  };
  world.trees = scatter(46, 90).map((p) => ({
    ...p, kind: 'pine', hp: 3, maxHp: 3, sway: rng() * Math.PI * 2, size: 0.85 + rng() * 0.5,
  }));
  world.rocks = scatter(26, 110).map((p) => ({
    ...p, kind: 'rock', hp: 3, maxHp: 3, size: 0.8 + rng() * 0.6,
  }));
  world.bushes = scatter(22, 100).map((p) => ({
    ...p, kind: 'berry', hp: 2, maxHp: 2, berries: 3, regrow: 0,
  }));
  world.grassTufts = scatter(70, 55).map((p) => ({
    ...p, kind: 'fiber', hp: 1, maxHp: 1,
  }));
  world.flowers = scatter(40, 60).map((p) => ({
    ...p, color: pickRandom(rng, ['#e58bb1', '#f2d06b', '#c9a7f5', '#f5f5f5']),
  }));
  return world;
}

// Berry bushes slowly grow their berries back during the day.
export function updateWorld(world, dt, timeOfDay) {
  for (const bush of world.bushes) {
    if (bush.berries < 3 && !isNight(timeOfDay)) {
      bush.regrow += dt;
      if (bush.regrow > 25) {
        bush.regrow = 0;
        bush.berries += 1;
        bush.hp = Math.max(bush.hp, 1);
      }
    }
  }
}

export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  const consider = (list) => {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
  };
  consider(world.trees);
  consider(world.rocks);
  consider(world.bushes);
  consider(world.grassTufts);
  return best;
}

export function nodeYield(node) {
  if (node.kind === 'pine') return { wood: 2 };
  if (node.kind === 'rock') return { stone: 2 };
  if (node.kind === 'berry') return { berry: 1 };
  if (node.kind === 'fiber') return { fiber: 2 };
  return {};
}

export function nodeLabel(node) {
  if (node.kind === 'pine') return 'Pine tree — chop for wood';
  if (node.kind === 'rock') return 'Grey rock — mine for stone';
  if (node.kind === 'berry') return 'Emberberry bush — pick berries';
  if (node.kind === 'fiber') return 'Vale grass — gather fiber';
  return '';
}

export function clampToWorld(x, y) {
  return { x: clamp(x, 40, WORLD_WIDTH - 40), y: clamp(y, 40, WORLD_HEIGHT - 40) };
}
