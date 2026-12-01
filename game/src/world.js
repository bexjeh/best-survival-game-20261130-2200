// Tidehollow Beacon — the islet itself: terrain, shore, beacon tower,
// workbench, fishing spot and the palisade ring. Hand-shaped, fixed layout
// so every run plays the same ground and the screenshots stage on it.

import { BEACON, BENCH, FISH_SPOT, PALETTE, WORLD_W, WORLD_H } from './config.js';

// A few tufts and stones scattered for texture, placed once at load.
function scatter(seed, count, x0, y0, x1, y1) {
  const out = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < count; i++) {
    out.push({ x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0), r: 2 + rnd() * 4, a: rnd() * Math.PI * 2 });
  }
  return out;
}

export const GRASS_TUFTS = scatter(12345, 260, 220, 180, WORLD_W - 220, WORLD_H - 180);
export const PEBBLES = scatter(777, 90, 180, 150, WORLD_W - 180, WORLD_H - 150);
export const FLOWERS = scatter(4242, 46, 300, 220, WORLD_W - 300, WORLD_H - 220);
export const SHELLS = scatter(9911, 26, 220, 180, WORLD_W - 220, WORLD_H - 180);

// Six palms, hand-placed on land clear of the beacon, bench, fishing
// spot, spawn and every gather node, so the islet has vertical landmarks
// instead of one flat lawn. (Checked against isLand: all sit inside the
// grass ellipse.)
export const TREES = [
  { x: 300, y: 420, lean: -0.12, s: 1.0 },
  { x: 1500, y: 430, lean: 0.1, s: 1.15 },
  { x: 360, y: 950, lean: 0.08, s: 0.9 },
  { x: 1250, y: 1000, lean: -0.09, s: 1.05 },
  { x: 620, y: 300, lean: 0.14, s: 0.95 },
  { x: 1560, y: 600, lean: -0.06, s: 1.1 },
];

// Is the point on dry land? The islet is an ellipse with a wobbly edge.
export function isLand(x, y) {
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  const nx = (x - cx) / 780, ny = (y - cy) / 520;
  const wobble = 0.06 * Math.sin(x * 0.011 + 1.7) * Math.cos(y * 0.013 - 0.6);
  return nx * nx + ny * ny < 1 - wobble;
}

export function isShore(x, y) {
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  const nx = (x - cx) / 780, ny = (y - cy) / 520;
  const d = nx * nx + ny * ny;
  return d >= 0.86 && d < 1.04;
}

export function clampToLand(x, y, radius) {
  // Walk the point back toward the centre until it is on land.
  let px = x, py = y;
  for (let i = 0; i < 24 && !isLand(px, py); i++) {
    px += (WORLD_W / 2 - px) * 0.12;
    py += (WORLD_H / 2 - py) * 0.12;
  }
  return { x: px, y: py };
}

