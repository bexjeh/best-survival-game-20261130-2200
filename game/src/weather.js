// Tidehollow Beacon — weather and particles: drifting mist, rain, wind
// leaves, pickup pops and floating text. Small, cheap, and everywhere an
// action needs to read instantly.

export function makeParticles() {
  return { list: [], texts: [] };
}

export function burst(p, x, y, n, color, speed = 80) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.8);
    p.list.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      life: 0.5 + Math.random() * 0.4, max: 0.9,
      size: 2 + Math.random() * 3, color,
    });
  }
}

export function dust(p, x, y, n) {
  for (let i = 0; i < n; i++) {
    p.list.push({
      x: x + (Math.random() - 0.5) * 10, y,
      vx: (Math.random() - 0.5) * 24, vy: -8 - Math.random() * 14,
      life: 0.35 + Math.random() * 0.25, max: 0.6,
      size: 2 + Math.random() * 2, color: 'rgba(217, 196, 143, 0.8)',
    });
  }
}

export function popText(p, x, y, text) {
  p.texts.push({ x, y, text, life: 1.1 });
}

export function updateParticles(p, dt) {
  for (let i = p.list.length - 1; i >= 0; i--) {
    const pt = p.list[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    if (pt.life <= 0) p.list.splice(i, 1);
  }
  for (let i = p.texts.length - 1; i >= 0; i--) {
    const t = p.texts[i];
    t.life -= dt;
    t.y -= 26 * dt;
    if (t.life <= 0) p.texts.splice(i, 1);
  }
}

export function drawParticles(ctx, p, cam) {
  for (const pt of p.list) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const t of p.texts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10, 22, 24, 0.85)';
    ctx.strokeText(t.text, t.x - cam.x, t.y - cam.y);
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(t.text, t.x - cam.x, t.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

// Weather: mist banks that drift across the islet, occasional rain, leaves.
export function makeWeather() {
  const mist = [];
  for (let i = 0; i < 14; i++) {
    mist.push({
      x: Math.random() * 1760, y: Math.random() * 1240,
      r: 90 + Math.random() * 140, speed: 6 + Math.random() * 10,
    });
  }
  const drops = [];
  for (let i = 0; i < 90; i++) drops.push({ x: Math.random() * 1280, y: Math.random() * 720, s: 420 + Math.random() * 220 });
  const leaves = [];
  for (let i = 0; i < 18; i++) {
    leaves.push({ x: Math.random() * 1760, y: Math.random() * 1240, a: Math.random() * Math.PI * 2, s: 12 + Math.random() * 14 });
  }
  return { mist, drops, leaves, rainTarget: 0 };
}

export function updateWeather(w, dt, state) {
  // Rain comes and goes: heavier at night, sometimes in the day too.
  const want = state.mode === 'play' && Math.sin(state.time * 0.05) > 0.55 ? 0.7 : 0;
  w.rainTarget += (want - w.rainTarget) * dt * 0.2;
  state.rain = w.rainTarget;
  for (const m of w.mist) {
    m.x += m.speed * dt;
    if (m.x - m.r > 1760) m.x = -m.r;
  }
  for (const l of w.leaves) {
    l.x += Math.cos(l.a) * l.s * dt;
    l.y += Math.sin(l.a) * l.s * dt * 0.6 + 6 * dt;
    if (l.x > 1760) l.x = 0;
    if (l.y > 1240) l.y = 0;
  }
  for (const d of w.drops) {
    d.y += d.s * dt;
    d.x -= 60 * dt;
    if (d.y > 720) { d.y = -10; d.x = Math.random() * 1400; }
  }
}

export function drawMist(ctx, w, cam, darknessLevel) {
  // Soft mist banks over the world, thicker at night.
  const alpha = 0.05 + darknessLevel * 0.1;
  for (const m of w.mist) {
    const sx = m.x - cam.x, sy = m.y - cam.y;
    if (sx < -m.r || sx > 1280 + m.r || sy < -m.r || sy > 720 + m.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, m.r);
    g.addColorStop(0, `rgba(207, 232, 226, ${alpha})`);
    g.addColorStop(1, 'rgba(207, 232, 226, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wind leaves.
  ctx.fillStyle = 'rgba(156, 196, 126, 0.7)';
  for (const l of w.leaves) {
    const sx = l.x - cam.x, sy = l.y - cam.y;
    if (sx < 0 || sx > 1280 || sy < 0 || sy > 720) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(l.a);
    ctx.fillRect(-3, -1.5, 6, 3);
    ctx.restore();
  }
}

export function drawRain(ctx, w) {
  if (w.rainTarget < 0.05) return;
  ctx.strokeStyle = `rgba(180, 210, 220, ${0.25 + w.rainTarget * 0.3})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of w.drops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 4, d.y + 14);
  }
  ctx.stroke();
}
