// Tidehollow Beacon — the HUD: health and hunger with numbers, day and
// clock in fixed-width figures, the objective line, labelled inventory
// slots and a fire-fuel gauge. Every label sits on a dark scrim plate with
// an outline, so it reads over bright sand and dark night alike. Smallest
// text is 13px at 1280x720.

import { PALETTE } from './config.js';
import { clockText } from './state.js';
import { roundRect } from './crafting.js';

const LABELS = { wood: 'WOOD', stone: 'STONE', berries: 'BERRIES', fish: 'FISH', fibre: 'FIBRE' };
const COLORS = { wood: '#c9a86a', stone: '#9aa3ad', berries: '#d94f6a', fish: '#7fc4d4', fibre: '#b8d97a' };

function plate(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPlate;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.02) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, 4);
    ctx.fill();
  }
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  const text = `${label} ${valueText}`;
  ctx.strokeText(text, x + 8, y + h - 6);
  ctx.fillText(text, x + 8, y + h - 6);
}

export function drawHud(ctx, state, player) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Objective line, upper-left. The plate stops short of the day plate:
  // the two plates used to overlap (objective ran to x=576, day began at
  // x=510) and their subtitles printed over each other on the cover shot.
  plate(ctx, 16, 14, 470, 44);
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('OBJECTIVE', 30, 32);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px sans-serif';
  ctx.fillText(fitText(ctx, state.message || objectiveFor(state), 440), 30, 50);

  // Day + clock, upper-centre, tabular numerals.
  const clock = clockText(state);
  const dayText = `DAY ${state.day} / 6`;
  plate(ctx, 640 - 130, 14, 260, 44);
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${dayText}   ${clock}`, 640, 34);
  ctx.font = '13px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(nightLabel(state), 640, 52);

  // Sun/moon dial: a small arc showing where the day stands.
  drawDayDial(ctx, state);

  // Health + hunger, lower-left, bars with numbers.
  plate(ctx, 16, 720 - 108, 300, 92);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('KEEPER', 30, 720 - 88);
  bar(ctx, 28, 720 - 80, 276, 20, state.health / 100, state.health > 30 ? '#5ec96a' : '#e2543e', 'HEALTH', `${Math.ceil(state.health)}`);
  bar(ctx, 28, 720 - 54, 276, 20, state.hunger / 100, state.hunger > 30 ? '#ffb347' : '#e2543e', 'HUNGER', `${Math.ceil(state.hunger)}`);

  // Fire fuel gauge in the HUD, lower-centre-left.
  plate(ctx, 330, 720 - 108, 190, 92);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('BEACON FIRE', 344, 720 - 88);
  const fuelFrac = state.fuel / 100;
  bar(ctx, 342, 720 - 80, 166, 20, fuelFrac, state.fireLit && state.fuel > 0 ? '#ff7b2f' : '#666', 'FUEL', `${Math.round(state.fuel)}%`);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = state.fireLit && state.fuel > 0 ? PALETTE.text : '#e2543e';
  ctx.fillText(state.fireLit && state.fuel > 0 ? 'Burning — F feeds wood' : 'OUT — press F with wood', 344, 720 - 32);

  // Inventory, lower-right: labelled slots with counts.
  const keys = ['wood', 'stone', 'berries', 'fish', 'fibre'];
  const slotW = 74, gap = 8;
  const invW = keys.length * slotW + (keys.length - 1) * gap + 24;
  const invX = 1280 - 16 - invW;
  plate(ctx, invX, 720 - 108, invW, 92);
  keys.forEach((k, i) => {
    const x = invX + 12 + i * (slotW + gap);
    const y = 720 - 96;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, y, slotW, 68, 8);
    ctx.fill();
    ctx.fillStyle = COLORS[k];
    ctx.beginPath();
    ctx.arc(x + slotW / 2, y + 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(LABELS[k], x + slotW / 2, y + 44);
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(state.inventory[k] ?? 0), x + slotW / 2, y + 64);
  });

  // Controls hint, bottom-centre — live play only, never in staged
  // screenshots (a staged shot's HUD is already full). It sits in a
  // dark pill ABOVE the bottom plates (plates start at y=612), never
  // straddling their bottom edge or the canvas edge: the old baseline
  // at y=711 read half-clipped in every screenshot because the text
  // crossed the plates' bottom border and the canvas edge at once.
  if (!state.staged) {
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    const hint = 'WASD move · Shift run · E gather / bench · F feed fire · Click swing torch · Q/R eat · M mute';
    const hw = ctx.measureText(hint).width + 24;
    ctx.fillStyle = 'rgba(10, 22, 24, 0.78)';
    roundRect(ctx, 640 - hw / 2, 586, hw, 22, 11);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, 640 - hw / 2, 586, hw, 22, 11);
    ctx.stroke();
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(hint, 640, 601);
  }

  // Banner (dusk warning / dawn summary) in the centre.
  if (state.bannerT > 0) {
    const a = Math.min(1, state.bannerT);
    ctx.globalAlpha = a;
    plate(ctx, 640 - 320, 200, 640, 92);
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(state.banner, 640, 238);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(state.bannerSub, 640, 266);
    ctx.globalAlpha = 1;
  }

  // Win / lose screens.
  if (state.mode === 'won') drawEnd(ctx, state, true);
  if (state.mode === 'lost') drawEnd(ctx, state, false);
  ctx.restore();
}

function fitText(ctx, text, maxW) {
  // Shorten an objective line with an ellipsis so it never runs past its
  // plate and into the day plate beside it.
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

function objectiveFor(state) {
  if (state.day === 1 && state.gathered.wood === 0) return 'Gather driftwood — hold E by the glowing log.';
  if (state.craftOpen) return 'Craft at the workbench — pick a recipe.';
  if (state.fuel < 35) return 'The fire is low — feed it wood (F) before dusk.';
  if (state.day >= 6) return 'Hold on — the rescue boat is coming at dawn.';
  return 'Gather by day, feed the fire, survive the night.';
}

function nightLabel(state) {
  const t = state.cycleT;
  if (t < 82) return 'daylight — gather & craft';
  if (t < 96) return 'dusk is coming — get to the light';
  if (t < 160) return 'NIGHT — wisps in the mist';
  return 'night ending — dawn soon';
}

function drawDayDial(ctx, state) {
  // The day/night dial, small and low: R3 enlarged it (r=38, cy=116)
  // and the sun's rays crossed the day plate's bottom edge, sitting on
  // the phase subtitle. Now r=30, cy=130: the arc top is y=100, a clear
  // 42px below the plate (ends y=58), and even the sun's rays stop
  // ~24px short of it. No glyph ever touches any text.
  const cx = 640, cy = 130, r = 30;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.stroke();
  const p = state.cycleT / 180;
  const ang = Math.PI * (1 - p);
  const x = cx + Math.cos(ang) * r;
  const y = cy - Math.sin(ang) * r;
  const night = p >= 0.53;
  // Glow halo so the orb reads over bright sand and dark night alike.
  const halo = ctx.createRadialGradient(x, y, 2, x, y, 15);
  halo.addColorStop(0, night ? 'rgba(207, 232, 226, 0.55)' : 'rgba(255, 215, 106, 0.6)');
  halo.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  if (!night) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    // Sun rays.
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
      ctx.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#cfe8e2';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,22,24,0.9)';
    ctx.beginPath();
    ctx.arc(x + 3, y - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(6, 14, 16, 0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe08a' : '#ff8a7a';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(won ? 'RESCUED!' : 'THE MIST TOOK YOU', 640, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '22px sans-serif';
  if (won) {
    ctx.fillText('The rescue boat reached Tidehollow at dawn of day six.', 640, 300);
  } else {
    ctx.fillText('Your light went out on the islet. The keeper rests now.', 640, 300);
  }
  ctx.font = '18px monospace';
  ctx.fillStyle = PALETTE.textDim;
  const total = Object.values(state.gathered).reduce((a, b) => a + b, 0);
  ctx.fillText(`Nights survived: ${state.nightsSurvived}   ·   Resources gathered: ${total}   ·   Wisps dispersed: ${state.wispsSlain}   ·   Crafted: ${state.crafted}`, 640, 350);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('Press R to try again', 640, 420);
}
