// The threat: grey wolves that prowl the vale at night. They hunt the player,
// shy away from firelight and a lit torch, and grow bolder as the days pass.
// A wolf that loses the player for long enough melts back into the trees.

import { WOLF, WORLD, PLAYER } from './config.js';
import { removeFrom } from './world.js';
import { sounds } from './audio.js';

export function spawnWolves(world, count, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const distance = 520 + rng() * 320;
    const x = WORLD.width / 2 + Math.cos(angle) * distance;
    const y = WORLD.height / 2 + Math.sin(angle) * distance;
    world.wolves.push({
      x: Math.max(40, Math.min(WORLD.width - 40, x)),
      y: Math.max(40, Math.min(WORLD.height - 40, y)),
      health: WOLF.health,
      attackTimer: 0,
      flash: 0,
      wander: rng() * Math.PI * 2,
      lostTime: 0,
    });
  }
}

function fireDistance(world, player, x, y) {
  let nearest = Infinity;
  for (const structure of world.structures) {
    if (structure.kind !== 'campfire' && structure.kind !== 'beacon') continue;
    nearest = Math.min(nearest, Math.hypot(structure.x - x, structure.y - y));
  }
  if (player.hasTorch && player.torchLit) {
    nearest = Math.min(nearest, Math.hypot(player.x - x, player.y - y) + WOLF.fearOfTorch);
  }
  return nearest;
}

export function updateWolves(world, player, dt, message) {
  const speed = WOLF.nightSpeed + world.day * 4;
  for (const wolf of [...world.wolves]) {
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.attackTimer > 0) wolf.attackTimer -= dt;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const distance = Math.hypot(dx, dy);
    const fireNear = fireDistance(world, player, wolf.x, wolf.y);

    if (distance < 420 && fireNear > WOLF.fearOfFire) {
      wolf.lostTime = 0;
      const step = (speed * dt) / Math.max(1, distance);
      wolf.x += dx * step;
      wolf.y += dy * step;
      if (distance < WOLF.radius + PLAYER.radius + 6) {
        if (wolf.attackTimer <= 0) {
          wolf.attackTimer = WOLF.attackCooldown;
          player.health = Math.max(0, player.health - WOLF.damage);
          player.hurtFlash = 0.35;
          sounds.hurt();
          message('A wolf bites you! Drive it off or run to the fire.');
        }
      }
    } else {
      wolf.lostTime += dt;
      wolf.wander += (Math.random() - 0.5) * 2.4 * dt;
      const fleeX = wolf.x - player.x;
      const fleeY = wolf.y - player.y;
      const fleeDistance = Math.hypot(fleeX, fleeY) || 1;
      if (fireNear <= WOLF.fearOfFire) {
        wolf.x += (fleeX / fleeDistance) * WOLF.speed * 0.7 * dt;
        wolf.y += (fleeY / fleeDistance) * WOLF.speed * 0.7 * dt;
      } else {
        wolf.x += Math.cos(wolf.wander) * WOLF.speed * 0.4 * dt;
        wolf.y += Math.sin(wolf.wander) * WOLF.speed * 0.4 * dt;
      }
      wolf.x = Math.max(30, Math.min(WORLD.width - 30, wolf.x));
      wolf.y = Math.max(30, Math.min(WORLD.height - 30, wolf.y));
      if (wolf.lostTime > 26) removeFrom(world.wolves, wolf);
    }
  }
}
