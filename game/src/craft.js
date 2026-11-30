// Crafting, as the player sees it: the five recipes, what each one costs, and
// whether the gathered stock covers it. The actual building lives in player.js;
// this module is the menu's source of truth.

import { RECIPES, BEACON_DAY } from './config.js';

export function recipeList() {
  return Object.entries(RECIPES).map(([kind, recipe]) => ({ kind, ...recipe }));
}

export function canAfford(player, recipe) {
  const inv = player.inventory;
  return inv.wood >= recipe.wood && inv.stone >= recipe.stone && inv.fiber >= recipe.fiber;
}

export function recipeStatus(player, world, recipe) {
  if (recipe.kind === 'beacon' && world.day < BEACON_DAY) return `Day ${BEACON_DAY}`;
  if (recipe.kind === 'torch' && player.hasTorch) return 'Owned';
  if (recipe.kind === 'spear' && player.hasSpear) return 'Owned';
  if (recipe.kind === 'beacon' && world.structures.some((s) => s.kind === 'beacon')) return 'Raised';
  return canAfford(player, recipe) ? 'Ready' : 'Need more';
}

export function costText(recipe) {
  const parts = [];
  if (recipe.wood) parts.push(`${recipe.wood} wood`);
  if (recipe.stone) parts.push(`${recipe.stone} stone`);
  if (recipe.fiber) parts.push(`${recipe.fiber} fiber`);
  return parts.join(' + ');
}
