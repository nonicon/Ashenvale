[![Ashenvale](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/nonicon/Ashenvale/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/nonicon/Ashenvale/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

# Ashenvale — Survive the Ember Wilds

A complete original top-down 2D survival game in plain static files. You wake
in a wild vale with nothing but a hand axe. Gather wood, stone, fiber and food;
craft a campfire, a shelter, a torch and a spear; on day five, raise the Signal
Beacon and live through the last night to be rescued at dawn.

## How to play

- **Move:** WASD or arrow keys
- **Chop, gather and fight:** mouse click or Space (aim with the mouse)
- **Gather berries and fiber:** E
- **Eat:** F
- **Craft:** 1 campfire, 2 shelter, 3 torch, 4 spear, 5 Signal Beacon
- **Torch on/off:** T · **Mute:** M · **Pause:** P · **Restart:** R

## The loop

Days run about two and a half minutes: daylight for gathering and building,
dusk as a warning, then night, when grey wolves prowl the vale. Hunger drains
steadily and eats into health when empty; berries restore it. A campfire's
light keeps wolves at bay and slowly mends you, a shelter mends you faster,
and a torch widens your circle of safety. The beacon can only be raised on
day five — build it, then hold the last night until dawn brings the rescue
boat.

## Run it

No build step, no network requests, no libraries. Serve `game/` with any
static server and open `index.html` in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

All sound is synthesised live with the Web Audio API. Screenshots in
`screenshots/` are real renders of the game's own code.

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — game loop and state machine
- `game/src/config.js` — tuning, palette and recipes
- `game/src/world.js` — world generation and the day/night clock
- `game/src/player.js` — movement, axe, gathering and crafting
- `game/src/enemies.js` — wolf behaviour
- `game/src/craft.js` — the crafting menu's source of truth
- `game/src/render.js` — canvas drawing, light and HUD
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic staged scenes for screenshots
- `main.ts` — the make.fun entry program (copies `game/` and `screenshots/`,
  writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed.
