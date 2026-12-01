// Tidehollow Beacon — crafting at the workbench. Every recipe spends a
// resource another system wants: wood for fire or walls, berries raw now
// or cooked into a meal later, fibre for light or for fish.

import { RECIPES, MEAL_HEAL } from './config.js';
import { setMessage } from './state.js';

export function canCraft(state, recipe) {
  return Object.entries(recipe.cost).every(([k, n]) => (state.inventory[k] ?? 0) >= n);
}

export function craft(state, recipe, particles, sfx, player) {
  if (!canCraft(state, recipe)) {
    setMessage(state, `Need ${costText(recipe)} for ${recipe.name}.`);
    sfx.deny();
    return false;
  }
  for (const [k, n] of Object.entries(recipe.cost)) state.inventory[k] -= n;
  state.crafted += 1;
  if (recipe.id === 'torch') {
    state.torchLit = true;
    state.torchLeft = 999; // a crafted torch burns all night
    setMessage(state, 'Torch lit — click to swing it at wisps.');
  } else if (recipe.id === 'snare') {
    state.snareSet = true;
    state.snareTimer = 0;
    setMessage(state, 'Snare set at the fishing spot — it will catch fish.');
  } else if (recipe.id === 'wall') {
    state.walls += 1;
    state.wallsBuilt += 1;
    setMessage(state, 'Palisade raised around the beacon. It will stop one wisp.');
  } else if (recipe.id === 'meal') {
    state.hunger = Math.min(100, state.hunger + 45);
    state.health = Math.min(100, state.health + MEAL_HEAL);
    setMessage(state, 'Cooked meal eaten — +45 hunger, +6 health.');
  }
  particles.burst(player.x, player.y - 20, 12, '#ffe08a', 80);
  particles.popText(player.x, player.y - 44, recipe.name + '!');
  sfx.craft();
  return true;
}

export function costText(recipe) {
  return Object.entries(recipe.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
}

export function drawCraftPanel(ctx, state) {
  // A panel on the right of the screen, in the world's palette.
  const x = 1280 - 340, y = 120, w = 308, h = 336;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 22, 24, 0.78)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WORKBENCH — craft', x + 18, y + 32);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#c9bd9c';
  ctx.fillText('1-4 to craft · E to close', x + 18, y + 54);

  RECIPES.forEach((r, i) => {
    const ry = y + 70 + i * 56;
    const ok = canCraft(state, r);
    const sel = state.craftCursor === i;
    if (sel) {
      ctx.fillStyle = 'rgba(255, 224, 138, 0.16)';
      roundRect(ctx, x + 10, ry - 6, w - 20, 50, 8);
      ctx.fill();
    }
    ctx.fillStyle = ok ? '#f4ead2' : '#8a8268';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${i + 1}. ${r.name}`, x + 18, ry + 14);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = ok ? '#ffe08a' : '#8a8268';
    ctx.fillText(costText(r), x + 18, ry + 32);
    ctx.fillStyle = '#c9bd9c';
    ctx.font = '12px sans-serif';
    ctx.fillText(r.desc, x + 18, ry + 46);
  });
  // What is already built — the panel used to list recipes only, so
  // nothing built ever showed in the crafting shot.
  const built = [];
  if (state.wallsBuilt > 0) built.push(`${state.wallsBuilt} palisade wall${state.wallsBuilt > 1 ? 's' : ''}`);
  if (state.snareSet) built.push('snare set');
  if (state.torchLit) built.push('torch lit');
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(
    built.length > 0 ? `Built: ${built.join(' · ')}` : 'Nothing built yet — craft something!',
    x + 18, y + 318,
  );
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
