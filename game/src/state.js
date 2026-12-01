// Tidehollow Beacon — the game state: one plain object every module reads
// and writes, created fresh for each run so a retry starts clean.

import { DAY_LENGTH, CYCLE_LENGTH } from './config.js';

export function makeState() {
  return {
    mode: 'play', // play | won | lost
    day: 1, // 1..6; dawn of day 6 is the rescue
    cycleT: 0, // seconds into the current day-night cycle
    time: 0, // total seconds played
    health: 100,
    hunger: 100,
    fuel: 72,
    fireLit: true,
    inventory: { wood: 0, stone: 0, berries: 2, fish: 0, fibre: 0 },
    gathered: { wood: 0, stone: 0, berries: 0, fish: 0, fibre: 0 },
    crafted: 0,
    nightsSurvived: 0,
    torchLit: false,
    torchLeft: 0,
    snareSet: false,
    snareTimer: 0,
    walls: 0, // palisade segments standing
    wallsBuilt: 0,
    wispsSlain: 0,
    message: '', // objective line the HUD shows
    messageT: 0,
    banner: '', // big centre banner (dusk warning, dawn summary)
    bannerT: 0,
    bannerSub: '',
    shake: 0, // screen shake magnitude, decays
    swing: 0, // torch swing animation timer
    swingAngle: 0,
    gatherTarget: null, // node currently being gathered
    gatherProgress: 0,
    nearBench: false,
    nearFire: false,
    nearFish: false,
    craftOpen: false,
    craftCursor: 0,
    boatX: -200, // rescue boat x while it sails in
    won: false,
    lost: false,
    rain: 0, // 0..1 rain intensity, weather module drives it
    muted: false,
    staged: false, // true when ?stage= froze the scene for a screenshot
    stats: { swings: 0, feeds: 0, gathers: 0 },
  };
}

export function isNight(state) {
  return state.cycleT >= DAY_LENGTH;
}

export function dayProgress(state) {
  // 0..1 across the whole cycle; 0 is dawn, 0.5 is dusk.
  return state.cycleT / CYCLE_LENGTH;
}

export function clockText(state) {
  // The cycle maps onto a 24-hour clock: dawn 06:00, dusk 18:00.
  const hours = 6 + (state.cycleT / CYCLE_LENGTH) * 24;
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function setMessage(state, text, seconds = 4) {
  state.message = text;
  state.messageT = seconds;
}

export function setBanner(state, text, sub, seconds = 3.2) {
  state.banner = text;
  state.bannerSub = sub;
  state.bannerT = seconds;
}

export function addItem(state, kind, n) {
  state.inventory[kind] = (state.inventory[kind] ?? 0) + n;
  state.gathered[kind] = (state.gathered[kind] ?? 0) + n;
}

export function lightRadius(state) {
  let r = 150 + state.fuel * 1.15;
  if (state.torchLit) r += 95;
  return r;
}

export function resetRun(state) {
  const fresh = makeState();
  Object.assign(state, fresh);
}
