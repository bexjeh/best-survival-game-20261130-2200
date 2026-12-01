// Tidehollow Beacon — the keeper: smooth movement with acceleration and
// deceleration, interaction, torch swings and eating. Feel first: no
// instant starts or stops, every action answers at once.

import {
  ACCEL, FRICTION, PALETTE, PLAYER_RADIUS, RUN_SPEED, WALK_SPEED, WORLD_W, WORLD_H,
} from './config.js';
import { setMessage } from './state.js';
import { clampToLand } from './world.js';
import { moveVector, wasPressed } from './input.js';

export function makePlayer() {
  return {
    x: 960, y: 760, // spawn beside the pulsing driftwood log
    vx: 0, vy: 0,
    face: 1, // -1 left, 1 right
    moving: false,
    running: false,
    working: false,
    bob: 0, // walk-cycle phase for the squash-and-stretch
    eatCooldown: 0,
  };
}

export function updatePlayer(player, input, dt, state, nodes, sfx, particles, wisps) {
  // While the workbench panel is open the keeper stands still and crafts.
  const vec = state.craftOpen ? { x: 0, y: 0 } : moveVector(input);
  const run = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  const top = run ? RUN_SPEED : WALK_SPEED;

  // Ease in: accelerate toward the wanted velocity; ease out: friction
  // bleeds speed when no key is held, so stops glide instead of snapping.
  if (vec.x !== 0 || vec.y !== 0) {
    player.vx += vec.x * ACCEL * dt;
    player.vy += vec.y * ACCEL * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > top) {
      player.vx = (player.vx / speed) * top;
      player.vy = (player.vy / speed) * top;
    }
    player.moving = true;
    player.running = run;
    if (vec.x !== 0) player.face = vec.x > 0 ? 1 : -1;
  } else {
    const speed = Math.hypot(player.vx, player.vy);
    const drop = FRICTION * dt;
    if (speed <= drop) { player.vx = 0; player.vy = 0; }
    else { player.vx -= (player.vx / speed) * drop; player.vy -= (player.vy / speed) * drop; }
    player.moving = false;
    player.running = false;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const clamped = clampToLand(player.x, player.y, PLAYER_RADIUS);
  player.x = Math.max(40, Math.min(WORLD_W - 40, clamped.x));
  player.y = Math.max(40, Math.min(WORLD_H - 40, clamped.y));

  if (player.moving) {
    player.bob += dt * (run ? 13 : 9);
    if (Math.random() < dt * 6) {
      particles.dust(player.x, player.y + 14, player.running ? 2 : 1);
    }
  } else {
    player.bob *= 0.9;
  }
  player.working = state.gatherTarget !== null;
  if (player.eatCooldown > 0) player.eatCooldown -= dt;

  // Torch swing on mouse click: a wide arc that scatters nearby wisps.
  if (input.mousePressed && state.torchLit && state.swing <= 0) {
    state.swing = 0.32;
    state.swingAngle = Math.atan2(input.mouseY - 360, input.mouseX - 640);
    state.stats.swings += 1;
    swingHit(player, state, wisps, particles, sfx);
    sfx.swoosh();
  }
  if (state.swing > 0) state.swing -= dt;

  // Eat berries with Q, fish with R — a small instant restore, with a
  // cooldown so it cannot be spammed.
  if (wasPressed(input, 'KeyQ') && player.eatCooldown <= 0) {
    if (state.inventory.berries > 0) {
      state.inventory.berries -= 1;
      state.hunger = Math.min(100, state.hunger + 12);
      player.eatCooldown = 0.6;
      particles.popText(player.x, player.y - 40, '+12 hunger');
      sfx.blip(520, 0.08);
    } else {
      setMessage(state, 'No berries — gather from a bush (hold E).');
    }
  }
  if (wasPressed(input, 'KeyR') && player.eatCooldown <= 0) {
    if (state.inventory.fish > 0) {
      state.inventory.fish -= 1;
      state.hunger = Math.min(100, state.hunger + 25);
      player.eatCooldown = 0.6;
      particles.popText(player.x, player.y - 40, '+25 hunger');
      sfx.blip(620, 0.08);
    } else {
      setMessage(state, 'No fish — fish at the jetty or set a snare.');
    }
  }
}

function swingHit(player, state, wisps, particles, sfx) {
  const reach = 86;
  let hits = 0;
  for (const w of wisps) {
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (d < reach) {
      // A swing shoves the wisp away and frays it; two swings disperse it.
      const a = Math.atan2(w.y - player.y, w.x - player.x);
      w.x += Math.cos(a) * 90;
      w.y += Math.sin(a) * 90;
      w.hp -= 1;
      w.stagger = 0.5;
      hits += 1;
      particles.burst(w.x, w.y, 10, '#cfe8e2', 110);
    }
  }
  if (hits > 0) {
    state.shake = Math.max(state.shake, 5);
    sfx.disperse();
  }
}

export function drawPlayer(ctx, player, state, time) {
  // The keeper is the hero of every screenshot: drawn a third larger
  // than the old art so the character reads at thumbnail scale, while the
  // collision radius stays 17 so movement and touch ranges are unchanged.
  const KEEPER_SCALE = 1.35;
  const squash = player.moving ? Math.sin(player.bob) * 0.08 : 0;
  const bobY = player.moving ? Math.abs(Math.sin(player.bob)) * -3 : Math.sin(time * 2) * 1.2;
  const x = player.x;
  const y = player.y + bobY;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(KEEPER_SCALE, KEEPER_SCALE);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16 - bobY, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body with a squash-and-stretch lean into movement.
  ctx.scale(1 + squash, 1 - squash);
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-15, -6, -8, -12);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(15, -6, 13, 14);
  ctx.closePath();
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#2c4a5e';
  ctx.fillRect(-13, 2, 26, 4);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(player.face * 8 - 5, 0, 10, 8);
  // Head and hood.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.arc(0, -22, 11, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(0, -30);
  ctx.closePath();
  ctx.fill();
  // Eyes look toward the facing direction.
  ctx.fillStyle = '#1c2b33';
  ctx.beginPath();
  ctx.arc(player.face * 3.5 - 2, -20, 1.6, 0, Math.PI * 2);
  ctx.arc(player.face * 3.5 + 3, -20, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Torch in hand when lit, with a flame that flickers.
  if (state.torchLit) {
    const swing = state.swing > 0 ? Math.sin((0.32 - state.swing) / 0.32 * Math.PI) * 1.1 : 0;
    const ang = -0.7 * player.face + swing * player.face;
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10 * player.face, 2);
    ctx.lineTo(22 * player.face, -16);
    ctx.stroke();
    const fl = 8 + Math.sin(time * 11) * 2;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.arc(22 * player.face, -20, fl, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireHot;
    ctx.beginPath();
    ctx.arc(22 * player.face, -20, fl * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
