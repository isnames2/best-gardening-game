// The screenshot scenes behind ?shot=garden|start|tend|harvest|settle. Each one plays the
// real rules forward from a fresh garden for a fixed number of days, steered by a simple
// autopilot (plant the season's star and fast crops, water every thirsty bed, pick what is
// ripe, end the day), so each frame is what a real game looks like and the same seed always
// gives the same frame.

import { CROPS, CROP_ORDER, seasonCrop } from './crops.js';
import { buySeed, createGarden, endDay, harvest, isMature, plant, seasonOf, water } from './garden.js';
import { bedRect } from './render.js';

/** One autopilot day: pick ripe crops, plant where there is room, water what the can allows. */
function autopilotDay(state, random, doHarvest = true) {
  // Pick what is ripe first.
  if (doHarvest) {
    for (let i = 0; i < state.beds.length; i += 1) {
      if (isMature(state.beds[i])) harvest(state, i);
    }
  }
  // Plant a few beds a day, rotating crops so the patch holds every age at once: the
  // season's star leads, then the others in turn. (Planting everything at once would
  // ripen in one wave and leave the patch bare between waves.)
  const featured = seasonCrop(seasonOf(state.day));
  const order = featured ? [featured.id, ...CROP_ORDER.filter((id) => id !== featured.id)] : [...CROP_ORDER];
  let plantedToday = 0;
  for (let i = 0; i < state.beds.length && plantedToday < 4; i += 1) {
    const bed = state.beds[i];
    if (bed.crop !== null) continue;
    // Try crops in rotation from today's offset; fall back to any seed on hand.
    // (Keep at least 10 coins in hand, so the top bar never reads broke.)
    for (let k = 0; k < order.length; k += 1) {
      const id = order[(plantedToday + state.day + k) % order.length];
      if (state.seeds[id] <= 0 && state.coins - CROPS[id].seedCost >= 10) buySeed(state, id);
      if (state.seeds[id] <= 0) continue;
      state.seedPick = id;
      if (plant(state, i).ok) { plantedToday += 1; break; }
    }
  }
  // Water the thirstiest beds first (closest to ripe wins), until the can runs dry.
  const thirsty = state.beds
    .map((bed, i) => ({ bed, i }))
    .filter(({ bed }) => bed.crop !== null && bed.moisture < 100)
    .sort((a, b) => (b.bed.growth - a.bed.growth) || (CROPS[b.bed.crop].sellPrice - CROPS[a.bed.crop].sellPrice));
  for (const { i } of thirsty) {
    if (state.waterLeft <= 0) break;
    water(state, i);
  }
}

/** Play `days` autopilot days from the state's current day. `skipLast` trailing days are
 *  played without picking, so their ripe crops are left standing for the frame. */
function playDays(state, random, days, skipLast = 0) {
  for (let d = 0; d < days; d += 1) {
    autopilotDay(state, random, d < days - skipLast);
    endDay(state, random);
    if (state.settlement) state.settlement = null;
    if (state.over) break;
  }
}

function bedCentre(index) {
  const rect = bedRect(index);
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

/**
 * Set `state` to the named scene and return { screen, hover } for the frame: the screen to
 * draw over it, and where the mouse sits (so the watering can shows in hand).
 */
export function stageShot(name, state, random) {
  if (name === 'start') {
    // Title screen over a young garden: a few beds just planted and watered.
    state.seedPick = 'pea';
    plant(state, 0);
    plant(state, 1);
    state.seedPick = 'carrot';
    plant(state, 5);
    water(state, 0);
    water(state, 1);
    water(state, 5);
    return { screen: 'title', hover: bedCentre(1) };
  }
  if (name === 'tend') {
    // Day 4, Spring: beds at mixed stages, can in hand over a thirsty bed.
    playDays(state, random, 3, 1);
    state.tool = 'water';
    return { screen: 'play', hover: bedCentre(6) };
  }
  if (name === 'harvest') {
    // Day 13, Autumn: pumpkins and tomatoes ripe and standing, basket filling.
    playDays(state, random, 12, 2);
    state.tool = 'harvest';
    return { screen: 'play', hover: bedCentre(2) };
  }
  if (name === 'settle') {
    // The last day: the year's final settlement, score on show.
    playDays(state, random, 19);
    autopilotDay(state, random);
    endDay(state, random);
    return { screen: 'play', hover: null };
  }
  // Default (cover): day 6, Summer's first day — beds at every stage, can in hand.
  playDays(state, random, 5, 1);
  state.tool = 'water';
  return { screen: 'play', hover: bedCentre(9) };
}

/** A fresh state for staging, so the live game is untouched. */
export function freshState() {
  return createGarden();
}
