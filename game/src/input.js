// Pointer and keyboard input: which bed, seed card, tool or button a click lands on, and
// the keys that switch tools, end the day and restart. Coordinates arrive in the game's
// logical 1280x720 space (main.js scales the pointer down from the window).

import { CROP_ORDER } from './crops.js';
import { TOOL_HARVEST, TOOL_SEED, TOOL_WATER, buySeed, dismissSettlement, endDay, harvest, plant, water } from './garden.js';
import { CONTINUE_RECT, RESTART_RECT, bedAt, buyButtonAt, endDayAt, shopCardAt, toolAt } from './render.js';
import { sfx, unlockAudio } from './audio.js';

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * Handle a click at logical (x, y). `game` carries { state, screen, setScreen, random, onPlant,
 * onWater, onHarvest, onEndDay, onRestart } and a `say(text)` to show a hint. Returns true
 * when the click did something.
 */
export function handleClick(game, x, y) {
  unlockAudio();
  const { state } = game;
  if (game.screen === 'title') {
    game.setScreen('play');
    sfx.click();
    return true;
  }
  if (state.settlement) {
    if (state.settlement.gameOver) {
      if (inside(RESTART_RECT, x, y)) {
        game.onRestart();
        return true;
      }
      return false;
    }
    if (inside(CONTINUE_RECT, x, y)) {
      dismissSettlement(state);
      sfx.click();
      return true;
    }
    return false;
  }
  const buy = buyButtonAt(x, y);
  if (buy >= 0) {
    const crop = CROP_ORDER[buy];
    const result = buySeed(state, crop);
    if (result.ok) {
      state.seedPick = crop;
      state.tool = TOOL_SEED;
      sfx.coin();
      game.say(`Bought 1 ${crop} seed.`);
    } else {
      sfx.error();
      game.say(result.reason);
    }
    return true;
  }
  const card = shopCardAt(x, y);
  if (card >= 0) {
    state.seedPick = CROP_ORDER[card];
    state.tool = TOOL_SEED;
    sfx.click();
    return true;
  }
  const tool = toolAt(x, y);
  if (tool !== null) {
    state.tool = tool;
    sfx.click();
    return true;
  }
  if (endDayAt(x, y)) {
    game.onEndDay();
    return true;
  }
  const bed = bedAt(x, y);
  if (bed >= 0) {
    if (state.tool === TOOL_SEED) {
      const result = plant(state, bed);
      if (result.ok) {
        sfx.plant();
        game.say(`Planted ${state.seedPick}. Water it tonight!`);
      } else {
        sfx.error();
        game.say(result.reason);
      }
    } else if (state.tool === TOOL_WATER) {
      const result = water(state, bed);
      if (result.ok) {
        sfx.water();
        game.say('Watered. The soil is soaked.');
      } else {
        sfx.error();
        game.say(result.reason);
      }
    } else if (state.tool === TOOL_HARVEST) {
      const result = harvest(state, bed);
      if (result.ok) {
        sfx.harvest();
        sfx.coin();
        game.say(`Picked and sold for ${result.earned}¢!`);
      } else {
        sfx.error();
        game.say(result.reason);
      }
    }
    return true;
  }
  return false;
}

/** Handle a key press. `game` is the same object handleClick takes. */
export function handleKey(game, key) {
  unlockAudio();
  const { state } = game;
  if (game.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      game.setScreen('play');
      sfx.click();
    }
    return;
  }
  if (state.settlement) {
    if (key === ' ' || key === 'Enter') {
      if (state.settlement.gameOver) game.onRestart();
      else dismissSettlement(state);
      sfx.click();
    } else if (key === 'r' || key === 'R') {
      if (state.settlement.gameOver) game.onRestart();
    }
    return;
  }
  if (key >= '1' && key <= '5') {
    state.seedPick = CROP_ORDER[Number(key) - 1];
    state.tool = TOOL_SEED;
    sfx.click();
    return;
  }
  if (key === 'c' || key === 'C') {
    state.tool = TOOL_WATER;
    sfx.click();
    return;
  }
  if (key === 'h' || key === 'H') {
    state.tool = TOOL_HARVEST;
    sfx.click();
    return;
  }
  if (key === ' ') {
    game.onEndDay();
  }
}
