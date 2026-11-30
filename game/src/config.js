// Ashenvale — tuning numbers, palette and crafting recipes in one place.
// The playfield is a fixed 1280 by 720 logical viewport; the camera pans over
// a larger world, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one full day: daylight, dusk, then night. */
export const DAY_LENGTH = 150;
export const DAYLIGHT_END = 96;
export const NIGHT_START = 108;

/** The story arc: raise the beacon on day five and live through the last night. */
export const BEACON_DAY = 5;
export const FINAL_NIGHT = 5;

export const PLAYER = {
  radius: 16,
  speed: 230,
  chopRange: 74,
  chopDamage: 1,
  axeDamage: 1,
  spearDamage: 3,
  spearRange: 96,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 100 / 240,
  starveDamage: 2.5,
  healNearShelter: 1.6,
  healNearFire: 0.9,
};

export const TREE = { hits: 3, wood: 2 };
export const ROCK = { hits: 3, stone: 2 };
export const BUSH = { berries: 3 };
export const FIBER_PLANT = { fiber: 2 };

export const WOLF = {
  radius: 15,
  speed: 165,
  nightSpeed: 185,
  damage: 9,
  attackCooldown: 1.1,
  health: 4,
  fearOfFire: 190,
  fearOfTorch: 130,
};

export const RECIPES = {
  campfire: { name: 'Campfire', wood: 5, stone: 3, fiber: 0, key: '1', blurb: 'Warmth and light. Wolves keep their distance.' },
  shelter: { name: 'Shelter', wood: 8, stone: 0, fiber: 4, key: '2', blurb: 'A lean-to of boughs. Rest here to mend wounds.' },
  torch: { name: 'Torch', wood: 2, stone: 0, fiber: 1, key: '3', blurb: 'Carried light. Wolves think twice.' },
  spear: { name: 'Spear', wood: 3, stone: 2, fiber: 0, key: '4', blurb: 'A sharpened shaft. Three times the bite of the axe.' },
  beacon: { name: 'Signal Beacon', wood: 15, stone: 8, fiber: 6, key: '5', blurb: 'Raise it on day five. Its flame calls the rescue boat.' },
};

export const PALETTE = {
  grassDay: '#5d8a4a',
  grassNight: '#2c4630',
  grassPatch: '#527d41',
  dirt: '#8a6b48',
  water: '#3f7ea6',
  waterNight: '#1f4a63',
  treeTrunk: '#6b4a2f',
  pine: '#2e6b34',
  pineDark: '#245a2c',
  pineSnow: '#7fae8a',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f6d',
  fiber: '#b8c25a',
  playerCloak: '#b8452e',
  playerHood: '#8f341f',
  playerSkin: '#e8c39a',
  wolf: '#7d7f88',
  wolfDark: '#5c5e66',
  wolfEye: '#e8b13c',
  fireCore: '#ffcf5c',
  fireMid: '#f07f2e',
  fireEdge: '#c93a1e',
  hudPanel: 'rgba(16, 20, 16, 0.72)',
  hudText: '#f2ead8',
  hudMuted: '#b9b39a',
  barHealth: '#d84a3a',
  barHunger: '#e8a13c',
  barBack: 'rgba(0, 0, 0, 0.55)',
  nightOverlay: 'rgba(8, 12, 34, 0.62)',
  dawnTint: 'rgba(255, 170, 90, 0.14)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'ashenvale.best';
