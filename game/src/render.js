// Everything the player sees: the vale, its creatures and structures, the
// day-night light, and the HUD. One canvas, drawn in layers: ground, water,
// plants, structures, creatures, weather, light, then interface.

import { VIEW, WORLD, PALETTE, FONT, PLAYER, WOLF } from './config.js';
import { daylight, isNight, isDusk, timeLabel } from './world.js';
import { recipeList, recipeStatus, costText } from './craft.js';

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, fraction, color) {
  ctx.fillStyle = PALETTE.barBack;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (fraction > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * fraction), h - 4, (h - 4) / 2);
    ctx.fill();
  }
}

function drawTree(ctx, tree, light) {
  const s = tree.size;
  const sway = Math.sin(light * 0.7 + tree.sway) * 2 * s;
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(tree.x - 4 * s, tree.y - 6 * s, 8 * s, 22 * s);
  ctx.fillStyle = PALETTE.pineDark;
  ctx.beginPath();
  ctx.moveTo(tree.x + sway - 30 * s, tree.y + 2 * s);
  ctx.lineTo(tree.x + sway, tree.y - 58 * s);
  ctx.lineTo(tree.x + sway + 30 * s, tree.y + 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pine;
  ctx.beginPath();
  ctx.moveTo(tree.x + sway - 22 * s, tree.y - 14 * s);
  ctx.lineTo(tree.x + sway, tree.y - 66 * s);
  ctx.lineTo(tree.x + sway + 22 * s, tree.y - 14 * s);
  ctx.closePath();
  ctx.fill();
  if (tree.hits < 3) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = `bold ${13 * s}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - tree.hits), tree.x, tree.y - 70 * s);
  }
}

function drawRock(ctx, rock) {
  const s = rock.size;
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.ellipse(rock.x, rock.y + 4 * s, 26 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.ellipse(rock.x - 3 * s, rock.y - 2 * s, 22 * s, 14 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(rock.x - 8 * s, rock.y - 7 * s, 8 * s, 4 * s, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (rock.hits < 3) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${12 * s}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - rock.hits), rock.x, rock.y - 22 * s);
  }
}

function drawBush(ctx, bush, time) {
  const s = bush.size;
  ctx.fillStyle = '#3f7a35';
  ctx.beginPath();
  ctx.arc(bush.x, bush.y, 20 * s, 0, Math.PI * 2);
  ctx.arc(bush.x + 14 * s, bush.y + 4 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(bush.x - 14 * s, bush.y + 4 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  if (bush.berries > 0) {
    ctx.fillStyle = PALETTE.berry;
    const spots = [[-8, -6], [6, -8], [12, 4], [-12, 4], [0, 6]];
    for (let i = 0; i < bush.berries; i++) {
      const spot = spots[i];
      ctx.beginPath();
      ctx.arc(bush.x + spot[0] * s, bush.y + spot[1] * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFiber(ctx, fiber) {
  const s = fiber.size;
  ctx.strokeStyle = PALETTE.fiber;
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(fiber.x + i * 5 * s, fiber.y + 8 * s);
    ctx.quadraticCurveTo(fiber.x + i * 7 * s, fiber.y - 8 * s, fiber.x + i * 9 * s, fiber.y - 16 * s);
    ctx.stroke();
  }
}

function drawPond(ctx, pond, night) {
  ctx.fillStyle = night ? PALETTE.waterNight : PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.radius, pond.radius * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - pond.radius * 0.25, pond.y - pond.radius * 0.12, pond.radius * 0.5, pond.radius * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCampfire(ctx, structure, time) {
  const flicker = 1 + Math.sin(time * 9 + structure.x) * 0.12;
  ctx.fillStyle = PALETTE.rockDark;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(structure.x + Math.cos(angle) * 20, structure.y + Math.sin(angle) * 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(structure.x - 14, structure.y - 4, 28, 6);
  ctx.fillRect(structure.x - 12, structure.y + 2, 24, 5);
  ctx.fillStyle = PALETTE.fireEdge;
  ctx.beginPath();
  ctx.moveTo(structure.x - 12, structure.y);
  ctx.quadraticCurveTo(structure.x - 8, structure.y - 26 * flicker, structure.x, structure.y - 34 * flicker);
  ctx.quadraticCurveTo(structure.x + 8, structure.y - 26 * flicker, structure.x + 12, structure.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireMid;
  ctx.beginPath();
  ctx.moveTo(structure.x - 7, structure.y);
  ctx.quadraticCurveTo(structure.x - 4, structure.y - 18 * flicker, structure.x, structure.y - 24 * flicker);
  ctx.quadraticCurveTo(structure.x + 4, structure.y - 18 * flicker, structure.x + 7, structure.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.arc(structure.x, structure.y - 6, 5 * flicker, 0, Math.PI * 2);
  ctx.fill();
}

function drawShelter(ctx, structure) {
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(structure.x - 34, structure.y + 14);
  ctx.lineTo(structure.x, structure.y - 30);
  ctx.lineTo(structure.x + 34, structure.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4326';
  ctx.beginPath();
  ctx.moveTo(structure.x - 22, structure.y + 14);
  ctx.lineTo(structure.x, structure.y - 16);
  ctx.lineTo(structure.x + 22, structure.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f2d18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(structure.x - 34, structure.y + 14);
  ctx.lineTo(structure.x, structure.y - 30);
  ctx.lineTo(structure.x + 34, structure.y + 14);
  ctx.stroke();
}

function drawBeacon(ctx, structure, time) {
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(structure.x - 26, structure.y - 6, 52, 10);
  ctx.fillRect(structure.x - 20, structure.y - 16, 40, 10);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(structure.x - 4, structure.y - 64, 8, 60);
  const flicker = 1 + Math.sin(time * 11) * 0.15;
  ctx.fillStyle = PALETTE.fireEdge;
  ctx.beginPath();
  ctx.moveTo(structure.x - 16, structure.y - 58);
  ctx.quadraticCurveTo(structure.x, structure.y - 96 * flicker, structure.x + 16, structure.y - 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.arc(structure.x, structure.y - 62, 9 * flicker, 0, Math.PI * 2);
  ctx.fill();
  const beam = ctx.createLinearGradient(structure.x, structure.y - 90, structure.x, structure.y - 320);
  beam.addColorStop(0, 'rgba(255, 210, 110, 0.55)');
  beam.addColorStop(1, 'rgba(255, 210, 110, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(structure.x - 10, structure.y - 88);
  ctx.lineTo(structure.x + 10, structure.y - 88);
  ctx.lineTo(structure.x + 34, structure.y - 320);
  ctx.lineTo(structure.x - 34, structure.y - 320);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(time * 12) * 2 : 0;
  const flash = player.hurtFlash > 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  if (flash) ctx.globalAlpha = 0.55 + Math.sin(time * 30) * 0.3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-16, -6, -8, -12);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(16, -6, 13, 14);
  ctx.quadraticCurveTo(0, 18, -13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.playerHood;
  ctx.beginPath();
  ctx.arc(0, -14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath();
  ctx.arc(player.facing * 3, -13, 6, 0, Math.PI * 2);
  ctx.fill();
  const swing = player.swing > 0 ? Math.sin((player.swing / 0.28) * Math.PI) : 0;
  const armAngle = -0.6 + swing * 1.8;
  ctx.strokeStyle = '#8a6b48';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(player.facing * 8, -2);
  ctx.lineTo(player.facing * 8 + Math.cos(armAngle * player.facing) * 22, -2 + Math.sin(armAngle) * 22);
  ctx.stroke();
  if (player.hasSpear) {
    ctx.strokeStyle = '#c8b28a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.facing * 10, 8);
    ctx.lineTo(player.facing * 10 + Math.cos(armAngle * player.facing) * 34, 8 + Math.sin(armAngle) * 34);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf, time) {
  const run = Math.sin(time * 14 + wolf.x) * 2;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + run * 0.3);
  if (wolf.flash > 0) ctx.globalAlpha = 0.5;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = WOLF.wolfDark;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = WOLF.wolf;
  ctx.beginPath();
  ctx.ellipse(2, -2, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = WOLF.wolf;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(22, -16);
  ctx.lineTo(24, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -9);
  ctx.lineTo(10, -17);
  ctx.lineTo(14, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = WOLF.wolfDark;
  ctx.beginPath();
  ctx.moveTo(22, -2);
  ctx.lineTo(34, -8);
  ctx.lineTo(32, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = WOLF.wolfEye;
  ctx.beginPath();
  ctx.arc(16, -6, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW.width;
lightCanvas.height = VIEW.height;
const lightCtx = lightCanvas.getContext('2d');

function drawLight(ctx, camera, world, player, time) {
  const light = daylight(world);
  if (light > 0.55) return;
  const darkness = isNight(world) ? 0.62 : 0.62 * (1 - light / 0.55);
  // Paint the darkness on its own canvas and punch the light holes there:
  // punching them on the main canvas would erase the world underneath.
  lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.fillStyle = `rgba(8, 12, 34, ${darkness})`;
  lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const structure of world.structures) {
    if (structure.kind === 'campfire') holes.push([structure.x, structure.y - 8, 170 + Math.sin(time * 8) * 10]);
    if (structure.kind === 'beacon') holes.push([structure.x, structure.y - 40, 260]);
  }
  holes.push([player.x, player.y, player.hasTorch && player.torchLit ? 210 : 110]);
  for (const [x, y, radius] of holes) {
    const sx = x - camera.x;
    const sy = y - camera.y;
    const gradient = lightCtx.createRadialGradient(sx, sy, 10, sx, sy, radius);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = gradient;
    lightCtx.beginPath();
    lightCtx.arc(sx, sy, radius, 0, Math.PI * 2);
    lightCtx.fill();
  }
  lightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, camera.x, camera.y);
}

function drawHud(ctx, game) {
  const { world, player } = game;
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, 10, 560, 86, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Day ${world.day} — ${timeLabel(world)}`, 26, 38);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(game.objective, 26, 60);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('Health', 26, 82);
  drawBar(ctx, 88, 70, 150, 14, player.health / PLAYER.maxHealth, PALETTE.barHealth);
  ctx.fillText('Hunger', 258, 82);
  drawBar(ctx, 322, 70, 150, 14, player.hunger / PLAYER.maxHunger, PALETTE.barHunger);

  const gearRows = (player.hasTorch || player.hasSpear) ? 20 : 0;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, VIEW.width - 252, 10, 240, 86 + gearRows, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('Pack', VIEW.width - 236, 34);
  ctx.font = `15px ${FONT}`;
  const inv = player.inventory;
  ctx.fillText(`🪵 Wood ${inv.wood}`, VIEW.width - 236, 56);
  ctx.fillText(`🪨 Stone ${inv.stone}`, VIEW.width - 136, 56);
  ctx.fillText(`🌿 Fiber ${inv.fiber}`, VIEW.width - 236, 78);
  ctx.fillText(`🫐 Food ${inv.food}`, VIEW.width - 136, 78);
  if (player.hasTorch) ctx.fillText('🔥 Torch', VIEW.width - 236, 96);
  if (player.hasSpear) ctx.fillText('🗡 Spear', VIEW.width - 136, 96);

  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, VIEW.height - 134, 330, 122, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('Craft  (press a number)', 26, VIEW.height - 110);
  ctx.font = `13px ${FONT}`;
  recipeList().forEach((recipe, i) => {
    const status = recipeStatus(player, world, recipe);
    ctx.fillStyle = status === 'Ready' ? '#cfe8a8' : PALETTE.hudMuted;
    ctx.fillText(`${recipe.key} ${recipe.name} — ${costText(recipe)}  [${status}]`, 26, VIEW.height - 90 + i * 16);
  });

  if (game.message) {
    ctx.fillStyle = PALETTE.hudPanel;
    const width = Math.min(720, ctx.measureText(game.message).width + 36);
    roundRect(ctx, (VIEW.width - width) / 2, VIEW.height - 44, width, 32, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW.width / 2, VIEW.height - 22);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ead8';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('ASHENVALE', VIEW.width / 2, 220);
  ctx.font = `26px ${FONT}`;
  ctx.fillStyle = '#e8b13c';
  ctx.fillText('Survive the Ember Wilds', VIEW.width / 2, 262);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#d8d2ba';
  ctx.fillText('Gather wood, stone, fiber and food. Craft a campfire, a shelter, a torch, a spear.', VIEW.width / 2, 330);
  ctx.fillText('On day five, raise the Signal Beacon — and live through the last night to be rescued at dawn.', VIEW.width / 2, 358);
  ctx.fillText('WASD / arrows to move · mouse or Space to chop, gather and fight · E to gather · F to eat', VIEW.width / 2, 408);
  ctx.fillText('1–5 to craft · M to mute · R to restart', VIEW.width / 2, 436);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#cfe8a8';
  ctx.fillText(game.started ? 'Press Enter to return to the vale' : 'Press Enter to begin', VIEW.width / 2, 500);
  ctx.restore();
}

function drawEnd(ctx, game) {
  ctx.save();
  ctx.fillStyle = game.phase === 'won' ? 'rgba(255, 196, 110, 0.28)' : 'rgba(10, 10, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (game.phase === 'won') {
    ctx.fillStyle = '#fff3d0';
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText('RESCUED AT DAWN', VIEW.width / 2, 300);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = '#3a2c14';
    ctx.fillText('The beacon burned through the last night. A boat waits on the far shore.', VIEW.width / 2, 348);
    ctx.fillText(`You survived ${game.world.day} days in the Ember Wilds.`, VIEW.width / 2, 382);
  } else {
    ctx.fillStyle = '#f2ead8';
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText('THE VALE CLAIMS YOU', VIEW.width / 2, 300);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = '#d8d2ba';
    ctx.fillText('Your strength gave out among the pines. The ember wilds keep their own.', VIEW.width / 2, 348);
    ctx.fillText(`You survived ${game.world.day - 1} days.`, VIEW.width / 2, 382);
  }
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#cfe8a8';
  ctx.fillText('Press R to try again', VIEW.width / 2, 450);
  ctx.restore();
}

