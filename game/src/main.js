// Ashenvale — the game loop and the state machine. Title, playing, paused, won
// and lost; the clock that advances the day, the wolves the night brings, and
// the beacon that ends the story at dawn.

import { VIEW, WORLD, STEP, DAY_LENGTH, BEACON_DAY, FINAL_NIGHT, PLAYER, BEST_KEY } from './config.js';
import { makeWorld, isNight } from './world.js';
import { makePlayer, updatePlayer, swingAxe, eatFood, tryCraft } from './player.js';
import { spawnWolves, updateWolves } from './enemies.js';
import { makeInput, consumePressed, consumeClick } from './input.js';
import { render } from './render.js';
import { ensureAudio, sounds, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotNumber = Number(params.get('shot') || 0);
const shotMode = shotNumber >= 1 && shotNumber <= 4;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = makeInput(canvas);
const rng = makeRng(20261130 + Math.floor(Math.random() * 100000));

function freshGame() {
  const staged = shotMode ? stageShot(shotNumber) : null;
  return {
    world: staged ? staged.world : makeWorld(20261130 + Math.floor(Math.random() * 100000)),
    player: staged ? staged.player : makePlayer(),
    camera: { x: 0, y: 0 },
    phase: staged ? staged.phase : 'title',
    started: false,
    time: 0,
    message: '',
    messageTimer: 0,
    objective: staged ? staged.objective : 'Wake in the vale. Gather wood, stone, fiber and food.',
    nightSpawned: false,
    won: false,
    best: Number(localStorage.getItem(BEST_KEY) || 0),
    shotFrozen: shotMode,
  };
}

let game = freshGame();

function setMessage(text) {
  game.message = text;
  game.messageTimer = 4;
  statusLine.textContent = text;
}

function objectiveFor() {
  const { world, player } = game;
  if (world.structures.some((s) => s.kind === 'beacon')) return 'The beacon burns. Survive the last night — rescue at dawn.';
  if (world.day >= BEACON_DAY) return 'Day 5 — raise the Signal Beacon (press 5) and hold the night.';
  if (world.structures.some((s) => s.kind === 'campfire')) return 'Campfire built. Craft a shelter, a torch and a spear.';
  return 'Gather wood, stone, fiber and food. Craft a campfire (press 1).';
}

function advanceDay() {
  const { world } = game;
  world.day += 1;
  world.time = 0;
  game.nightSpawned = false;
  if (world.day > FINAL_NIGHT && world.structures.some((s) => s.kind === 'beacon')) {
    game.phase = 'won';
    game.won = true;
    sounds.win();
    setMessage('Rescued at dawn. The Ember Wilds are behind you.');
    localStorage.setItem(BEST_KEY, String(Math.max(game.best, world.day)));
    return;
  }
  if (world.day > FINAL_NIGHT) {
    setMessage('Dawn breaks, but no beacon burns. The boat never came.');
  } else {
    setMessage(`Day ${world.day} dawns. ${world.day >= BEACON_DAY ? 'The beacon can be raised today.' : 'Gather and prepare.'}`);
  }
}

function update(dt) {
  const { world, player } = game;
  game.time += dt;
  if (game.messageTimer > 0) {
    game.messageTimer -= dt;
    if (game.messageTimer <= 0) game.message = '';
  }
  if (!shotMode) {
    world.time += dt;
    if (world.time >= DAY_LENGTH) advanceDay();
    if (isNight(world) && !game.nightSpawned) {
      game.nightSpawned = true;
      const count = 2 + world.day;
      spawnWolves(world, count, rng);
      sounds.wolfHowl();
      setMessage(`Night ${world.day} — ${count} wolves prowl the vale. Stay near the fire.`);
    }
    if (!isNight(world)) game.nightSpawned = false;
  } else {
    world.time += dt * 0.05;
  }

  updatePlayer(player, world, input, dt, setMessage);
  updateWolves(world, player, dt, setMessage);
  game.objective = objectiveFor();

  if (player.health <= 0 && game.phase === 'playing') {
    game.phase = 'lost';
    sounds.lose();
    setMessage('The vale claims you.');
    localStorage.setItem(BEST_KEY, String(Math.max(game.best, world.day - 1)));
  }

  const targetX = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2));
  const targetY = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2));
  game.camera.x += (targetX - game.camera.x) * Math.min(1, dt * 6);
  game.camera.y += (targetY - game.camera.y) * Math.min(1, dt * 6);
}

