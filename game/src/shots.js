// Deterministic staged scenes for the entry's screenshots: each one sets the
// world, the light, the pack and the creatures to a moment worth showing, then
// the game holds still for the camera. Only the ?shot= query drives these.

import { WORLD, BEACON_DAY } from './config.js';
import { makeWorld } from './world.js';
import { makePlayer } from './player.js';

function placeNear(player, x, y) {
  player.x = x;
  player.y = y;
}

function addCamp(world, x, y) {
  world.structures.push({ kind: 'campfire', x, y, lit: true, age: 0 });
}

function addShelter(world, x, y) {
  world.structures.push({ kind: 'shelter', x, y, lit: false, age: 0 });
}

function addBeacon(world, x, y) {
  world.structures.push({ kind: 'beacon', x, y, lit: true, age: 0 });
}

function addWolf(world, x, y) {
  world.wolves.push({ x, y, health: 4, attackTimer: 0, flash: 0, wander: 0, lostTime: 0 });
}

export function stageShot(number) {
  const world = makeWorld(20261130);
  const player = makePlayer();
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;

  if (number === 1) {
    world.day = 2;
    world.time = 42;
    placeNear(player, cx - 60, cy + 40);
    addCamp(world, cx + 90, cy + 90);
    addShelter(world, cx + 210, cy - 60);
    player.inventory = { wood: 7, stone: 4, fiber: 3, food: 5 };
    world.stumps.push({ x: cx - 190, y: cy - 30, size: 1.1 });
    world.stumps.push({ x: cx - 240, y: cy + 60, size: 0.9 });
    addWolf(world, cx + 330, cy - 170);
    return { world, player, phase: 'playing', objective: 'Day 2 — the camp grows. Gather more, then craft a spear.' };
  }
  if (number === 2) {
    world.day = 3;
    world.time = 122;
    placeNear(player, cx - 40, cy + 30);
    addCamp(world, cx + 70, cy + 80);
    player.inventory = { wood: 4, stone: 2, fiber: 2, food: 2 };
    player.hasTorch = true;
    player.torchLit = true;
    player.hasSpear = true;
    addWolf(world, cx + 140, cy - 40);
    addWolf(world, cx + 200, cy + 140);
    addWolf(world, cx - 190, cy + 90);
    return { world, player, phase: 'playing', objective: 'Night 3 — wolves circle the fire. Hold the light.' };
  }
  if (number === 3) {
    world.day = BEACON_DAY;
    world.time = 60;
    placeNear(player, cx - 80, cy + 60);
    addCamp(world, cx + 120, cy + 110);
    addShelter(world, cx + 230, cy - 40);
    addBeacon(world, cx - 10, cy - 90);
    player.inventory = { wood: 6, stone: 3, fiber: 4, food: 6 };
    player.hasTorch = true;
    player.torchLit = true;
    player.hasSpear = true;
    return { world, player, phase: 'playing', objective: 'Day 5 — the Signal Beacon burns. Survive the last night.' };
  }
  world.day = 2;
  world.time = 30;
  placeNear(player, cx - 100, cy + 20);
  player.inventory = { wood: 3, stone: 1, fiber: 1, food: 1 };
  player.health = 92;
  player.hunger = 78;
  addWolf(world, cx + 320, cy + 180);
  return { world, player, phase: 'playing', objective: 'Morning — chop pines, gather berries, watch the tree line.' };
}