export function render(ctx, game) {
  const { world, player, camera, time } = game;
  const light = daylight(world);
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const skyMix = 1 - light;
  ctx.fillStyle = light > 0.6 ? PALETTE.grassDay : PALETTE.grassNight;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.translate(-camera.x, -camera.y);

  for (let gx = Math.floor(camera.x / 160) - 1; gx < (camera.x + VIEW.width) / 160 + 1; gx++) {
    for (let gy = Math.floor(camera.y / 160) - 1; gy < (camera.y + VIEW.height) / 160 + 1; gy++) {
      if ((gx * 7 + gy * 13) % 5 === 0) {
        ctx.fillStyle = PALETTE.grassPatch;
        ctx.beginPath();
        ctx.ellipse(gx * 160 + 80, gy * 160 + 90, 46, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);

  for (const pond of world.ponds) drawPond(ctx, pond, isNight(world));
  for (const stump of world.stumps) {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.beginPath();
    ctx.ellipse(stump.x, stump.y, 14 * stump.size, 8 * stump.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const fiber of world.fibers) drawFiber(ctx, fiber);
  for (const bush of world.bushes) drawBush(ctx, bush, time);

  const drawables = [];
  for (const tree of world.trees) drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, time) });
  for (const rock of world.rocks) drawables.push({ y: rock.y, draw: () => drawRock(ctx, rock) });
  for (const structure of world.structures) {
    drawables.push({
      y: structure.y,
      draw: () => {
        if (structure.kind === 'campfire') drawCampfire(ctx, structure, time);
        if (structure.kind === 'shelter') drawShelter(ctx, structure);
        if (structure.kind === 'beacon') drawBeacon(ctx, structure, time);
      },
    });
  }
  for (const wolf of world.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();

  if (isNight(world)) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (const fly of world.fireflies) {
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.4 + fly.phase));
      ctx.globalAlpha = glow * 0.8;
      ctx.beginPath();
      ctx.arc(fly.x + Math.sin(time * fly.speed * 0.1 + fly.phase) * 18, fly.y + Math.cos(time * fly.speed * 0.07 + fly.phase) * 12, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(255, 150, 60, 0.5)';
  for (const ember of world.embers) {
    const drift = (time * ember.speed + ember.phase * 40) % 240;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 3 + ember.phase);
    ctx.fillRect(ember.x, ember.y - drift, 2, 2);
  }
  ctx.globalAlpha = 1;

  if (isDusk(world)) {
    ctx.fillStyle = 'rgba(255, 120, 50, 0.10)';
    ctx.fillRect(camera.x, camera.y, VIEW.width, VIEW.height);
  }
  drawLight(ctx, camera, world, player, time);
  ctx.restore();

  if (game.phase === 'playing' || game.phase === 'paused') drawHud(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'won' || game.phase === 'lost') drawEnd(ctx, game);
  if (game.phase === 'paused') {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 16, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#f2ead8';
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.restore();
  }
}
