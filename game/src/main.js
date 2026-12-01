// Tidehollow Beacon — the main loop: a fixed timestep so movement is
// identical at any frame rate, input buffering, interaction, and the
// day-night beat. Ties every module together; nothing else lives here.

import { RECIPES, BENCH, FISH_SPOT, BEACON } from './config.js';
import { makeState, isNight, setMessage } from './state.js';
import { makeInput, wasPressed, endFrame } from './input.js';
import { makePlayer, updatePlayer } from './player.js';
import { makeNodes, nearestNode, gatherTick, updateNodes } from './nodes.js';
import { makeWisps, spawnWisps, updateWisps, wispCountForNight } from './wisps.js';
import { craft } from './crafting.js';
import { updateFireAndCycle, feedFire } from './fire.js';
import { makeParticles, burst, popText, updateParticles } from './weather.js';
import { makeWeather, updateWeather } from './weather.js';
import { makeSound, ensureAudio, sfx } from './sound.js';
import { makeCamera, updateCamera, render } from './render.js';
import { stageFromUrl, applyStage } from './stage.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: makeState(),
  player: makePlayer(),
  nodes: makeNodes(),
  wisps: makeWisps(),
  particles: makeParticles(),
  weather: makeWeather(),
  cam: makeCamera(),
  time: 0,
};
const input = makeInput(canvas);
const sound = makeSound();
const S = {
  blip: (f, d) => sfx.blip(sound, f, d),
  pickup: () => sfx.pickup(sound),
  craft: () => sfx.craft(sound),
  deny: () => sfx.deny(sound),
  feed: () => sfx.feed(sound),
  swoosh: () => sfx.swoosh(sound),
  disperse: () => sfx.disperse(sound),
  hurt: () => sfx.hurt(sound),
  crash: () => sfx.crash(sound),
  dusk: () => sfx.dusk(sound),
  dawn: () => sfx.dawn(sound),
  lost: () => sfx.lost(sound),
  fireOut: () => sfx.fireOut(sound),
};

// Wire the particle helpers onto the shared particle store.
const particles = {
  burst: (x, y, n, c, s) => burst(game.particles, x, y, n, c, s),
  popText: (x, y, t) => popText(game.particles, x, y, t),
  dust: (x, y, n) => {
    for (let i = 0; i < n; i++) {
      game.particles.list.push({
        x: x + (Math.random() - 0.5) * 10, y,
        vx: (Math.random() - 0.5) * 24, vy: -8 - Math.random() * 14,
        life: 0.35 + Math.random() * 0.25, max: 0.6,
        size: 2 + Math.random() * 2, color: 'rgba(217, 196, 143, 0.8)',
      });
    }
  },
};

let spawnedNight = 0; // which night's wisps are already out

// Staging for screenshots: a real render of the game at a chosen state.
const stage = stageFromUrl();
if (stage) {
  applyStage(stage, game);
  // A staged night already has its wisps placed; don't spawn a second wave.
  if (isNight(game.state)) spawnedNight = game.state.day;
} else setMessage(game.state, 'Gather driftwood — hold E by the glowing log.');

function interact(dt) {
  const { state, player } = game;
  const dBench = Math.hypot(player.x - BENCH.x, player.y - BENCH.y);
  const dFire = Math.hypot(player.x - BEACON.x, player.y - BEACON.y);
  const dFish = Math.hypot(player.x - FISH_SPOT.x, player.y - FISH_SPOT.y);
  state.nearBench = dBench < 90;
  state.nearFire = dFire < 130;
  state.nearFish = dFish < 90;

  // E: open/close the workbench, or gather the nearest node, or fish.
  if (wasPressed(input, 'KeyE')) {
    if (state.craftOpen) {
      state.craftOpen = false;
    } else if (state.nearBench) {
      state.craftOpen = true;
      S.blip(700, 0.08);
    }
  }
  if (state.craftOpen) {
    // Number keys pick a recipe; arrows move the cursor, Enter crafts.
    RECIPES.forEach((r, i) => {
      if (wasPressed(input, `Digit${i + 1}`, `Numpad${i + 1}`)) craft(state, r, particles, S, player);
    });
    if (wasPressed(input, 'ArrowUp', 'KeyW')) state.craftCursor = (state.craftCursor + RECIPES.length - 1) % RECIPES.length;
    if (wasPressed(input, 'ArrowDown', 'KeyS')) state.craftCursor = (state.craftCursor + 1) % RECIPES.length;
    if (wasPressed(input, 'Enter', 'Space')) craft(state, RECIPES[state.craftCursor], particles, S, player);
    return; // gathering waits while the bench is open
  }

  // Fishing at the jetty: hold E at the spot.
  if (state.nearFish && input.keys.has('KeyE')) {
    state.gatherProgress += dt / 1.6;
    if (Math.random() < dt * 8) particles.burst(FISH_SPOT.x + 34, FISH_SPOT.y + 22, 1, '#7fc4d4', 30);
    if (state.gatherProgress >= 1) {
      state.gatherProgress = 0;
      state.inventory.fish += 1;
      state.gathered.fish += 1;
      state.stats.gathers += 1;
      particles.burst(FISH_SPOT.x + 34, FISH_SPOT.y + 10, 12, '#7fc4d4', 90);
      particles.popText(FISH_SPOT.x + 34, FISH_SPOT.y - 20, '+1 fish');
      S.pickup();
      setMessage(state, 'Caught a fish! Fish restores 25 hunger (R).');
    }
    state.gatherTarget = { kind: 'fish', x: FISH_SPOT.x + 34, y: FISH_SPOT.y + 22 };
    return;
  }

  // Gathering a node: hold E near it.
  const node = nearestNode(game.nodes, player.x, player.y, 70);
  if (node && input.keys.has('KeyE')) {
    state.gatherTarget = node;
    gatherTick(node, dt, state, particles, S);
  } else {
    state.gatherTarget = null;
    state.gatherProgress = 0;
  }
}

