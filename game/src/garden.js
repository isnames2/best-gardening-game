// The garden itself: beds, days, seasons, coins, seeds and harvests. Pure state and rules;
// nothing here draws anything, so the simulation can be stepped headlessly for screenshots.

import {
  DAYS_PER_SEASON,
  MOISTURE_DRY_PER_DAY,
  MOISTURE_GROW_MIN,
  MOISTURE_WATERED,
  RAIN_CHANCE,
  SEASON_DAYS,
  START_COINS,
  START_SEEDS,
  WATER_TANK,
} from './config.js';
import { CROPS, CROP_ORDER, seasonCrop, sellPrice } from './crops.js';

/** Beds in the patch: 4 columns by 3 rows. */
export const BED_COUNT = 12;
export const BED_COLS = 4;
export const BED_ROWS = 3;

/** Tools the player can hold. */
export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** A fresh garden: Spring day 1, a pouch of starter seeds, empty beds. */
export function createGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, growth: 0, moisture: 30, watered: false });
  }
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = START_SEEDS[id] ?? 0;
    harvest[id] = 0;
  }
  return {
    day: 1,
    coins: START_COINS,
    seeds,
    harvest,
    beds,
    tool: TOOL_SEED,
    seedPick: 'pea',
    totalEarned: 0,
    totalHarvested: 0,
    earnedToday: 0,
    harvestedToday: 0,
    /** Pours left in the can today; it refills at dawn. */
    waterLeft: WATER_TANK,
    over: false,
    // The last day's settlement, shown until the player continues.
    settlement: null,
  };
}

/** Is this bed's crop ready to pick? */
export function isMature(bed) {
  return bed.crop !== null && bed.growth >= 1;
}

/** Growth stage 0..3 for drawing: seed, sprout, growing, ready. */
export function growthStage(bed) {
  if (bed.crop === null) return -1;
  if (bed.growth >= 1) return 3;
  if (bed.growth >= 0.66) return 2;
  if (bed.growth >= 0.33) return 1;
  return 0;
}

/** Coins on hand plus a bonus per harvest: the score the top bar shows. */
export function score(state) {
  return state.coins + state.totalHarvested * 5;
}

export function seedsTotal(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.seeds[id], 0);
}

export function harvestTotal(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.harvest[id], 0);
}

/** Plant the picked seed in an empty bed. Returns { ok, reason? }. */
export function plant(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.crop !== null) return { ok: false, reason: 'Bed already planted' };
  const crop = CROPS[state.seedPick];
  if (state.seeds[crop.id] <= 0) return { ok: false, reason: `No ${crop.name} seeds left` };
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.growth = 0;
  return { ok: true };
}

/** Buy one seed of the given crop. Returns { ok, reason? }. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) return { ok: false, reason: 'Not enough coins' };
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  return { ok: true };
}

/** Water a bed: one pour from the can, its soil is soaked, so the crop can grow tonight. */
export function water(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.crop === null) return { ok: false, reason: 'Nothing planted here' };
  if (state.waterLeft <= 0) return { ok: false, reason: 'The can is empty — it refills at dawn' };
  if (bed.moisture >= MOISTURE_WATERED) return { ok: false, reason: 'Already soaked' };
  state.waterLeft -= 1;
  bed.moisture = MOISTURE_WATERED;
  bed.watered = true;
  return { ok: true };
}

/** Pick a ripe crop: it sells at once (double in its season) and joins the harvest. */
export function harvest(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!isMature(bed)) return { ok: false, reason: 'Not ripe yet' };
  const crop = CROPS[bed.crop];
  const earned = sellPrice(crop, seasonOf(state.day));
  state.coins += earned;
  state.totalEarned += earned;
  state.earnedToday += earned;
  state.totalHarvested += 1;
  state.harvestedToday += 1;
  state.harvest[crop.id] += 1;
  bed.crop = null;
  bed.growth = 0;
  bed.moisture = 30;
  bed.watered = false;
  return { ok: true, earned };
}

/**
 * End the day: crops in moist soil grow, soil dries, rain may soak every bed, the season
 * may turn, and after Winter day 5 the year ends. Returns the settlement to show.
 */
export function endDay(state, random) {
  const earned = state.earnedToday;
  const harvested = state.harvestedToday;
  state.earnedToday = 0;
  state.harvestedToday = 0;
  const rained = random() < RAIN_CHANCE;
  if (rained) state.waterLeft = WATER_TANK;
  for (const bed of state.beds) {
    if (rained) bed.moisture = MOISTURE_WATERED;
    if (bed.crop !== null) {
      const crop = CROPS[bed.crop];
      if (bed.moisture >= MOISTURE_GROW_MIN) bed.growth = Math.min(1, bed.growth + 1 / crop.growDays);
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DRY_PER_DAY);
    bed.watered = false;
  }
  const seasonBefore = seasonOf(state.day);
  const wasLastDay = state.day >= SEASON_DAYS;
  if (!wasLastDay) {
    state.day += 1;
    state.waterLeft = WATER_TANK;
  }
  const seasonAfter = seasonOf(state.day);
  const settlement = {
    earned,
    harvested,
    rained,
    seasonChanged: seasonAfter !== seasonBefore,
    newSeason: seasonAfter,
    gameOver: wasLastDay,
  };
  state.settlement = settlement;
  if (wasLastDay) state.over = true;
  return settlement;
}

/** Clear the settlement panel and keep playing. */
export function dismissSettlement(state) {
  state.settlement = null;
}
