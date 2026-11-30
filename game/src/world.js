// The vale itself: where every tree, rock, bush, fiber tuft and pond stands, and
// the clock that turns the day into night. Nothing here draws or listens to
// input; it only holds the world the other modules act on.

import { WORLD, DAY_LENGTH, DAYLIGHT_END, NIGHT_START } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    fibers: [],
    stumps: [],
    ponds: [],
    structures: [],
    wolves: [],
    embers: [],
    fireflies: [],
    time: 8,
    day: 1,
  };
  const margin = 90;
  const clearOf = (x, y, radius) => {
    for (const pond of world.ponds) {
      const dx = x - pond.x;
      const dy = y - pond.y;
      if (dx * dx + dy * dy < (pond.radius + radius) * (pond.radius + radius)) return false;
    }
    const cx = WORLD.width / 2;
    const cy = WORLD.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy > (radius + 150) * (radius + 150);
  };

  world.ponds.push({ x: WORLD.width * 0.24, y: WORLD.height * 0.68, radius: 150 });
  world.ponds.push({ x: WORLD.width * 0.8, y: WORLD.height * 0.26, radius: 110 });

  for (let i = 0; i < 90; i++) {
    const x = range(rng, margin, WORLD.width - margin);
    const y = range(rng, margin, WORLD.height - margin);
    if (!clearOf(x, y, 46)) continue;
    world.trees.push({ x, y, size: range(rng, 0.85, 1.3), hits: 3, sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 42; i++) {
    const x = range(rng, margin, WORLD.width - margin);
    const y = range(rng, margin, WORLD.height - margin);
    if (!clearOf(x, y, 40)) continue;
    world.rocks.push({ x, y, size: range(rng, 0.8, 1.35), hits: 3 });
  }
  for (let i = 0; i < 26; i++) {
    const x = range(rng, margin, WORLD.width - margin);
    const y = range(rng, margin, WORLD.height - margin);
    if (!clearOf(x, y, 34)) continue;
    world.bushes.push({ x, y, size: range(rng, 0.9, 1.2), berries: 3 });
  }
  for (let i = 0; i < 34; i++) {
    const x = range(rng, margin, WORLD.width - margin);
    const y = range(rng, margin, WORLD.height - margin);
    if (!clearOf(x, y, 30)) continue;
    world.fibers.push({ x, y, size: range(rng, 0.85, 1.25), amount: 2 });
  }
  for (let i = 0; i < 70; i++) {
    world.embers.push({ x: range(rng, 0, WORLD.width), y: range(rng, 0, WORLD.height), speed: range(rng, 12, 34), phase: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 46; i++) {
    world.fireflies.push({ x: range(rng, 0, WORLD.width), y: range(rng, 0, WORLD.height), phase: rng() * Math.PI * 2, speed: range(rng, 8, 22) });
  }
  return world;
}

/** 0 at dawn, 1 at noon, back toward 0 at dusk; night stays dark. */
export function daylight(world) {
  const t = world.time;
  if (t < DAYLIGHT_END) return 0.25 + 0.75 * Math.sin((Math.PI * t) / DAY_LENGTH);
  if (t < NIGHT_START) {
    const k = (t - DAYLIGHT_END) / (NIGHT_START - DAYLIGHT_END);
    return 0.25 * (1 - k);
  }
  return 0;
}

export function isNight(world) {
  return world.time >= NIGHT_START || world.time < 0;
}

export function isDusk(world) {
  return world.time >= DAYLIGHT_END && world.time < NIGHT_START;
}

export function timeLabel(world) {
  if (isNight(world)) return 'Night';
  if (isDusk(world)) return 'Dusk';
  if (world.time < DAY_LENGTH * 0.25) return 'Morning';
  if (world.time < DAY_LENGTH * 0.6) return 'Midday';
  return 'Afternoon';
}

export function nearestOf(list, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const item of list) {
    const dx = item.x - x;
    const dy = item.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      best = item;
      bestDistance = distance;
    }
  }
  return best;
}

export function removeFrom(list, item) {
  const index = list.indexOf(item);
  if (index >= 0) list.splice(index, 1);
}
