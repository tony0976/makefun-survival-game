// Everything the eye sees: the camera, the vale, the wanderer, the wolves,
// the buildings, and the HUD — health, hunger, day dial, inventory, crafting.
import { clamp, distance } from './util.js';
import { WORLD_WIDTH, WORLD_HEIGHT, daylightLevel, isNight, phaseName } from './world.js';
import { RECIPES, canAfford } from './structures.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export function createCamera() {
  return { x: 1200, y: 900 };
}

export function updateCamera(camera, player) {
  const tx = clamp(player.x, VIEW_WIDTH / 2, WORLD_WIDTH - VIEW_WIDTH / 2);
  const ty = clamp(player.y, VIEW_HEIGHT / 2, WORLD_HEIGHT - VIEW_HEIGHT / 2);
  camera.x += (tx - camera.x) * 0.12;
  camera.y += (ty - camera.y) * 0.12;
}

function drawGround(ctx, camera, world, timeOfDay) {
  const night = isNight(timeOfDay);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  if (night) {
    g.addColorStop(0, '#1d2f1a');
    g.addColorStop(1, '#16241a');
  } else if (timeOfDay > 0.46 && timeOfDay < 0.56) {
    g.addColorStop(0, '#7a6a3f');
    g.addColorStop(1, '#4c5a2e');
  } else {
    g.addColorStop(0, '#5d8a43');
    g.addColorStop(1, '#43702f');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Mown grass texture: short strokes scattered by a fixed grid hash.
  ctx.strokeStyle = night ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 2;
  const x0 = Math.floor((camera.x - VIEW_WIDTH / 2) / 46);
  const x1 = Math.floor((camera.x + VIEW_WIDTH / 2) / 46);
  const y0 = Math.floor((camera.y - VIEW_HEIGHT / 2) / 46);
  const y1 = Math.floor((camera.y + VIEW_HEIGHT / 2) / 46);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gy = y0; gy <= y1; gy++) {
      const h = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453) % 1;
      const sx = gx * 46 + h * 30 - (camera.x - VIEW_WIDTH / 2);
      const sy = gy * 46 + ((h * 61) % 30) - (camera.y - VIEW_HEIGHT / 2);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 4, sy - 7);
      ctx.stroke();
    }
  }
  // The pond, south-east.
  const px = world.pond.x - (camera.x - VIEW_WIDTH / 2);
  const py = world.pond.y - (camera.y - VIEW_HEIGHT / 2);
  ctx.fillStyle = night ? '#1d3a52' : '#3f7fa8';
  ctx.beginPath();
  ctx.ellipse(px, py, world.pond.radius, world.pond.radius * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(px - 40, py - 18, 90, 26, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlowers(ctx, camera, world) {
  for (const f of world.flowers) {
    const sx = f.x - (camera.x - VIEW_WIDTH / 2);
    const sy = f.y - (camera.y - VIEW_HEIGHT / 2);
    if (sx < -20 || sx > VIEW_WIDTH + 20 || sy < -20 || sy > VIEW_HEIGHT + 20) continue;
    ctx.fillStyle = f.color;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNode(ctx, camera, node, timeOfDay) {
  const sx = node.x - (camera.x - VIEW_WIDTH / 2);
  const sy = node.y - (camera.y - VIEW_HEIGHT / 2);
  if (sx < -90 || sx > VIEW_WIDTH + 90 || sy < -110 || sy > VIEW_HEIGHT + 90) return;
  if (node.kind === 'pine') {
    const s = node.size;
    const sway = Math.sin(timeOfDay * 40 + node.sway) * 2;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(sx - 5 * s, sy - 8, 10 * s, 22);
    ctx.fillStyle = node.hp < node.maxHp ? '#2f6b34' : '#2e7d32';
    for (let tier = 0; tier < 3; tier++) {
      const w = (46 - tier * 12) * s;
      const y = sy - 10 - tier * 20 * s;
      ctx.beginPath();
      ctx.moveTo(sx + sway * (tier + 1) * 0.4 - w / 2, y);
      ctx.lineTo(sx + sway * (tier + 1) * 0.4, y - 26 * s);
      ctx.lineTo(sx + sway * (tier + 1) * 0.4 + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
    if (node.hp < node.maxHp) drawHpPips(ctx, sx, sy - 78 * s, node.hp, node.maxHp);
  } else if (node.kind === 'rock') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(sx - 26 * node.size, sy + 8);
    ctx.lineTo(sx - 14 * node.size, sy - 22 * node.size);
    ctx.lineTo(sx + 8 * node.size, sy - 26 * node.size);
    ctx.lineTo(sx + 26 * node.size, sy + 4);
    ctx.lineTo(sx + 12 * node.size, sy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9adb3';
    ctx.beginPath();
    ctx.moveTo(sx - 14 * node.size, sy - 22 * node.size);
    ctx.lineTo(sx + 8 * node.size, sy - 26 * node.size);
    ctx.lineTo(sx + 2 * node.size, sy - 6);
    ctx.closePath();
    ctx.fill();
    if (node.hp < node.maxHp) drawHpPips(ctx, sx, sy - 38, node.hp, node.maxHp);
  } else if (node.kind === 'berry') {
    ctx.fillStyle = '#3f7a34';
    ctx.beginPath();
    ctx.arc(sx, sy - 6, 24, 0, Math.PI * 2);
    ctx.arc(sx - 14, sy + 6, 16, 0, Math.PI * 2);
    ctx.arc(sx + 14, sy + 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a4e';
    for (let i = 0; i < node.berries; i++) {
      const a = (i / 3) * Math.PI * 2 - 0.6;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 13, sy - 4 + Math.sin(a) * 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (node.kind === 'fiber') {
    ctx.strokeStyle = '#c8d94a';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 6, sy + 8);
      ctx.quadraticCurveTo(sx + i * 8, sy - 8, sx + i * 12, sy - 16);
      ctx.stroke();
    }
  }
}

function drawHpPips(ctx, x, y, hp, maxHp) {
  for (let i = 0; i < maxHp; i++) {
    ctx.fillStyle = i < hp ? '#ffd97a' : 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x - (maxHp - 1) * 6 + i * 12, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStructure(ctx, camera, s, timeOfDay, flicker) {
  const sx = s.x - (camera.x - VIEW_WIDTH / 2);
  const sy = s.y - (camera.y - VIEW_HEIGHT / 2);
  if (sx < -120 || sx > VIEW_WIDTH + 120 || sy < -120 || sy > VIEW_HEIGHT + 120) return;
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4030';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 2);
    ctx.lineTo(sx + 18, sy + 14);
    ctx.moveTo(sx + 18, sy + 2);
    ctx.lineTo(sx - 18, sy + 14);
    ctx.stroke();
    const fl = 1 + Math.sin(flicker * 9) * 0.12 + Math.sin(flicker * 23) * 0.06;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 34 * fl);
    ctx.quadraticCurveTo(sx + 13, sy - 8, sx, sy + 6);
    ctx.quadraticCurveTo(sx - 13, sy - 8, sx, sy - 34 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 20 * fl);
    ctx.quadraticCurveTo(sx + 7, sy - 4, sx, sy + 6);
    ctx.quadraticCurveTo(sx - 7, sy - 4, sx, sy - 20 * fl);
    ctx.fill();
  } else if (s.kind === 'wall') {
    ctx.fillStyle = '#8a6a42';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(sx + i * 15 - 6, sy - 30, 12, 52);
      ctx.beginPath();
      ctx.moveTo(sx + i * 15 - 6, sy - 30);
      ctx.lineTo(sx + i * 15, sy - 40);
      ctx.lineTo(sx + i * 15 + 6, sy - 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(sx - 24, sy - 18, 48, 7);
    ctx.fillRect(sx - 24, sy + 2, 48, 7);
  } else if (s.kind === 'workbench') {
    ctx.fillStyle = '#7d5a33';
    ctx.fillRect(sx - 30, sy - 8, 60, 12);
    ctx.fillStyle = '#5d4030';
    ctx.fillRect(sx - 26, sy + 4, 8, 20);
    ctx.fillRect(sx + 18, sy + 4, 8, 20);
    ctx.fillStyle = '#c9a35c';
    ctx.fillRect(sx - 14, sy - 16, 28, 8);
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.arc(sx + 18, sy - 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, camera, player, timeOfDay) {
  const sx = player.x - (camera.x - VIEW_WIDTH / 2);
  const sy = player.y - (camera.y - VIEW_HEIGHT / 2);
  const bob = player.moving ? Math.sin(player.walkPhase) * 3 : 0;
  const blink = player.hurtTimer > 0 && Math.floor(player.hurtTimer * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 18, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak and hood: Ash the wanderer, in ember red.
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.moveTo(sx - 15, sy + 16);
  ctx.quadraticCurveTo(sx - 17, sy - 8 + bob, sx, sy - 12 + bob);
  ctx.quadraticCurveTo(sx + 17, sy - 8 + bob, sx + 15, sy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8e2f24';
  ctx.beginPath();
  ctx.arc(sx, sy - 14 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(sx + player.facing * 3, sy - 13 + bob, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2c2c';
  ctx.beginPath();
  ctx.arc(sx + player.facing * 5, sy - 14 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Hatchet, raised while swinging.
  const swing = player.swingTimer > 0 ? (0.34 - player.swingTimer) / 0.34 : 0;
  const armAngle = -0.6 - swing * 1.8;
  const hx = sx + player.facing * 16;
  const hy = sy - 2 + bob;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(player.facing * armAngle);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(player.facing * 14, -10);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(player.facing * 14, -10);
  ctx.lineTo(player.facing * 24, -16);
  ctx.lineTo(player.facing * 24, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Torch glow in hand.
  if (player.inventory.torch > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(sx - player.facing * 18, sy - 6 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, camera, wolf) {
  const sx = wolf.x - (camera.x - VIEW_WIDTH / 2);
  const sy = wolf.y - (camera.y - VIEW_HEIGHT / 2);
  if (sx < -60 || sx > VIEW_WIDTH + 60 || sy < -60 || sy > VIEW_HEIGHT + 60) return;
  const bob = Math.sin(wolf.walkPhase) * 2;
  const lunge = wolf.lungeTimer > 0 ? -6 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body, slate-grey with a darker mane.
  ctx.fillStyle = '#5a6270';
  ctx.beginPath();
  ctx.ellipse(sx, sy + bob + lunge, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d434e';
  ctx.beginPath();
  ctx.moveTo(sx - 14, sy - 8 + bob);
  ctx.quadraticCurveTo(sx, sy - 20 + bob, sx + 14, sy - 8 + bob);
  ctx.closePath();
  ctx.fill();
  // Head, ears, glowing eyes.
  const hx = sx + wolf.facing * 24;
  ctx.fillStyle = '#5a6270';
  ctx.beginPath();
  ctx.arc(hx, sy - 4 + bob + lunge, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 6, sy - 12 + bob);
  ctx.lineTo(hx - 9, sy - 22 + bob);
  ctx.lineTo(hx - 1, sy - 14 + bob);
  ctx.moveTo(hx + 6, sy - 12 + bob);
  ctx.lineTo(hx + 9, sy - 22 + bob);
  ctx.lineTo(hx + 1, sy - 14 + bob);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(hx + wolf.facing * 4, sy - 6 + bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#3d434e';
  ctx.beginPath();
  ctx.ellipse(hx + wolf.facing * 10, sy + bob + lunge, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#5a6270';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx - wolf.facing * 22, sy + bob);
  ctx.quadraticCurveTo(sx - wolf.facing * 34, sy - 6 + bob, sx - wolf.facing * 30, sy - 16 + bob);
  ctx.stroke();
  // Health bar when hurt.
  if (wolf.hp < wolf.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(sx - 18, sy - 34, 36, 5);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(sx - 18, sy - 34, 36 * (wolf.hp / wolf.maxHp), 5);
  }
  // "!" when deterred by firelight — it is circling, not charging.
  if (wolf.deterred) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, sy - 40);
  }
}

function drawNightOverlay(ctx, timeOfDay, player, structures, camera) {
  const light = daylightLevel(timeOfDay);
  if (light > 0.72) return;
  const darkness = clamp((0.72 - light) / 0.47, 0, 0.82);
  // Darkness is painted on an offscreen canvas and punched with light holes
  // there, so cutting the holes never erases the player, fires or wolves
  // already drawn on the main canvas.
  if (!drawNightOverlay.offscreen) {
    drawNightOverlay.offscreen = document.createElement('canvas');
    drawNightOverlay.offscreen.width = VIEW_WIDTH;
    drawNightOverlay.offscreen.height = VIEW_HEIGHT;
  }
  const off = drawNightOverlay.offscreen;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  octx.globalCompositeOperation = 'source-over';
  octx.fillStyle = `rgba(8, 12, 34, ${darkness})`;
  octx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Cut warm light holes around fires and the player (torch widens hers).
  const px = player.x - (camera.x - VIEW_WIDTH / 2);
  const py = player.y - (camera.y - VIEW_HEIGHT / 2);
  const holes = [{ x: px, y: py, r: player.inventory.torch > 0 ? 190 : 110 }];
  for (const s of structures) {
    if (s.kind !== 'campfire') continue;
    holes.push({
      x: s.x - (camera.x - VIEW_WIDTH / 2),
      y: s.y - (camera.y - VIEW_HEIGHT / 2),
      r: 230,
    });
  }
  octx.globalCompositeOperation = 'destination-out';
  for (const h of holes) {
    const g = octx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    octx.fill();
  }
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
  // Warm tint inside the firelight.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const h of holes.slice(1)) {
    const g = ctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r * 0.7);
    g.addColorStop(0, 'rgba(255,150,50,0.20)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  const { player, timeOfDay, day, wolves, structures, message, messageTimer, hoverNode, buildMode } = state;
  ctx.save();
  // Top-left panel: health, hunger, day.
  ctx.fillStyle = 'rgba(20, 26, 16, 0.72)';
  roundRect(ctx, 12, 12, 300, 96, 10);
  ctx.fill();
  ctx.fillStyle = '#f5f0dc';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('❤ Health', 26, 38);
  ctx.fillText('🍖 Hunger', 26, 66);
  bar(ctx, 120, 24, 178, 16, player.hp / player.maxHp, '#e74c3c');
  bar(ctx, 120, 52, 178, 16, player.hunger / player.maxHunger, '#f39c12');
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Day ${day} — ${phaseName(timeOfDay)}`, 26, 94);
  // Day/night dial, top centre.
  const cx = VIEW_WIDTH / 2;
  ctx.fillStyle = 'rgba(20, 26, 16, 0.88)';
  ctx.beginPath();
  ctx.arc(cx, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, 44, 30, 0, Math.PI * 2);
  ctx.stroke();
  const sunAngle = -Math.PI / 2 + timeOfDay * Math.PI * 2;
  ctx.fillStyle = isNight(timeOfDay) ? '#dfe8ff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(sunAngle) * 21, 44 + Math.sin(sunAngle) * 21, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0dc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(phaseName(timeOfDay).toUpperCase(), cx, 92);
  // Threat readout, top right.
  ctx.fillStyle = 'rgba(20, 26, 16, 0.72)';
  roundRect(ctx, VIEW_WIDTH - 262, 12, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = wolves.length > 0 ? '#ff8a7a' : '#b9e6a0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(wolves.length > 0 ? `⚠ ${wolves.length} Duskfang${wolves.length > 1 ? 's' : ''} near!` : '✓ No wolves near', VIEW_WIDTH - 246, 38);
  ctx.fillStyle = '#f5f0dc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(structures.filter((s) => s.kind === 'campfire').length > 0 ? 'Campfire lit — wolves keep back' : 'No campfire yet — build one (key 1)', VIEW_WIDTH - 246, 62);
  // Inventory bar, bottom centre.
  const items = [
    ['🪵', 'Wood', player.inventory.wood],
    ['🪨', 'Stone', player.inventory.stone],
    ['🫐', 'Berry', player.inventory.berry],
    ['🌾', 'Fiber', player.inventory.fiber],
    ['🔥', 'Torch', player.inventory.torch],
  ];
  const bw = 118;
  const bx = (VIEW_WIDTH - items.length * bw) / 2;
  const by = VIEW_HEIGHT - 66;
  ctx.fillStyle = 'rgba(20, 26, 16, 0.72)';
  roundRect(ctx, bx - 8, by - 8, items.length * bw + 16, 58, 10);
  ctx.fill();
  items.forEach(([icon, label, count], i) => {
    const x = bx + i * bw;
    ctx.fillStyle = '#f5f0dc';
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(icon, x + 8, by + 26);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${label} ×${count}`, x + 38, by + 25);
  });
  // Crafting buttons, bottom right.
  const cw = 252;
  const ch = 30;
  const cx0 = VIEW_WIDTH - cw - 12;
  let cy = VIEW_HEIGHT - 12 - RECIPES.length * (ch + 6);
  ctx.textAlign = 'left';
  RECIPES.forEach((recipe) => {
    const afford = canAfford(player.inventory, recipe.cost) && (recipe.kind !== 'torch' || structures.some((s) => s.kind === 'workbench'));
    ctx.fillStyle = afford ? 'rgba(46, 90, 40, 0.85)' : 'rgba(40, 40, 40, 0.75)';
    roundRect(ctx, cx0, cy, cw, ch, 7);
    ctx.fill();
    ctx.strokeStyle = buildMode === recipe.kind ? '#ffd97a' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = buildMode === recipe.kind ? 2.5 : 1;
    roundRect(ctx, cx0, cy, cw, ch, 7);
    ctx.stroke();
    ctx.fillStyle = afford ? '#f5f0dc' : '#9aa39a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    const costText = Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    ctx.fillText(`[${recipe.key}] ${recipe.name} · ${costText}`, cx0 + 10, cy + 19);
    cy += ch + 6;
  });
  // Context hint, bottom left.
  ctx.fillStyle = 'rgba(20, 26, 16, 0.72)';
  roundRect(ctx, 12, VIEW_HEIGHT - 66, 330, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#f5f0dc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(hoverNode ? `✦ ${hoverNode}` : 'Click a tree, rock, bush or grass to gather.', 26, VIEW_HEIGHT - 46);
  ctx.fillStyle = '#b9e6a0';
  ctx.fillText(buildMode ? `Placing ${buildMode} — click the ground.` : 'Q eats a berry · 1/2/3/4 build', 26, VIEW_HEIGHT - 26);
  // Floating message.
  if (message && messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, messageTimer);
    ctx.fillStyle = 'rgba(20, 26, 16, 0.8)';
    const w = ctx.measureText(message).width + 36;
    roundRect(ctx, (VIEW_WIDTH - w) / 2, 116, w, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, VIEW_WIDTH / 2, 138);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, 4);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTitleScreen(ctx) {
  ctx.fillStyle = '#1d2f1a';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE', VIEW_WIDTH / 2, 240);
  ctx.fillStyle = '#f5f0dc';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('A survival game — gather by day, endure the Duskfangs by night.', VIEW_WIDTH / 2, 300);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#b9e6a0';
  ctx.fillText('WASD move · click to chop, mine & fight · Q eat a berry · 1/2/3/4 build', VIEW_WIDTH / 2, 360);
  ctx.fillText('Survive 3 days. Build a campfire before dark.', VIEW_WIDTH / 2, 392);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Click to begin', VIEW_WIDTH / 2, 480);
}

export function drawEndScreen(ctx, won, day) {
  ctx.fillStyle = won ? 'rgba(24, 48, 24, 0.88)' : 'rgba(48, 16, 16, 0.88)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'YOU SURVIVED THE VALE' : 'THE VALE CLAIMS YOU', VIEW_WIDTH / 2, 300);
  ctx.fillStyle = '#f5f0dc';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(won ? `Three dawns seen. Ash walks out of Emberfall Vale — Day ${day}.` : `Ash fell on Day ${day}. The Duskfangs own the night.`, VIEW_WIDTH / 2, 360);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW_WIDTH / 2, 430);
}

export function renderGame(ctx, state) {
  const { world, camera, player, wolves, structures, timeOfDay, flicker } = state;
  drawGround(ctx, camera, world, timeOfDay);
  drawFlowers(ctx, camera, world);
  for (const s of structures) drawStructure(ctx, camera, s, timeOfDay, flicker);
  for (const node of [...world.grassTufts, ...world.bushes, ...world.rocks, ...world.trees]) {
    drawNode(ctx, camera, node, timeOfDay);
  }
  const drawables = [
    ...wolves.map((w) => ({ y: w.y, draw: () => drawWolf(ctx, camera, w) })),
    { y: player.y, draw: () => drawPlayer(ctx, camera, player, timeOfDay) },
  ];
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawNightOverlay(ctx, timeOfDay, player, structures, camera);
  drawHud(ctx, state);
}
