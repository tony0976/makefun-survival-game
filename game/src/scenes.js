// Screenshot scenes: deterministic starting states chosen by ?scene=.
// The game itself runs unchanged from these states — they only preset the
// clock, the inventory and what is already built, so a still can show the
// whole survival loop (day, dusk, night, crafting) at a glance.
import { makeSeededRandom } from './util.js';
import { DAY_LENGTH } from './world.js';

export function readScenePreset() {
  const params = new URLSearchParams(window.location.search);
  return params.get('scene') || 'day';
}

export function applyScenePreset(state, scene) {
  const { player, world } = state;
  const rng = makeSeededRandom(20261130);
  // The clock runs off elapsed, so a preset time must set elapsed too —
  // otherwise the first frame would drag the clock back to dawn.
  const setClock = (timeOfDay, day) => {
    state.timeOfDay = timeOfDay;
    state.day = day;
    state.elapsed = timeOfDay * DAY_LENGTH + (day - 1) * DAY_LENGTH;
  };
  if (scene === 'cover') {
    // Dusk: campfire + wall ring + workbench already built, wolves closing in.
    setClock(0.5, 1);
    player.inventory = { wood: 14, stone: 9, berry: 6, fiber: 5, torch: 1 };
    player.hp = 82;
    player.hunger = 64;
    const cx = 1200;
    const cy = 900;
    state.structures.push({ kind: 'campfire', x: cx, y: cy + 40, radius: 30, hp: 999 });
    state.structures.push({ kind: 'workbench', x: cx + 130, y: cy + 90, radius: 30, hp: 999 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      state.structures.push({ kind: 'wall', x: cx + Math.cos(a) * 190, y: cy + Math.sin(a) * 150, radius: 26, hp: 60 });
    }
    player.x = cx - 40;
    player.y = cy + 110;
    state.wolves.push(
      { isWolf: true, name: 'Duskfang', x: cx + 330, y: cy - 60, radius: 22, hp: 68, maxHp: 68, speed: 120, facing: -1, walkPhase: 1, lungeTimer: 0, biteCooldown: 0, deterred: true },
      { isWolf: true, name: 'Duskfang', x: cx - 360, y: cy - 140, radius: 22, hp: 40, maxHp: 68, speed: 120, facing: 1, walkPhase: 3, lungeTimer: 0, biteCooldown: 0, deterred: false },
      { isWolf: true, name: 'Duskfang', x: cx + 120, y: cy - 300, radius: 22, hp: 68, maxHp: 68, speed: 120, facing: -1, walkPhase: 5, lungeTimer: 0, biteCooldown: 0, deterred: false },
    );
    // A pine and a berry bush right beside the camp for the gather story.
    world.trees.push({ x: cx - 220, y: cy + 30, kind: 'pine', hp: 2, maxHp: 3, sway: 1, size: 1.1 });
    world.bushes.push({ x: cx + 240, y: cy + 160, kind: 'berry', hp: 2, maxHp: 2, berries: 3, regrow: 0 });
    state.message = 'Dusk falls — the Duskfangs are coming. Hold the fire!';
    state.messageTimer = 999;
  } else if (scene === 'night') {
    setClock(0.8, 2);
    state.nightSpawned = true; // the preset wolves ARE the night wave
    player.inventory = { wood: 8, stone: 4, berry: 3, fiber: 2, torch: 1 };
    player.hp = 71;
    player.hunger = 52;
    state.structures.push({ kind: 'campfire', x: 1200, y: 940, radius: 30, hp: 999 });
    state.structures.push({ kind: 'wall', x: 1060, y: 820, radius: 26, hp: 60 });
    state.structures.push({ kind: 'wall', x: 1340, y: 820, radius: 26, hp: 60 });
    player.x = 1180;
    player.y = 1000;
    state.wolves.push(
      { isWolf: true, name: 'Duskfang', x: 1420, y: 860, radius: 22, hp: 68, maxHp: 68, speed: 120, facing: -1, walkPhase: 2, lungeTimer: 0, biteCooldown: 0, deterred: true },
      { isWolf: true, name: 'Duskfang', x: 980, y: 1080, radius: 22, hp: 55, maxHp: 68, speed: 120, facing: 1, walkPhase: 4, lungeTimer: 0, biteCooldown: 0, deterred: false },
    );
    state.message = 'Night of Day 2 — stay in the firelight!';
    state.messageTimer = 999;
  } else if (scene === 'craft') {
    setClock(0.2, 1);
    player.inventory = { wood: 11, stone: 5, berry: 4, fiber: 6, torch: 0 };
    player.hp = 100;
    player.hunger = 88;
    state.structures.push({ kind: 'workbench', x: 1280, y: 960, radius: 30, hp: 999 });
    state.structures.push({ kind: 'campfire', x: 1120, y: 980, radius: 30, hp: 999 });
    player.x = 1200;
    player.y = 900;
    state.buildMode = 'wall';
    state.message = 'Workbench built — torches unlocked. Place a wall (key 2).';
    state.messageTimer = 999;
  } else {
    // 'day': a fresh morning, mid-gather, for the daytime still.
    setClock(0.22, 1);
    player.inventory = { wood: 6, stone: 2, berry: 2, fiber: 3, torch: 0 };
    player.hp = 100;
    player.hunger = 91;
    const tree = world.trees.find((t) => Math.hypot(t.x - 1200, t.y - 900) < 500);
    if (tree) {
      player.x = tree.x - 60;
      player.y = tree.y + 30;
      tree.hp = 2;
      state.hoverNode = 'Pine tree — chop for wood';
    }
    state.message = 'Morning of Day 1 — gather wood and stone before dark.';
    state.messageTimer = 999;
  }
  return state;
}
