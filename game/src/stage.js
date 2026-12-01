// Tidehollow Beacon — staging: ?stage= drives the game into a chosen
// state so each screenshot is a real render of the game's own code.
// stage=dusk | day | craft | night | win (or 1..4). No stage = normal play.

import { BEACON, BENCH, VIEW_W, VIEW_H } from './config.js';
import { setMessage } from './state.js';
import { spawnWisps } from './wisps.js';
import { popText } from './weather.js';

// Point the camera so a chosen world spot lands at a chosen screen spot:
// the camera's top-left corner is the world point minus the screen point.
function frameCamera(game, worldX, worldY, screenX, screenY) {
  game.cam.x = Math.max(-60, Math.min(1760 - VIEW_W + 60, worldX - screenX));
  game.cam.y = Math.max(-60, Math.min(1240 - VIEW_H + 60, worldY - screenY));
}

export function stageFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const s = (q.get('stage') || '').toLowerCase();
  if (s === '1' || s === 'dusk') return 'dusk';
  if (s === '2' || s === 'day') return 'day';
  if (s === '3' || s === 'craft') return 'craft';
  if (s === '4' || s === 'night') return 'night';
  if (s === 'win') return 'win';
  return null;
}

export function applyStage(stage, game) {
  const { state, player, wisps, nodes, particles, weather } = game;
  // A staged scene is a frozen frame of the running game: the simulation
  // holds still (see main.js) so the health, hunger, gather progress and
  // wisp positions the shot was staged with are the ones the camera sees,
  // whenever the screenshot lands. Normal play never sets this flag.
  state.staged = true;
  if (stage === 'dusk') {
    state.day = 2;
    state.cycleT = 94; // deep dusk: sun low, light warm and dimming
    state.health = 58; // two days of cold and hunger, visibly worn
    state.hunger = 41;
    state.fuel = 82;
    state.inventory = { wood: 6, stone: 4, berries: 5, fish: 2, fibre: 3 };
    state.gathered = { wood: 14, stone: 4, berries: 8, fish: 2, fibre: 3 };
    state.torchLit = true;
    state.walls = 2;
    state.wallsBuilt = 2;
    player.x = BEACON.x + 96;
    player.y = BEACON.y + 60;
    player.face = -1;
    state.swing = 0.18;
    spawnWisps(wisps, 2, 3);
    // Two big wisps close in at the light's edge, one farther out: the
    // threat reads at thumbnail scale instead of hiding at 260px away.
    // The nearest one sits inside torch-swing reach of the keeper, so the
    // frozen mid-swing reads as a fight, not a pose.
    wisps[0].x = BEACON.x + 130; wisps[0].y = BEACON.y + 10; wisps[0].radius = 24;
    wisps[1].x = BEACON.x - 165; wisps[1].y = BEACON.y + 75; wisps[1].radius = 22;
    wisps[2].x = BEACON.x + 60; wisps[2].y = BEACON.y - 265; wisps[2].radius = 16;
    // Frame the beacon dead-centre, keeper right of it, mid-swing.
    // The engine has no zoom, so "tighter" here means centred: the
    // palisade ring (R=120) spans screen x 520..760, y 240..480, fully
    // in frame with margin, and the beacon + keeper + nearest wisp sit
    // in the middle of the contact-sheet cover instead of off to the left.
    frameCamera(game, BEACON.x, BEACON.y, 640, 360);
    setMessage(state, 'Dusk — hold the light! Feed the fire (F).');
  } else if (stage === 'day') {
    state.day = 1;
    state.cycleT = 30; // bright midday
    state.health = 82;
    state.hunger = 64;
    state.fuel = 64;
    state.inventory = { wood: 5, stone: 2, berries: 3, fish: 0, fibre: 2 };
    state.gathered = { wood: 5, stone: 2, berries: 3, fish: 0, fibre: 2 };
    state.snareSet = true; // a snare visibly set at the fishing spot
    player.x = 1010;
    player.y = 700;
    player.face = 1;
    const log = nodes.find((n) => n.pulse);
    if (log) {
      state.gatherTarget = log;
      // Caught mid-gather: the progress ring is visibly part-way round.
      state.gatherProgress = 0.55;
      // A fresh pickup pop above the log shows the gather paying off.
      popText(particles, log.x, log.y - 46, '+2 wood');
    }
    // Keeper left-of-centre on the log; the fishing spot, its bobber and
    // the SNARE label sit bottom-right, clear of the inventory panel,
    // while the beacon's FIRE gauge stays clear of the top plates.
    frameCamera(game, 1010, 700, 500, 275);
    setMessage(state, 'Gather driftwood — hold E by the glowing log.');
  } else if (stage === 'craft') {
    state.day = 1;
    state.cycleT = 55; // afternoon, warm light
    state.health = 74;
    state.hunger = 52;
    state.fuel = 58;
    state.inventory = { wood: 8, stone: 3, berries: 6, fish: 1, fibre: 4 };
    state.gathered = { wood: 8, stone: 3, berries: 6, fish: 1, fibre: 4 };
    state.torchLit = true;
    state.walls = 2; // the ring stands behind the bench, built not listed
    state.wallsBuilt = 2;
    state.crafted = 3;
    state.snareSet = true;
    player.x = BENCH.x - 70;
    player.y = BENCH.y + 30;
    player.face = 1;
    state.craftOpen = true;
    // Tight on the bench: keeper and bench left, beacon fire glowing behind.
    frameCamera(game, BENCH.x, BENCH.y, 700, 380);
    setMessage(state, 'Craft at the workbench — torch, snare, wall or meal.');
  } else if (stage === 'night') {
    state.day = 4;
    state.cycleT = 130; // deep night
    state.health = 34; // night four has cost the keeper dearly
    state.hunger = 31;
    state.fuel = 22; // fuel gauge low, tension visible
    state.inventory = { wood: 2, stone: 5, berries: 1, fish: 3, fibre: 1 };
    state.gathered = { wood: 26, stone: 9, berries: 12, fish: 6, fibre: 8 };
    state.torchLit = true;
    state.walls = 2;
    state.wallsBuilt = 2;
    state.rain = 0.7;
    weather.rainTarget = 0.7; // the rain pass reads this, not state.rain
    player.x = BEACON.x + 70;
    player.y = BEACON.y + 80;
    player.face = -1;
    state.swing = 0.2;
    spawnWisps(wisps, 4, 8);
    const spots = [
      [-170, -50, 23], [180, -40, 22], [-120, 150, 17], [150, 160, 16],
      [-50, -190, 16], [110, -170, 15], [-210, 40, 16], [220, 70, 15],
    ];
    wisps.forEach((w, i) => {
      const s = spots[i % spots.length];
      w.x = BEACON.x + s[0];
      w.y = BEACON.y + s[1];
      w.radius = s[2];
    });
    // Tight on the keeper: wisps ring the frame instead of dotting the edge.
    frameCamera(game, player.x, player.y, 640, 360);
    setMessage(state, 'Night four — hold the light! Feed the fire (F).');
  } else if (stage === 'win') {
    state.day = 6;
    state.cycleT = 4; // dawn
    state.mode = 'won';
    state.won = true;
    state.nightsSurvived = 5;
    state.fuel = 40;
    state.inventory = { wood: 4, stone: 6, berries: 2, fish: 4, fibre: 2 };
    state.gathered = { wood: 34, stone: 11, berries: 15, fish: 8, fibre: 10 };
    state.wispsSlain = 9;
    state.crafted = 7;
    player.x = 1420;
    player.y = 940;
    player.face = -1;
    state.boatX = 1150;
    // Frame keeper and rescue boat together at the shore.
    frameCamera(game, 1280, 950, 640, 400);
    setMessage(state, 'Rescued! The boat came at dawn of day six.');
  }
}