export function drawWorld(ctx, cam, state, time) {
  const { x: cx, y: cy } = cam;
  ctx.save();
  ctx.translate(-cx, -cy);

  // Sea: deep teal with slow moving swell bands.
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(cx - 40, cy - 40, 1360, 800);
  ctx.strokeStyle = 'rgba(29, 125, 132, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    const yy = cy + 60 + i * 110 + Math.sin(time * 0.5 + i * 1.3) * 8;
    for (let xx = cx - 20; xx <= cx + 1300; xx += 40) {
      const y = yy + Math.sin(xx * 0.02 + time * 0.8 + i) * 6;
      if (xx === cx - 20) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
    }
    ctx.stroke();
  }

  // The islet: wet sand rim, then grass.
  ctx.fillStyle = PALETTE.sandWet;
  ellipse(ctx, WORLD_W / 2, WORLD_H / 2, 800, 540);
  ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ellipse(ctx, WORLD_W / 2, WORLD_H / 2, 776, 516);
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ellipse(ctx, WORLD_W / 2, WORLD_H / 2, 720, 470);
  ctx.fill();

  // Grass patches and tufts.
  ctx.fillStyle = PALETTE.grassDark;
  for (const t of GRASS_TUFTS) {
    if (t.x < cx - 60 || t.x > cx + 1340 || t.y < cy - 60 || t.y > cy + 780) continue;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, t.r + 6, (t.r + 6) * 0.55, t.a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.grassLight;
  ctx.lineWidth = 2;
  for (const t of GRASS_TUFTS) {
    if (t.x < cx - 60 || t.x > cx + 1340 || t.y < cy - 60 || t.y > cy + 780) continue;
    ctx.beginPath();
    ctx.moveTo(t.x - 4, t.y);
    ctx.lineTo(t.x - 6, t.y - 7);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x, t.y - 9);
    ctx.moveTo(t.x + 4, t.y);
    ctx.lineTo(t.x + 6, t.y - 7);
    ctx.stroke();
  }
  // Pebbles on the shore.
  ctx.fillStyle = PALETTE.rock;
  for (const p of PEBBLES) {
    if (p.x < cx - 60 || p.x > cx + 1340 || p.y < cy - 60 || p.y > cy + 780) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Little pale flowers.
  ctx.fillStyle = '#e8e4c8';
  for (const f of FLOWERS) {
    if (f.x < cx - 60 || f.x > cx + 1340 || f.y < cy - 60 || f.y > cy + 780) continue;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shells on the sand rim.
  for (const s of SHELLS) {
    if (!isShore(s.x, s.y)) continue;
    if (s.x < cx - 60 || s.x > cx + 1340 || s.y < cy - 60 || s.y > cy + 780) continue;
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d9c48f';
    ctx.fillRect(s.x - 4, s.y - 1, 8, 2);
  }

  drawTrees(ctx, cam, time);
  drawFishingSpot(ctx, state, time);
  drawBench(ctx, time);
  drawBeacon(ctx, state, time);
  ctx.restore();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function drawTrees(ctx, cam, time) {
  const { x: cx, y: cy } = cam;
  for (const t of TREES) {
    if (t.x < cx - 120 || t.x > cx + 1400 || t.y < cy - 140 || t.y > cy + 840) continue;
    const s = t.s;
    const sway = Math.sin(time * 0.7 + t.x) * 0.02;
    ctx.save();
    ctx.translate(t.x, t.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(6, 4, 34 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leaning trunk.
    ctx.strokeStyle = '#6b4f30';
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6 * s, -34 * s, (16 * s) + t.lean * 40, -62 * s);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6 * s, -34 * s, (16 * s) + t.lean * 40, -62 * s);
    ctx.stroke();
    // Fronds, swaying gently.
    const topX = 16 * s + t.lean * 40, topY = -62 * s;
    ctx.strokeStyle = '#4a7a3a';
    ctx.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7 + sway;
      const ex = topX + Math.cos(a) * 42 * s;
      const ey = topY + Math.sin(a) * 22 * s + 12 * s;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * 26 * s, topY + Math.sin(a) * 8 * s - 6 * s, ex, ey);
      ctx.stroke();
    }
    // Coconuts.
    ctx.fillStyle = '#5a3d22';
    ctx.beginPath();
    ctx.arc(topX - 6, topY + 6, 4.5 * s, 0, Math.PI * 2);
    ctx.arc(topX + 6, topY + 8, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFishingSpot(ctx, state, time) {
  const { x, y } = FISH_SPOT;
  // A wooden jetty poking into the sea with a bobber.
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x - 60, y - 30);
  ctx.lineTo(x + 10, y + 6);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 60, y - 30);
  ctx.lineTo(x + 10, y + 6);
  ctx.stroke();
  const bob = Math.sin(time * 2.2) * 4;
  ctx.fillStyle = '#e2543e';
  ctx.beginPath();
  ctx.arc(x + 34, y + 22 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(207, 232, 226, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 34, y + 22 + bob, 13, 0, Math.PI * 2);
  ctx.stroke();
  if (state.snareSet) {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(x + 52, y + 34, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4f30';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SNARE', x + 52, y + 54);
  }
}

function drawBench(ctx, time) {
  const { x, y } = BENCH;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 42, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 38, y - 8, 76, 12);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x - 38, y - 14, 76, 10);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 32, y + 4, 8, 14);
  ctx.fillRect(x + 24, y + 4, 8, 14);
  // Tools on the bench: a hammer and a coil of fibre.
  ctx.fillStyle = PALETTE.rockDark;
  ctx.fillRect(x - 18, y - 22, 16, 5);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(x + 18, y - 18, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WORKBENCH', x, y - 30);
}

function drawBeacon(ctx, state, time) {
  const { x, y } = BEACON;
  // Stone tower with a fire bowl on top.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 34, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 30);
  ctx.lineTo(x - 22, y - 46);
  ctx.lineTo(x + 22, y - 46);
  ctx.lineTo(x + 34, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(x - 28, y + 8);
  ctx.lineTo(x - 20, y - 46);
  ctx.lineTo(x + 20, y - 46);
  ctx.lineTo(x + 28, y + 8);
  ctx.closePath();
  ctx.fill();
  // Bowl.
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath();
  ctx.ellipse(x, y - 48, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.fireLit && state.fuel > 0) {
    const flick = Math.sin(time * 9) * 3 + Math.sin(time * 23) * 2;
    const h = 26 + state.fuel * 0.22 + flick;
    const grad = ctx.createRadialGradient(x, y - 56, 4, x, y - 56, 52);
    grad.addColorStop(0, 'rgba(255, 224, 138, 0.9)');
    grad.addColorStop(0.5, 'rgba(255, 179, 71, 0.45)');
    grad.addColorStop(1, 'rgba(255, 123, 47, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 56, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 48);
    ctx.quadraticCurveTo(x - 10, y - 48 - h, x, y - 52 - h);
    ctx.quadraticCurveTo(x + 10, y - 48 - h, x + 14, y - 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireHot;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 48);
    ctx.quadraticCurveTo(x - 5, y - 48 - h * 0.6, x, y - 50 - h * 0.6);
    ctx.quadraticCurveTo(x + 5, y - 48 - h * 0.6, x + 7, y - 48);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#8a8a8a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIRE OUT — feed wood (F)', x, y - 66);
  }
  ctx.fillStyle = '#f4ead2';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEACON', x, y + 54);
}
