// Tidehollow Beacon — tuning, palette and shared constants.
// One place for every number the other modules read, so balancing is a
// single-file job and no module hides a magic value of its own.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// World: a tidal islet floating in open sea. The camera shows a window of it.
export const WORLD_W = 1760;
export const WORLD_H = 1240;
export const BEACON = { x: 880, y: 600 };
export const BENCH = { x: 800, y: 690 };
export const FISH_SPOT = { x: 1560, y: 980 };

// A full day-night cycle, in real seconds. Day is the first half.
export const DAY_LENGTH = 96;
export const NIGHT_LENGTH = 84;
export const CYCLE_LENGTH = DAY_LENGTH + NIGHT_LENGTH;
export const TOTAL_NIGHTS = 5;

// The keeper's body.
export const PLAYER_RADIUS = 17;
export const WALK_SPEED = 175;
export const RUN_SPEED = 252;
export const ACCEL = 1500;
export const FRICTION = 1100;

// Needs. Hunger drains all the time; starving eats health instead.
export const HUNGER_DRAIN = 100 / 300; // per second, idle
export const HUNGER_DRAIN_WORK = 100 / 190; // while running or gathering
export const STARVE_DAMAGE = 2.2; // health per second while hungry
export const COLD_DAMAGE = 3.4; // health per second outside light at night
export const FIRE_HEAL = 1.6; // health per second near a fed fire
export const MEAL_HEAL = 6; // health on eating a cooked meal

// The beacon fire. Fuel drains always, faster after dark.
export const FUEL_MAX = 100;
export const FUEL_DRAIN_DAY = 100 / 170;
export const FUEL_DRAIN_NIGHT = 100 / 95;
export const WOOD_FUEL = 26; // fuel one log of wood adds
export const LIGHT_BASE = 150; // light radius with a cold fire
export const LIGHT_PER_FUEL = 1.15; // extra radius per fuel point
export const TORCH_LIGHT = 95; // extra radius while a torch is lit

// Gathering.
export const GATHER_TIME = 0.9; // seconds of holding E per yield
export const NODE_YIELD = { wood: 2, stone: 2, berries: 3, fibre: 2, fish: 2 };
export const NODE_REGROW = 45; // seconds before a picked node returns

// Wisps.
export const WISP_TOUCH_DAMAGE = 12;
export const WISP_BASE_SPEED = 34;

// Crafting recipes: what each item costs and what it does.
export const RECIPES = [
  { id: 'torch', name: 'Torch', cost: { wood: 2, fibre: 1 }, desc: 'Wider light. Click to swing and scatter wisps.' },
  { id: 'snare', name: 'Snare', cost: { fibre: 2, wood: 1 }, desc: 'Set at the fishing spot. Catches fish on its own.' },
  { id: 'wall', name: 'Palisade wall', cost: { wood: 4 }, desc: 'A wall ring by the beacon. Stops one wisp, once.' },
  { id: 'meal', name: 'Cooked meal', cost: { berries: 3 }, desc: 'Cooked at the fire. Restores 45 hunger, 6 health.' },
];

// Palette: sage grass, sand shore, slate rock, teal water, warm fire.
export const PALETTE = {
  seaDeep: '#0e3a44',
  sea: '#14606b',
  seaLight: '#1d7d84',
  sand: '#d9c48f',
  sandWet: '#bfa878',
  grass: '#7fae62',
  grassDark: '#5d8a4a',
  grassLight: '#9cc47e',
  rock: '#6d7683',
  rockDark: '#4c545f',
  wood: '#8a6a42',
  woodDark: '#6b4f30',
  fire: '#ffb347',
  fireHot: '#ffe08a',
  ember: '#ff7b2f',
  wisp: '#cfe8e2',
  wispEye: '#7fe0c3',
  keeper: '#e8b64c',
  keeperDark: '#a67c2e',
  cloak: '#3e6b8a',
  hudPlate: 'rgba(10, 22, 24, 0.72)',
  hudEdge: 'rgba(255, 224, 138, 0.55)',
  text: '#f4ead2',
  textDim: '#c9bd9c',
};
