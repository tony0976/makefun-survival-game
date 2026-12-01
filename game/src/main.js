// Emberfall Vale — boot and the main loop: title, playing, paused, over.
// The game state lives here; each system (world, player, wolves, building,
// sound, drawing) owns one job and is called from the update step below.
import { createCamera, renderGame, updateCamera, drawTitleScreen, drawEndScreen, VIEW_WIDTH, VIEW_HEIGHT } from './render.js';
import { createWorld, updateWorld, nearestNode, nodeLabel, isNight, DAY_LENGTH, clampToWorld } from './world.js';
import { createPlayer, movePlayer, startSwing, resolveSwing, eatBerry, drainHunger, hurtPlayer, addToInventory } from './player.js';
import { spawnNightWolves, updateWolves, removeDeadWolves } from './enemies.js';
import { RECIPES, canAfford, payCost, hasWorkbench, buildStructure, collideWolvesWithWalls, collidePlayerWithStructures } from './structures.js';
import { createInput, consumeKey, consumeClick } from './input.js';
import { readScenePreset, applyScenePreset } from './scenes.js';
import { ensureAudio, playChop, playPickup, playEat, playBuild, playHurt, playWolfDown, playHowl, playDawn } from './audio.js';
import { makeSeededRandom } from './util.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

export const gameState = createGameState();

function createGameState() {
  return {
    screen: 'title',
    world: createWorld(20261130),
    player: createPlayer(),
    wolves: [],
    structures: [],
    camera: createCamera(),
    timeOfDay: 0.08,
    day: 1,
    elapsed: DAY_LENGTH * 0.08, // the clock runs off elapsed; start mid-morning
    flicker: 0,
    nightSpawned: false,
    message: '',
    messageTimer: 0,
    hoverNode: '',
    buildMode: null,
    won: false,
    floaters: [],
  };
}

function showMessage(state, text, seconds = 3) {
  state.message = text;
  state.messageTimer = seconds;
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.2 });
}

function startGame() {
  const fresh = createGameState();
  Object.assign(gameState, fresh);
  const scene = readScenePreset();
  if (scene !== 'day' || window.location.search.includes('scene=')) {
    applyScenePreset(gameState, scene);
  }
  gameState.screen = 'playing';
  ensureAudio();
}

// Click handling: build placement, crafting buttons, gather/attack swings.
function handleClick(state, click) {
  const { player, camera } = state;
  const worldX = click.x + (camera.x - VIEW_WIDTH / 2);
  const worldY = click.y + (camera.y - VIEW_HEIGHT / 2);
  // Crafting buttons (bottom right) take clicks first.
  const cw = 252;
  const ch = 30;
  const cx0 = VIEW_WIDTH - cw - 12;
  let cy = VIEW_HEIGHT - 12 - RECIPES.length * (ch + 6);
  for (const recipe of RECIPES) {
    if (click.x >= cx0 && click.x <= cx0 + cw && click.y >= cy && click.y <= cy + ch) {
      selectRecipe(state, recipe);
      return;
    }
    cy += ch + 6;
  }
  if (state.buildMode) {
    tryPlaceBuild(state, worldX, worldY);
    return;
  }
  // Otherwise swing at whatever is nearest the click: wolf first, then node.
  let target = null;
  let best = 130;
  for (const wolf of state.wolves) {
    const d = Math.hypot(wolf.x - worldX, wolf.y - worldY);
    if (d < best) {
      best = d;
      target = wolf;
    }
  }
  if (!target) {
    const node = nearestNode(state.world, worldX, worldY, 60);
    if (node && Math.hypot(node.x - player.x, node.y - player.y) < 150) target = node;
  }
  if (target && startSwing(player, target)) {
    if (target.isWolf) playChop();
    else playChop();
  }
}

function selectRecipe(state, recipe) {
  const { player } = state;
  if (recipe.kind === 'torch') {
    if (!hasWorkbench(state.structures)) {
      showMessage(state, 'Torches need a workbench first (key 3).');
      return;
    }
    if (!canAfford(player.inventory, recipe.cost)) {
      showMessage(state, 'Not enough wood and fiber for a torch.');
      return;
    }
    payCost(player.inventory, recipe.cost);
    player.inventory.torch += 1;
    playBuild();
    showMessage(state, 'Torch crafted — your light reaches further tonight.');
    return;
  }
  if (!canAfford(player.inventory, recipe.cost)) {
    showMessage(state, `Not enough for a ${recipe.name.toLowerCase()} yet.`);
    return;
  }
  state.buildMode = state.buildMode === recipe.kind ? null : recipe.kind;
  showMessage(state, state.buildMode ? `Placing ${recipe.name} — click the ground near you.` : `${recipe.name} placement cancelled.`);
}

function tryPlaceBuild(state, worldX, worldY) {
  const { player } = state;
  const kind = state.buildMode;
  const recipe = RECIPES.find((r) => r.kind === kind);
  if (!recipe) return;
  const d = Math.hypot(worldX - player.x, worldY - player.y);
  if (d > 260) {
    showMessage(state, 'Too far — build closer to Ash.');
    return;
  }
  if (!canAfford(player.inventory, recipe.cost)) {
    showMessage(state, `Not enough for a ${recipe.name.toLowerCase()}.`);
    state.buildMode = null;
    return;
  }
  payCost(player.inventory, recipe.cost);
  const placed = buildStructure(state.structures, kind, worldX, worldY);
  addFloater(state, placed.x, placed.y - 40, `${recipe.name} built!`, '#ffd97a');
  playBuild();
  showMessage(state, `${recipe.name} built.`);
  state.buildMode = null;
}

