// The survivor: movement, the axe swing, gathering, eating and crafting. The
// player holds no world state of its own beyond position and inventory; the
// world module owns trees, rocks and structures.

import { PLAYER, TREE, ROCK, BUSH, FIBER_PLANT, RECIPES, BEACON_DAY, WORLD } from './config.js';
import { nearestOf, removeFrom } from './world.js';
import { sounds } from './audio.js';

export function makePlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    facing: 1,
    moving: false,
    swing: 0,
    swingTarget: null,
    hurtFlash: 0,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inventory: { wood: 0, stone: 0, fiber: 0, food: 0 },
    hasTorch: false,
    hasSpear: false,
    torchLit: false,
    craftCooldown: 0,
  };
}

export function axeDamage(player) {
  return player.hasSpear ? PLAYER.spearDamage : PLAYER.axeDamage;
}

export function axeRange(player) {
  return player.hasSpear ? PLAYER.spearRange : PLAYER.chopRange;
}

function clampToWorld(player) {
  const margin = 30;
  player.x = Math.max(margin, Math.min(WORLD.width - margin, player.x));
  player.y = Math.max(margin, Math.min(WORLD.height - margin, player.y));
}

function gatherAt(player, world, message) {
  const nearBush = nearestOf(world.bushes, player.x, player.y, 78);
  if (nearBush) {
    const taken = Math.min(BUSH.berries, nearBush.berries);
    nearBush.berries -= taken;
    if (nearBush.berries <= 0) removeFrom(world.bushes, nearBush);
    player.inventory.food += taken;
    sounds.pickup();
    message(`Gathered ${taken} berries.`);
    return true;
  }
  const nearFiber = nearestOf(world.fibers, player.x, player.y, 78);
  if (nearFiber) {
    player.inventory.fiber += FIBER_PLANT.fiber;
    removeFrom(world.fibers, nearFiber);
    sounds.pickup();
    message(`Gathered ${FIBER_PLANT.fiber} fiber.`);
    return true;
  }
  return false;
}

export function swingAxe(player, world, message) {
  if (player.swing > 0) return;
  player.swing = 0.28;
  const range = axeRange(player);
  const reachX = player.x + player.facing * range * 0.6;
  const reachY = player.y;

  const wolf = nearestOf(world.wolves, reachX, reachY, range);
  if (wolf) {
    wolf.health -= axeDamage(player);
    wolf.flash = 0.18;
    wolf.x += player.facing * 14;
    sounds.hit();
    if (wolf.health <= 0) {
      removeFrom(world.wolves, wolf);
      player.inventory.food += 2;
      sounds.wolfDie();
      message('Wolf driven off. Salvaged 2 meat.');
    } else {
      message(player.hasSpear ? 'Spear thrust!' : 'Axe hit!');
    }
    return;
  }
  const tree = nearestOf(world.trees, player.x, player.y, range + 26);
  if (tree) {
    tree.hits -= 1;
    sounds.chop();
    if (tree.hits <= 0) {
      removeFrom(world.trees, tree);
      world.stumps.push({ x: tree.x, y: tree.y, size: tree.size });
      player.inventory.wood += TREE.wood;
      sounds.treeFall();
      message(`Chopped a pine. +${TREE.wood} wood.`);
    }
    return;
  }
  const rock = nearestOf(world.rocks, player.x, player.y, range + 22);
  if (rock) {
    rock.hits -= 1;
    sounds.chop();
    if (rock.hits <= 0) {
      removeFrom(world.rocks, rock);
      player.inventory.stone += ROCK.stone;
      sounds.pickup();
      message(`Broke a boulder. +${ROCK.stone} stone.`);
    }
    return;
  }
  sounds.chop();
}

export function eatFood(player, message) {
  if (player.inventory.food <= 0) {
    sounds.denied();
    message('No food to eat. Gather berries from the bushes.');
    return;
  }
  player.inventory.food -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 30);
  player.health = Math.min(PLAYER.maxHealth, player.health + 6);
  sounds.eat();
  message('Ate berries. Hunger restored.');
}

export function tryCraft(player, world, kind, message) {
  const recipe = RECIPES[kind];
  if (!recipe) return false;
  if (kind === 'beacon' && world.day < BEACON_DAY) {
    sounds.denied();
    message(`The beacon can only be raised on day ${BEACON_DAY}. Gather and prepare until then.`);
    return false;
  }
  if (kind === 'beacon' && world.structures.some((s) => s.kind === 'beacon')) {
    sounds.denied();
    message('The beacon already stands. Hold out until dawn.');
    return false;
  }
  if (kind === 'torch' && player.hasTorch) {
    sounds.denied();
    message('You already carry a torch.');
    return false;
  }
  if (kind === 'spear' && player.hasSpear) {
    sounds.denied();
    message('You already carry a spear.');
    return false;
  }
  const inv = player.inventory;
  if (inv.wood < recipe.wood || inv.stone < recipe.stone || inv.fiber < recipe.fiber) {
    sounds.denied();
    message(`Not enough to craft a ${recipe.name}: needs ${recipe.wood} wood, ${recipe.stone} stone, ${recipe.fiber} fiber.`);
    return false;
  }
  inv.wood -= recipe.wood;
  inv.stone -= recipe.stone;
  inv.fiber -= recipe.fiber;
  if (kind === 'torch') {
    player.hasTorch = true;
    player.torchLit = true;
    sounds.craft();
    message('Crafted a torch. The dark feels less hungry now.');
    return true;
  }
  if (kind === 'spear') {
    player.hasSpear = true;
    sounds.craft();
    message('Crafted a spear. Wolves will regret the visit.');
    return true;
  }
  const spot = { x: player.x + player.facing * 46, y: player.y + 30 };
  const structure = { kind, x: spot.x, y: spot.y, lit: kind !== 'shelter', age: 0 };
  world.structures.push(structure);
  if (kind === 'campfire') sounds.fireIgnite();
  else if (kind === 'beacon') sounds.beacon();
  else sounds.craft();
  message(kind === 'beacon'
    ? 'The Signal Beacon stands and burns. Survive the last night — rescue comes at dawn.'
    : `Built a ${recipe.name}.`);
  return true;
}

export function updatePlayer(player, world, input, dt, message) {
  const vector = { x: 0, y: 0 };
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) vector.x -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) vector.x += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) vector.y -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) vector.y += 1;
  const length = Math.hypot(vector.x, vector.y);
  player.moving = length > 0;
  if (length > 0) {
    player.x += (vector.x / length) * PLAYER.speed * dt;
    player.y += (vector.y / length) * PLAYER.speed * dt;
    if (Math.abs(vector.x) > 0.1) player.facing = vector.x > 0 ? 1 : -1;
  }
  clampToWorld(player);

  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.craftCooldown > 0) player.craftCooldown -= dt;

  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - PLAYER.starveDamage * dt);
  }
  const nearFire = world.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 150);
  const nearShelter = world.structures.some((s) => s.kind === 'shelter' && Math.hypot(s.x - player.x, s.y - player.y) < 150);
  if (nearFire) player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healNearFire * dt);
  if (nearShelter) player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healNearShelter * dt);
  if (nearFire && player.hunger < PLAYER.maxHunger) player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 0.5 * dt);
}

export function nearStructure(world, player, kind, radius) {
  return world.structures.find((s) => s.kind === kind && Math.hypot(s.x - player.x, s.y - player.y) < radius) ?? null;
}
