// Tidehollow Beacon — rendering: draws the world, the keeper, wisps and
// nodes in camera space, then the light-and-dark pass, then the HUD in
// screen space. The camera lerps after the keeper, never snaps.

import { BEACON, BENCH, DAY_LENGTH, PALETTE, VIEW_W, VIEW_H } from './config.js';
import { drawWorld } from './world.js';
import { drawNodes } from './nodes.js';
import { drawPlayer } from './player.js';
import { drawWisps } from './wisps.js';
import { drawHud } from './hud.js';
import { drawCraftPanel } from './crafting.js';
import { drawMist, drawRain, drawParticles } from './weather.js';
import { lightRadius } from './state.js';
import { darkness } from './fire.js';

export function makeCamera() {
  return { x: 280, y: 380 };
}

// The night-darkness layer is built on an offscreen canvas: the dark is
// filled there and the light holes are punched out of it, then the whole
// layer is drawn over the world. Punching holes straight on the main
// canvas would erase the world itself (destination-out clears to
// transparent, and the page behind the canvas is dark).
const lightLayer = document.createElement('canvas');
lightLayer.width = VIEW_W;
lightLayer.height = VIEW_H;
const lightCtx = lightLayer.getContext('2d');

export function updateCamera(cam, player, input, dt) {
  // Look slightly toward the mouse so danger arrives on screen first.
  const lookX = (input.mouseX - 640) * 0.12;
  const lookY = (input.mouseY - 360) * 0.12;
  const tx = player.x - VIEW_W / 2 + lookX;
  const ty = player.y - VIEW_H / 2 + lookY;
  const k = 1 - Math.pow(0.0015, dt); // smooth exponential lerp
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = Math.max(-60, Math.min(1760 - VIEW_W + 60, cam.x));
  cam.y = Math.max(-60, Math.min(1240 - VIEW_H + 60, cam.y));
}

