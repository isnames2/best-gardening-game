// Every tuning number and colour in one place. The garden is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Days in each season; a year is 4 seasons x 5 days = 20 days. */
export const DAYS_PER_SEASON = 5;
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 20;

/** Coins the gardener starts with, and the seeds in the starting pouch. */
export const START_COINS = 40;
export const START_SEEDS = { pea: 3, carrot: 2, tomato: 0, corn: 0, pumpkin: 0 };

/** How much a bed dries each day, and the moisture a watering restores it to. */
export const MOISTURE_DRY_PER_DAY = 50;
export const MOISTURE_WATERED = 100;
/** A bed needs at least this moisture at day's end for its crop to grow that day. */
export const MOISTURE_GROW_MIN = 40;

/** Chance a day brings rain, which waters every bed for free. */
export const RAIN_CHANCE = 0.2;

/** Pours the watering can holds each day; it refills at dawn (and in the rain). */
export const WATER_TANK = 6;

/** Season bonus: the featured crop of the current season sells for this multiplier. */
export const SEASON_BONUS = 2;

export const PALETTE = {
  backdrop: '#20261c',
  sky: '#2c3a26',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4a2f1a',
  bedEdge: '#8a6a44',
  grass: '#3f6b2f',
  grassLight: '#4d7d38',
  leaf: '#58a34a',
  leafDark: '#3e7d33',
  stem: '#4c8a3f',
  panel: '#f3e9d2',
  panelDark: '#e2d3ae',
  ink: '#2e2a1e',
  muted: '#7a6f57',
  coin: '#f2c94c',
  water: '#5aa9e6',
  waterDark: '#2f7fc4',
  red: '#d95f4b',
  highlight: '#ffe9a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'four-season-plot.best';
