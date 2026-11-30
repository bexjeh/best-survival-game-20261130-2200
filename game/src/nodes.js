// Tidehollow Beacon — gathering nodes and resources: driftwood logs,
// berry bushes, stone outcrops, fibre grass and the fishing spot. Walk up,
// hold E, and the node shakes, yields and pops a pickup.

import { GATHER_TIME, NODE_REGROW, NODE_YIELD, PALETTE } from './config.js';
import { addItem, setMessage } from './state.js';

export function makeNodes() {
  const nodes = [
    // One pulsing log right beside the spawn, so the first minute teaches gather.
    { kind: 'wood', x: 1010, y: 700, amount: 3, max: 3, regrow: 0, pulse: true },
    { kind: 'wood', x: 560, y: 480, amount: 3, max: 3, regrow: 0 },
    { kind: 'wood', x: 1240, y: 420, amount: 3, max: 3, regrow: 0 },
    { kind: 'wood', x: 420, y: 860, amount: 3, max: 3, regrow: 0 },
    { kind: 'wood', x: 1420, y: 760, amount: 3, max: 3, regrow: 0 },
    { kind: 'berries', x: 700, y: 420, amount: 3, max: 3, regrow: 0 },
    { kind: 'berries', x: 1180, y: 880, amount: 3, max: 3, regrow: 0 },
    { kind: 'berries', x: 520, y: 660, amount: 3, max: 3, regrow: 0 },
    { kind: 'stone', x: 980, y: 380, amount: 3, max: 3, regrow: 0 },
    { kind: 'stone', x: 620, y: 940, amount: 3, max: 3, regrow: 0 },
    { kind: 'stone', x: 1380, y: 560, amount: 3, max: 3, regrow: 0 },
    { kind: 'fibre', x: 760, y: 980, amount: 3, max: 3, regrow: 0 },
    { kind: 'fibre', x: 1120, y: 520, amount: 3, max: 3, regrow: 0 },
    { kind: 'fibre', x: 1480, y: 880, amount: 3, max: 3, regrow: 0 },
  ];
  return nodes;
}

export function nearestNode(nodes, x, y, maxDist = 64) {
  let best = null;
  let bestD = maxDist;
  for (const n of nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function updateNodes(nodes, dt, state, sfx) {
  for (const n of nodes) {
    if (n.amount <= 0) {
      n.regrow -= dt;
      if (n.regrow <= 0) { n.amount = n.max; }
    }
  }
  // Passive snare catch at the fishing spot.
  if (state.snareSet) {
    state.snareTimer += dt;
    if (state.snareTimer >= 26) {
      state.snareTimer = 0;
      addItem(state, 'fish', 1);
      setMessage(state, 'Snare caught a fish! (+1 fish)');
      sfx.blip(880, 0.12);
    }
  }
}

// Called while E is held near a node. Returns true while gathering.
export function gatherTick(node, dt, state, particles, sfx) {
  state.gatherProgress += dt / GATHER_TIME;
  node.shake = 0.12;
  if (Math.random() < dt * 14) {
    particles.burst(node.x, node.y - 8, 2, '#d9c48f', 40);
  }
  if (state.gatherProgress >= 1) {
    state.gatherProgress = 0;
    const yieldN = NODE_YIELD[node.kind] ?? 2;
    addItem(state, node.kind, yieldN);
    node.amount -= 1;
    if (node.amount <= 0) node.regrow = NODE_REGROW;
    state.stats.gathers += 1;
    particles.burst(node.x, node.y - 10, 14, pickColor(node.kind), 90);
    particles.popText(node.x, node.y - 34, `+${yieldN} ${node.kind}`);
    sfx.pickup();
    return true;
  }
  return false;
}

function pickColor(kind) {
  if (kind === 'wood') return '#c9a86a';
  if (kind === 'berries') return '#d94f6a';
  if (kind === 'stone') return '#9aa3ad';
  if (kind === 'fibre') return '#b8d97a';
  return '#7fc4d4';
}

export function drawNodes(ctx, nodes, time) {
  for (const n of nodes) {
    if (n.amount <= 0) continue;
    const shakeX = n.shake > 0 ? Math.sin(time * 60) * 2.5 : 0;
    if (n.shake > 0) n.shake -= 1 / 60;
    const x = n.x + shakeX;
    const y = n.y;
    ctx.save();
    if (n.pulse) {
      const p = 0.5 + 0.5 * Math.sin(time * 3.2);
      ctx.strokeStyle = `rgba(255, 224, 138, ${0.35 + p * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 30 + p * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (n.kind === 'wood') {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 26, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.wood;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 26, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8d9b0';
      ctx.beginPath();
      ctx.ellipse(x + 22, y - 2, 5, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'berries') {
      ctx.fillStyle = PALETTE.grassDark;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a7a3a';
      ctx.beginPath();
      ctx.arc(x - 6, y - 6, 16, 0, Math.PI * 2);
      ctx.arc(x + 8, y - 4, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94f6a';
      for (let i = 0; i < n.amount + 2; i++) {
        const a = i * 1.9;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 10 - 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (n.kind === 'stone') {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 8);
      ctx.lineTo(x - 10, y - 18);
      ctx.lineTo(x + 12, y - 20);
      ctx.lineTo(x + 24, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 8);
      ctx.lineTo(x - 8, y - 12);
      ctx.lineTo(x + 10, y - 14);
      ctx.lineTo(x + 18, y + 8);
      ctx.closePath();
      ctx.fill();
    } else if (n.kind === 'fibre') {
      ctx.strokeStyle = '#b8d97a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 6, y + 6);
        ctx.quadraticCurveTo(x + i * 7, y - 12, x + i * 9, y - 20 - Math.abs(i) * -2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