function handleInput() {
  const pressed = consumePressed(input);
  const clicked = consumeClick(input);

  if (pressed.has('Enter')) {
    ensureAudio();
    if (game.phase === 'title') {
      game.phase = 'playing';
      game.started = true;
      setMessage('You wake in the Ember Wilds with nothing but a hand axe.');
    }
  }
  if (pressed.has('r') || pressed.has('R')) {
    if (game.phase === 'lost' || game.phase === 'won') {
      game = freshGame();
      game.phase = 'playing';
      game.started = true;
    }
  }
  if (pressed.has('m') || pressed.has('M')) {
    const muted = toggleMute();
    setMessage(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (pressed.has('p') || pressed.has('P') || pressed.has('Escape')) {
    if (game.phase === 'playing') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'playing';
  }
  if (game.phase !== 'playing') return;

  if (pressed.has(' ') || clicked || input.mouse.down) {
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    const mouseWorldX = game.camera.x + (input.mouse.x * scaleX);
    const mouseWorldY = game.camera.y + (input.mouse.y * scaleY);
    if (Math.abs(mouseWorldX - game.player.x) > 24) game.player.facing = mouseWorldX > game.player.x ? 1 : -1;
    swingAxe(game.player, game.world, setMessage);
  }
  if (pressed.has('e') || pressed.has('E')) {
    ensureAudio();
    const { player, world } = game;
    const nearBush = world.bushes.find((b) => Math.hypot(b.x - player.x, b.y - player.y) < 78);
    const nearFiber = world.fibers.find((f) => Math.hypot(f.x - player.x, f.y - player.y) < 78);
    if (nearBush) {
      const taken = Math.min(3, nearBush.berries);
      nearBush.berries -= taken;
      if (nearBush.berries <= 0) world.bushes.splice(world.bushes.indexOf(nearBush), 1);
      player.inventory.food += taken;
      sounds.pickup();
      setMessage(`Gathered ${taken} berries.`);
    } else if (nearFiber) {
      world.fibers.splice(world.fibers.indexOf(nearFiber), 1);
      player.inventory.fiber += 2;
      sounds.pickup();
      setMessage('Gathered 2 fiber.');
    } else {
      setMessage('Nothing to gather here. Look for berry bushes and pale fiber tufts.');
    }
  }
  if (pressed.has('f') || pressed.has('F')) eatFood(game.player, setMessage);
  for (const key of ['1', '2', '3', '4', '5']) {
    if (pressed.has(key)) {
      const kinds = { 1: 'campfire', 2: 'shelter', 3: 'torch', 4: 'spear', 5: 'beacon' };
      tryCraft(game.player, game.world, kinds[key], setMessage);
    }
  }
  if (pressed.has('t') || pressed.has('T')) {
    if (game.player.hasTorch) {
      game.player.torchLit = !game.player.torchLit;
      setMessage(game.player.torchLit ? 'Torch lit.' : 'Torch doused.');
    }
  }
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleInput();
  if (game.phase === 'playing' && !game.shotFrozen) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }
  } else if (game.phase === 'playing' && game.shotFrozen) {
    game.time += elapsed;
    const targetX = Math.max(0, Math.min(WORLD.width - VIEW.width, game.player.x - VIEW.width / 2));
    const targetY = Math.max(0, Math.min(WORLD.height - VIEW.height, game.player.y - VIEW.height / 2));
    game.camera.x = targetX;
    game.camera.y = targetY;
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}

window.__ashenvale = {
  game: () => game,
  phase: () => game.phase,
  state: () => ({
    phase: game.phase,
    day: game.world.day,
    time: game.world.time,
    health: game.player.health,
    hunger: game.player.hunger,
    inventory: { ...game.player.inventory },
    wolves: game.world.wolves.length,
    structures: game.world.structures.map((s) => s.kind),
    trees: game.world.trees.length,
  }),
};

requestAnimationFrame(frame);
