// Tidehollow Beacon — staging: ?stage= drives the game into a chosen
// state so each screenshot is a real render of the game's own code.
// stage=dusk | day | craft | night | win (or 1..4). No stage = normal play.

import { BEACON, BENCH } from './config.js';
import { setMessage } from './state.js';
import { spawnWisps } from './wisps.js';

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
  const { state, player, wisps, nodes } = game;
  if (stage === 'dusk') {
    state.day = 2;
    state.cycleT = 88; // dusk light, sun low
    state.fuel = 82;
    state.inventory = { wood: 6, stone: 4, berries: 5, fish: 2, fibre: 3 };
    state.gathered = { wood: 14, stone: 4, berries: 8, fish: 2, fibre: 3 };
    state.torchLit = true;
    state.walls = 1;
    state.wallsBuilt = 1;
    player.x = BEACON.x + 96;
    player.y = BEACON.y + 60;
    player.face = -1;
    state.swing = 0.18;
    spawnWisps(wisps, 2, 3);
    // Place the three wisps at the light's edge, outside the palisade's
    // reach (210) so none shatters the wall before the shot is taken.
    wisps[0].x = BEACON.x - 260; wisps[0].y = BEACON.y - 60;
    wisps[1].x = BEACON.x + 280; wisps[1].y = BEACON.y - 40;
    wisps[2].x = BEACON.x + 80; wisps[2].y = BEACON.y - 290;
    setMessage(state, 'Dusk — hold the light. Feed the fire, swing the torch.');
  } else if (stage === 'day') {
    state.day = 1;
    state.cycleT = 30; // bright midday
    state.fuel = 64;
    state.inventory = { wood: 5, stone: 2, berries: 3, fish: 0, fibre: 2 };
    state.gathered = { wood: 5, stone: 2, berries: 3, fish: 0, fibre: 2 };
    player.x = 1010;
    player.y = 700;
    player.face = 1;
    const log = nodes.find((n) => n.pulse);
    if (log) state.gatherTarget = log;
    setMessage(state, 'Gather driftwood — hold E by the glowing log.');
  } else if (stage === 'craft') {
    state.day = 1;
    state.cycleT = 55; // afternoon, warm light
    state.fuel = 58;
    state.inventory = { wood: 8, stone: 3, berries: 6, fish: 1, fibre: 4 };
    state.gathered = { wood: 8, stone: 3, berries: 6, fish: 1, fibre: 4 };
    state.torchLit = true;
    player.x = BENCH.x - 70;
    player.y = BENCH.y + 30;
    player.face = 1;
    state.craftOpen = true;
    setMessage(state, 'Craft at the workbench — torch, snare, wall or meal.');
  } else if (stage === 'night') {
    state.day = 4;
    state.cycleT = 130; // deep night
    state.fuel = 22; // fuel gauge low, tension visible
    state.inventory = { wood: 2, stone: 5, berries: 1, fish: 3, fibre: 1 };
    state.gathered = { wood: 26, stone: 9, berries: 12, fish: 6, fibre: 8 };
    state.torchLit = true;
    state.walls = 1;
    state.rain = 0.7;
    player.x = BEACON.x + 70;
    player.y = BEACON.y + 80;
    player.face = -1;
    state.swing = 0.2;
    spawnWisps(wisps, 4, 8);
    const spots = [
      [-230, -60], [240, -30], [-160, 180], [190, 190],
      [-40, -240], [120, -200], [-260, 60], [270, 90],
    ];
    wisps.forEach((w, i) => {
      const s = spots[i % spots.length];
      w.x = BEACON.x + s[0];
      w.y = BEACON.y + s[1];
    });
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
    setMessage(state, 'Rescued! The boat came at dawn of day six.');
  }
}