function updatePlaying(state, dt) {
  const { player, world } = state;
  state.elapsed += dt;
  state.flicker += dt;
  state.timeOfDay = (state.elapsed / DAY_LENGTH) % 1;
  // Day rollover.
  const newDay = Math.floor(state.elapsed / DAY_LENGTH) + 1;
  if (newDay !== state.day) {
    state.day = newDay;
    state.nightSpawned = false;
    if (state.day > 3) {
      state.screen = 'over';
      state.won = true;
      return;
    }
    showMessage(state, `Day ${state.day} — the vale wakes.`);
    playDawn();
  }
  // Nightfall spawns the wolves once per night.
  if (isNight(state.timeOfDay) && !state.nightSpawned) {
    state.nightSpawned = true;
    const rng = makeSeededRandom(20261130 + state.day * 7919);
    spawnNightWolves(state.wolves, player, state.structures, state.day, rng);
    showMessage(state, 'Night falls — Duskfangs hunt!', 4);
    playHowl();
  }
  if (!isNight(state.timeOfDay)) state.nightSpawned = false;
  movePlayer(player, input, dt);
  const clamped = clampToWorld(player.x, player.y);
  player.x = clamped.x;
  player.y = clamped.y;
  collidePlayerWithStructures(player, state.structures);
  drainHunger(player, dt);
  if (player.hp <= 0) {
    state.screen = 'over';
    state.won = false;
    return;
  }
  // Swing resolution.
  if (player.swingTimer > 0) {
    player.swingTimer -= dt;
    if (player.swingTimer <= 0) {
      resolveSwing(
        player,
        world,
        state.wolves,
        (gain, node) => {
          addToInventory(player, gain);
          const label = Object.entries(gain).map(([k, v]) => `+${v} ${k}`).join(' ');
          addFloater(state, node.x, node.y - 30, label, '#b9e6a0');
          playPickup();
        },
        (wolf) => {
          addFloater(state, wolf.x, wolf.y - 34, '-34', '#ff8a7a');
          if (wolf.hp <= 0) {
            playWolfDown();
            showMessage(state, 'Duskfang driven off!');
          }
        },
      );
    }
  }
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  player.eatTimer = Math.max(0, player.eatTimer - dt);
  // Wolves.
  const biter = updateWolves(state.wolves, dt, player, state.structures);
  if (biter) {
    hurtPlayer(player, 9);
    playHurt();
    addFloater(state, player.x, player.y - 34, '-9', '#ff8a7a');
  }
  collideWolvesWithWalls(state.wolves, state.structures);
  removeDeadWolves(state.wolves);
  updateWorld(world, dt, state.timeOfDay);
  // Hover hint for the nearest gatherable.
  const near = nearestNode(world, player.x, player.y, 120);
  state.hoverNode = near ? nodeLabel(near) : '';
  // Floaters.
  for (const f of state.floaters) f.life -= dt;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  updateCamera(state.camera, player);
  // Keys.
  if (consumeKey(input, 'KeyQ')) {
    if (eatBerry(player)) {
      playEat();
      addFloater(state, player.x, player.y - 34, '+34 hunger', '#f39c12');
    } else {
      showMessage(state, 'No berries to eat — pick some first.');
    }
  }
  if (consumeKey(input, 'KeyP')) state.screen = 'paused';
  for (const recipe of RECIPES) {
    if (consumeKey(input, `Digit${recipe.key}`)) selectRecipe(state, recipe);
  }
  const click = consumeClick(input);
  if (click) handleClick(state, click);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  if (gameState.screen === 'title') {
    drawTitleScreen(ctx);
    const click = consumeClick(input);
    if (click || consumeKey(input, 'Enter') || consumeKey(input, 'Space')) startGame();
    return;
  }
  if (gameState.screen === 'paused') {
    renderGame(ctx, gameState);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#f5f0dc';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — press P to continue', VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
    if (consumeKey(input, 'KeyP')) gameState.screen = 'playing';
    return;
  }
  if (gameState.screen === 'over') {
    drawEndScreen(ctx, gameState.won, gameState.day);
    if (consumeKey(input, 'KeyR')) startGame();
    return;
  }
  updatePlaying(gameState, dt);
  renderGame(ctx, gameState);
  // Floaters above the HUD.
  ctx.save();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of gameState.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    const sx = f.x - (gameState.camera.x - VIEW_WIDTH / 2);
    const sy = f.y - (gameState.camera.y - VIEW_HEIGHT / 2) - (1.2 - f.life) * 30;
    ctx.fillText(f.text, sx, sy);
  }
  ctx.restore();
}

// Expose the state for play-testing and screenshots.
window.__emberfall = gameState;
window.__emberfallStart = startGame;
requestAnimationFrame(frame);
