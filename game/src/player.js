// The wanderer: movement, health, hunger, inventory, gathering and eating.
// Ash carries a hatchet; every swing is one gather or attack action.
import { clamp } from './util.js';
import { nodeYield } from './world.js';

export const PLAYER_SPEED = 210;
export const GATHER_RANGE = 92;
export const SWING_TIME = 0.34;

export function createPlayer() {
  return {
    x: 1200,
    y: 900,
    radius: 20,
    facing: 1,
    moving: false,
    walkPhase: 0,
    hp: 100,
    maxHp: 100,
    hunger: 100,
    maxHunger: 100,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, torch: 0 },
    swingTimer: 0,
    swingTarget: null,
    hurtTimer: 0,
    eatTimer: 0,
    daysSurvived: 0,
  };
}

export function movePlayer(player, input, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len;
    dy /= len;
    player.x += dx * PLAYER_SPEED * dt;
    player.y += dy * PLAYER_SPEED * dt;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    player.walkPhase += dt * 11;
  }
}

export function startSwing(player, target) {
  if (player.swingTimer > 0) return false;
  player.swingTimer = SWING_TIME;
  player.swingTarget = target;
  return true;
}

export function resolveSwing(player, world, enemies, onGather, onHit) {
  const target = player.swingTarget;
  player.swingTarget = null;
  if (!target) return;
  if (target.isWolf) {
    const d = Math.hypot(target.x - player.x, target.y - player.y);
    if (d < 110) {
      target.hp -= 34;
      onHit(target);
    }
    return;
  }
  const d = Math.hypot(target.x - player.x, target.y - player.y);
  if (d > GATHER_RANGE + 30 || target.hp <= 0) return;
  target.hp -= 1;
  const gain = nodeYield(target);
  if (target.kind === 'berry') {
    if (target.berries > 0) {
      target.berries -= 1;
      onGather(gain, target);
    }
    if (target.berries <= 0) target.hp = 0;
  } else {
    onGather(gain, target);
    if (target.hp <= 0 && target.kind === 'pine') onGather({ wood: 2 }, target);
    if (target.hp <= 0 && target.kind === 'rock') onGather({ stone: 1 }, target);
  }
}

export function eatBerry(player) {
  if (player.inventory.berry <= 0 || player.eatTimer > 0) return false;
  player.inventory.berry -= 1;
  player.hunger = clamp(player.hunger + 34, 0, player.maxHunger);
  player.hp = clamp(player.hp + 6, 0, player.maxHp);
  player.eatTimer = 0.5;
  return true;
}

// Hunger drains steadily; an empty stomach starts eating health.
export function drainHunger(player, dt) {
  player.hunger = clamp(player.hunger - dt * 1.15, 0, player.maxHunger);
  if (player.hunger <= 0) {
    player.hp = clamp(player.hp - dt * 2.2, 0, player.maxHp);
  }
}

export function hurtPlayer(player, damage) {
  if (player.hurtTimer > 0) return;
  player.hp = clamp(player.hp - damage, 0, player.maxHp);
  player.hurtTimer = 0.7;
}

export function addToInventory(player, gain) {
  for (const [key, amount] of Object.entries(gain)) {
    if (key in player.inventory) player.inventory[key] += amount;
  }
}

export function inventoryTotal(player) {
  return Object.values(player.inventory).reduce((a, b) => a + b, 0);
}