// A press is consumed by exactly one fixed step: the step loop can run
// two steps in one slow frame, and a press cleared only once per frame
// used to fire twice in that case (one F fed two logs, one digit key
// crafted twice, M toggled mute twice = no-op). So step() wraps the
// simulation and clears the press buffer after every step.
function step(dt) {
  stepInner(dt);
  endFrame(input);
}

function stepInner(dt) {
  const { state, player } = game;
  // A staged scene holds still: only the clock ticks, so flames flicker
  // and the keeper breathes, but health, hunger, gather progress, wisp
  // positions and the torch swing stay exactly as the stage set them.
  // Normal play never sets state.staged, so the loop is untouched there.
  if (state.staged) {
    game.time += dt;
    return;
  }
  game.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);

  if (state.mode === 'won') {
    // The boat sails in while the win screen shows.
    state.boatX = Math.min(1350, state.boatX + dt * 60);
    updateWeather(game.weather, dt, state);
    updateParticles(game.particles, dt);
    updateCamera(game.cam, player, input, dt);
    if (wasPressed(input, 'KeyR')) restart();
    return;
  }
  if (state.mode === 'lost') {
    updateWeather(game.weather, dt, state);
    updateParticles(game.particles, dt);
    if (wasPressed(input, 'KeyR')) restart();
    return;
  }

  // Night spawns: the moment dusk falls, that night's wisps drift in.
  if (isNight(state) && spawnedNight !== state.day) {
    spawnedNight = state.day;
    const n = wispCountForNight(state.day);
    spawnWisps(game.wisps, state.day, n);
    setMessage(state, `${n} wisps in the mist — stay in the light!`, 5);
  }
  if (!isNight(state)) {
    // Daylight clears the field; any wisps left burn away at dawn.
    // (day > 1: at load cycleT is also < 4, but no dawn has happened yet.)
    if (game.wisps.length > 0 && state.cycleT < 4 && state.day > 1) {
      for (const w of game.wisps) particles.burst(w.x, w.y, 10, '#cfe8e2', 70);
      game.wisps.length = 0;
    }
  }

  interact(dt);
  updatePlayer(player, input, dt, state, game.nodes, S, particles, game.wisps);
  updateWisps(game.wisps, dt, state, player, particles, S);
  updateNodes(game.nodes, dt, state, S);
  updateFireAndCycle(state, dt, player, game.wisps, S, particles);
  updateWeather(game.weather, dt, state);
  updateParticles(game.particles, dt);
  updateCamera(game.cam, player, input, dt);

  // F feeds the fire; M mutes.
  if (wasPressed(input, 'KeyF')) feedFire(state, particles, S, player);
  if (wasPressed(input, 'KeyM')) {
    state.muted = !state.muted;
    if (sound.master) sound.master.gain.value = state.muted ? 0 : 0.5;
  }
}

function restart() {
  const fresh = makeState();
  Object.assign(game.state, fresh);
  Object.assign(game.player, makePlayer());
  game.nodes = makeNodes();
  game.wisps.length = 0;
  game.particles.list.length = 0;
  game.particles.texts.length = 0;
  spawnedNight = 0;
  setMessage(game.state, 'Gather driftwood — hold E by the glowing log.');
}

// Fixed timestep: 60 updates a second, no matter the display rate.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25; // tab-away clamp
  const gesture = input.anyKey;
  acc += elapsed;
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  // First user gesture starts the audio (browsers block it before that).
  // Read before the step loop: step() now clears the press buffer, so
  // input.anyKey would already be gone by the time we get here.
  if (gesture) ensureAudio(sound);
  render(ctx, game);
}

// R on the end screens restarts; also allow a click to restart.
canvas.addEventListener('mousedown', () => {
  if (game.state.mode === 'won' || game.state.mode === 'lost') restart();
});

// A handle for playtesting and debugging (read the live state from the
// console: __tidehollow.state.health). The game never reads it back.
window.__tidehollow = game;

requestAnimationFrame(frame);
