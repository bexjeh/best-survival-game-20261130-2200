// Tidehollow Beacon — the beacon fire, its light, and the day-night
// cycle. The fire is the game's central choice: wood spent on fuel cannot
// become walls or torches, and the light radius is the only safe ground.

import {
  BEACON, COLD_DAMAGE, CYCLE_LENGTH, DAY_LENGTH, FIRE_HEAL, FUEL_DRAIN_DAY,
  FUEL_DRAIN_NIGHT, FUEL_MAX, STARVE_DAMAGE, WOOD_FUEL,
} from './config.js';
import { isNight, lightRadius, setBanner, setMessage } from './state.js';

export function fireRadius(state) {
  return lightRadius(state);
}

export function updateFireAndCycle(state, dt, player, wisps, sfx, particles) {
  const wasNight = isNight(state);
  state.cycleT += dt;
  state.time += dt;

  // Fuel drains constantly, faster after dark.
  if (state.fireLit && state.fuel > 0) {
    state.fuel -= (isNight(state) ? FUEL_DRAIN_NIGHT : FUEL_DRAIN_DAY) * dt;
    if (state.fuel <= 0) {
      state.fuel = 0;
      setMessage(state, 'The beacon fire went out! Feed it wood (F).', 5);
      sfx.fireOut();
    }
  }

  // Dusk warning the moment night begins.
  if (!wasNight && isNight(state)) {
    setBanner(state, 'DUSK — the mist is coming', 'Get inside the light. Feed the fire.', 3.5);
    sfx.dusk();
  }

  // Dawn: the cycle rolls over into a new day.
  if (state.cycleT >= CYCLE_LENGTH) {
    state.cycleT = 0;
    state.day += 1;
    state.nightsSurvived += 1;
    if (state.day > 5) {
      // Dawn of day six: the rescue boat arrives.
      state.mode = 'won';
      state.won = true;
      sfx.dawn();
      return;
    }
    setBanner(
      state,
      `DAWN OF DAY ${state.day} — you survived night ${state.day - 1}`,
      state.day <= 5 ? `${5 - (state.day - 1)} night${5 - (state.day - 1) === 1 ? '' : 's'} until the rescue boat.` : '',
      4,
    );
    // A small dawn gift: a little hunger back, the morning is kind.
    state.hunger = Math.min(100, state.hunger + 8);
    sfx.dawn();
  }

  // Needs: hunger always drains; starving drains health.
  const working = player.moving || state.gatherTarget !== null;
  state.hunger -= (working ? 100 / 190 : 100 / 300) * dt;
  if (state.hunger <= 0) {
    state.hunger = 0;
    state.health -= STARVE_DAMAGE * dt;
  }

  // Cold: outside the light at night, health drains. Near a fed fire it heals.
  const distBeacon = Math.hypot(player.x - BEACON.x, player.y - BEACON.y);
  const inLight = state.fireLit && state.fuel > 0 && distBeacon < lightRadius(state);
  if (isNight(state) && !inLight) {
    state.health -= COLD_DAMAGE * dt;
    if (Math.random() < dt * 2) particles.burst(player.x, player.y - 14, 1, '#9fc8d8', 20);
  } else if (inLight && state.health < 100) {
    state.health = Math.min(100, state.health + FIRE_HEAL * dt);
  }

  if (state.health <= 0) {
    state.health = 0;
    state.mode = 'lost';
    state.lost = true;
    sfx.lost();
  }
}

// Feed the fire from the inventory. F is the feed key anywhere on the islet.
export function feedFire(state, particles, sfx, player) {
  if (state.inventory.wood <= 0) {
    setMessage(state, 'No wood — gather driftwood first (hold E).');
    sfx.deny();
    return;
  }
  state.inventory.wood -= 1;
  state.fuel = Math.min(FUEL_MAX, state.fuel + WOOD_FUEL);
  state.fireLit = true;
  state.stats.feeds += 1;
  particles.burst(BEACON.x, BEACON.y - 56, 16, '#ffb347', 120);
  particles.popText(BEACON.x, BEACON.y - 100, `+${WOOD_FUEL} fuel`);
  sfx.feed();
  setMessage(state, `Fire fed — fuel ${Math.round(state.fuel)}%.`, 2.5);
}

// How dark is it, 0 (midday) to 1 (midnight)? Drives the night overlay.
// Dusk starts dimming sixteen seconds before nightfall and reaches well
// past half-dark by the time the wisps arrive, so dusk reads as dusk.
export function darkness(state) {
  const t = state.cycleT;
  if (t < DAY_LENGTH - 16) return 0;
  if (t < DAY_LENGTH) return (t - (DAY_LENGTH - 16)) / 16 * 0.65;
  if (t < DAY_LENGTH + 10) return 0.65 + ((t - DAY_LENGTH) / 10) * 0.25;
  if (t < CYCLE_LENGTH - 14) return 0.9;
  return 0.9 * (1 - (t - (CYCLE_LENGTH - 14)) / 14);
}

// Sun and moon arc across the top of the sky, for the HUD clock dial.
export function sunMoon(state) {
  const p = state.cycleT / CYCLE_LENGTH; // 0 dawn, 0.5 dusk, 1 next dawn
  const angle = Math.PI * (1 - p); // rises left, sets right
  return {
    sunX: 640 + Math.cos(angle) * 420,
    sunY: 120 - Math.sin(angle) * 70,
    sunUp: p < 0.5,
    moonX: 640 + Math.cos(angle + Math.PI) * 420,
    moonY: 120 - Math.sin(angle + Math.PI) * 70,
  };
}
