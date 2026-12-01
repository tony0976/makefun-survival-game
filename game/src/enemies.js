// Duskfangs: the vale's night wolves. They prowl in from the dark, circle
// the campfire's light, and lunge at the wanderer. Firelight holds them back.
import { clamp } from './util.js';

export const WOLF_SPEED = 132;
export const WOLF_LUNGE_RANGE = 46;
export const WOLF_DAMAGE = 9;

export function createWolf(x, y) {
  return {
    isWolf: true,
    name: 'Duskfang',
    x,
    y,
    radius: 22,
    hp: 68,
    maxHp: 68,
    speed: WOLF_SPEED * (0.9 + Math.random() * 0.25),
    facing: -1,
    walkPhase: Math.random() * 6,
    lungeTimer: 0,
    biteCooldown: 0,
    deterred: false,
  };
}

export function spawnNightWolves(wolves, player, structures, day, rng) {
  const count = Math.min(2 + day, 6);
  const spawned = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 620 + rng() * 260;
    const wolf = createWolf(
      clamp(player.x + Math.cos(angle) * dist, 60, 2340),
      clamp(player.y + Math.sin(angle) * dist, 60, 1740),
    );
    wolves.push(wolf);
    spawned.push(wolf);
  }
  return spawned;
}

export function updateWolves(wolves, dt, player, structures) {
  const fires = structures.filter((s) => s.kind === 'campfire');
  for (const wolf of wolves) {
    wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
    wolf.lungeTimer = Math.max(0, wolf.lungeTimer - dt);
    const dPlayer = Math.hypot(player.x - wolf.x, player.y - wolf.y);
    // A lit campfire pushes wolves to keep their distance.
    let nearestFire = Infinity;
    for (const fire of fires) {
      nearestFire = Math.min(nearestFire, Math.hypot(fire.x - wolf.x, fire.y - wolf.y));
    }
    wolf.deterred = nearestFire < 190;
    let tx = player.x;
    let ty = player.y;
    let speed = wolf.speed;
    if (wolf.deterred && dPlayer > 240) {
      // Circle the firelight instead of charging straight in.
      const fx = fires[0].x;
      const fy = fires[0].y;
      const ang = Math.atan2(wolf.y - fy, wolf.x - fx) + dt * 0.7;
      tx = fx + Math.cos(ang) * 210;
      ty = fy + Math.sin(ang) * 210;
      speed *= 0.8;
    }
    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const d = Math.hypot(dx, dy) || 1;
    const step = Math.min(speed * dt, d);
    wolf.x += (dx / d) * step;
    wolf.y += (dy / d) * step;
    wolf.facing = dx !== 0 ? Math.sign(dx) : wolf.facing;
    wolf.walkPhase += dt * 9;
    if (dPlayer < WOLF_LUNGE_RANGE && wolf.biteCooldown <= 0) {
      wolf.lungeTimer = 0.28;
      wolf.biteCooldown = 1.1;
      return wolf; // this wolf just bit the player
    }
  }
  return null;
}

export function removeDeadWolves(wolves) {
  let removed = 0;
  for (let i = wolves.length - 1; i >= 0; i--) {
    if (wolves[i].hp <= 0) {
      wolves.splice(i, 1);
      removed++;
    }
  }
  return removed;
}