export function render(ctx, game) {
  const { state, player, wisps, nodes, particles, weather, cam, time } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const camS = { x: cam.x + shakeX, y: cam.y + shakeY };

  drawWorld(ctx, camS, state, time);
  // Everything below draws in world coordinates: one shared camera
  // translation, so nodes, walls, keeper and wisps all sit on the same
  // ground the terrain drew (earlier builds drew them in screen space).
  ctx.save();
  ctx.translate(-camS.x, -camS.y);
  drawNodes(ctx, nodes, time);
  drawGatherRing(ctx, state);
  drawPalisades(ctx, state);
  drawPlayer(ctx, player, state, time);
  drawWisps(ctx, wisps, time, player, camS);
  ctx.restore();
  drawParticles(ctx, particles, camS);
  drawMist(ctx, weather, camS, darkness(state));
  if (state.mode === 'won' && state.day >= 6) drawBoat(ctx, state, camS, time);

  // Night darkness with a hole of light around the fire and the torch,
  // built on the offscreen layer so the world survives under it.
  const dark = darkness(state);
  if (dark > 0.02) {
    lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = `rgba(6, 12, 26, ${dark * 0.82})`;
    lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'destination-out';
    const fx = BEACON.x - camS.x, fy = BEACON.y - camS.y - 50;
    // The light hole was capped too hard in R3 (min(*1.15, 330) with a
    // steep falloff) and the night shot turned into a dark blob. R5
    // restores most of R2's reach — min(*1.45, 460) with R2's gentler
    // 0.6-stop falloff — so dusk and night stay dark at the edges but
    // the beacon, keeper and wisps read clearly at thumbnail scale.
    const fr = Math.min(lightRadius(state) * 1.45, 460);
    let g = lightCtx.createRadialGradient(fx, fy, 10, fx, fy, fr);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = g;
    lightCtx.beginPath();
    lightCtx.arc(fx, fy, fr, 0, Math.PI * 2);
    lightCtx.fill();
    if (state.torchLit) {
      const px = player.x - camS.x, py = player.y - camS.y - 10;
      g = lightCtx.createRadialGradient(px, py, 5, px, py, 110);
      g.addColorStop(0, 'rgba(0,0,0,0.9)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(px, py, 110, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightLayer, 0, 0);
  }

  // Dusk warmth: a low orange wash while the sun is setting, so dusk
  // reads as dusk on the ground instead of flat daylight. Drawn over the
  // darkened world, under the HUD. Peak 0.20: R2's 0.17 was too faint to
  // tell dusk from day, R3's 0.26 turned the ground murky olive.
  const warm = duskWarmth(state);
  if (warm > 0) {
    ctx.fillStyle = `rgba(255, 110, 40, ${warm})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Dawn gold: a brief pale-gold wash in the first seconds after dawn.
  const dawn = dawnWarmth(state);
  if (dawn > 0) {
    ctx.fillStyle = `rgba(255, 200, 110, ${dawn})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Fire fuel gauge beside the beacon, in world space.
  drawFireGauge(ctx, state, camS);
  drawRain(ctx, weather);
  drawHud(ctx, state, player);
  if (state.craftOpen) drawCraftPanel(ctx, state);
}

function drawGatherRing(ctx, state) {
  // The gather in progress, made visible: a gold ring fills around the
  // node being worked, with a label under it. Before this the player had
  // no progress feedback at all while holding E.
  const t = state.gatherTarget;
  if (!t || state.gatherProgress <= 0.02) return;
  const p = state.gatherProgress;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(10, 22, 24, 0.65)';
  ctx.beginPath();
  ctx.arc(t.x, t.y, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffe08a';
  ctx.beginPath();
  ctx.arc(t.x, t.y, 44, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(10, 22, 24, 0.85)';
  ctx.strokeText('GATHERING…', t.x, t.y + 56);
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('GATHERING…', t.x, t.y + 56);
  ctx.restore();
}

function duskWarmth(state) {
  // Warmth of the dusk wash: rises as the sun sets, fades after dark.
  const t = state.cycleT;
  if (t < DAY_LENGTH - 20 || t > DAY_LENGTH + 12) return 0;
  if (t < DAY_LENGTH) return ((t - (DAY_LENGTH - 20)) / 20) * 0.20;
  return 0.20 * (1 - (t - DAY_LENGTH) / 12);
}

function dawnWarmth(state) {
  // Pale gold just after dawn; gone by mid-morning.
  const t = state.cycleT;
  if (t > 12) return 0;
  return 0.1 * (1 - t / 12);
}

function drawPalisades(ctx, state) {
  if (state.walls <= 0) return;
  // A ring of tall staked logs around the beacon tower: each wall built
  // adds stakes, so a built wall reads as a wall, not a few toothpicks.
  // The ring leaves a gate where the workbench stands, so no stake ever
  // crosses the bench or its label.
  const count = 8 + state.walls * 6;
  const R = 120;
  // A top rail joins the stakes, with the same gate gap.
  const benchAngle = Math.atan2(BENCH.y - BEACON.y, BENCH.x - BEACON.x);
  const gateHalf = 0.38;
  ctx.strokeStyle = 'rgba(107, 79, 48, 0.7)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(BEACON.x, BEACON.y, R, benchAngle + gateHalf, benchAngle + Math.PI * 2 - gateHalf);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    let d = Math.abs(a - benchAngle) % (Math.PI * 2);
    if (d > Math.PI) d = Math.PI * 2 - d;
    if (d < gateHalf) continue; // the gate: no stake through the bench
    const x = BEACON.x + Math.cos(a) * R;
    const y = BEACON.y + Math.sin(a) * R;
    ctx.fillStyle = '#6b4f30';
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 14);
    ctx.lineTo(x - 5, y - 16);
    ctx.lineTo(x, y - 24);
    ctx.lineTo(x + 5, y - 16);
    ctx.lineTo(x + 5, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - 5, y - 14, 10, 24);
  }
}

function drawFireGauge(ctx, state, cam) {
  const x = BEACON.x - cam.x - 44;
  const y = BEACON.y - cam.y - 108;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 22, 24, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, 88, 16, 6);
  ctx.fill();
  ctx.fillStyle = state.fuel > 25 ? '#ff7b2f' : '#e2543e';
  const w = Math.max(0, (86 * state.fuel) / 100);
  if (w > 2) {
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, w, 14, 5);
    ctx.fill();
  }
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('FIRE', x + 44, y - 4);
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('FIRE', x + 44, y - 4);
  ctx.restore();
}

function drawBoat(ctx, state, cam, time) {
  // The rescue boat sailing in from the sea at dawn.
  const x = state.boatX - cam.x;
  const y = 980 - cam.y + Math.sin(time * 1.4) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(70, 0);
  ctx.lineTo(50, 22);
  ctx.lineTo(-50, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-6, -58, 6, 58);
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(0, -12);
  ctx.lineTo(44, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RESCUE BOAT', 0, -66);
  ctx.restore();
}
