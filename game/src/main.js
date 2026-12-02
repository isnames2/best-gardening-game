// The game loop: boot, the title screen, play, the day's settlement and the year's end.
// A ?shot= query stages a deterministic screenshot scene instead of the title screen;
// a ?seed= query picks the random seed (default 7). The canvas is a fixed 1280x720 area
// scaled to the window, so pointer positions are scaled back down before hit-testing.

import { BEST_KEY, FIELD } from './config.js';
import { createGarden, endDay } from './garden.js';
import { handleClick, handleKey } from './input.js';
import { draw } from './render.js';
import { makeRandom } from './random.js';
import { freshState, stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const random = makeRandom(seed);
const shotName = params.get('shot');

let state = createGarden();
let screen = 'title';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}
let message = 'Plant seeds, water them, pick them ripe — and mind what each season rewards.';
let messageUntil = 0;
let hover = null;
let time = 0;

function say(text) {
  message = text;
  messageUntil = time + 4;
  if (status) status.textContent = text;
}

function setScreen(next) {
  screen = next;
}

function onEndDay() {
  if (state.settlement) return;
  const settlement = endDay(state, random);
  if (settlement.rained) sfx.rain();
  else sfx.dayEnd();
  if (settlement.gameOver) {
    const finalScore = state.coins + state.totalHarvested * 5;
    if (finalScore > best) {
      best = finalScore;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Private browsing: the best score simply does not persist.
      }
    }
    say(`The year is done! Final score ${finalScore}.`);
  } else {
    say(`Day ${state.day - 1} is over. ${settlement.rained ? 'Rain soaked every bed!' : 'Crops grew overnight.'}`);
  }
}

function onRestart() {
  state = createGarden();
  screen = 'play';
  say('A fresh year, a fresh patch. Plant something!');
}

const game = {
  get state() { return state; },
  get screen() { return screen; },
  setScreen,
  random,
  say,
  onEndDay,
  onRestart,
};

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  hover = toLogical(event);
});

canvas.addEventListener('pointerdown', (event) => {
  const point = toLogical(event);
  hover = point;
  handleClick(game, point.x, point.y);
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(game, event.key);
});

// A screenshot scene plays the real game forward and freezes on one frame.
if (shotName) {
  state = freshState();
  const staged = stageShot(shotName, state, random);
  screen = staged.screen;
  hover = staged.hover;
  if (state.settlement && state.settlement.gameOver) {
    const finalScore = state.coins + state.totalHarvested * 5;
    if (finalScore > best) best = finalScore;
  }
  message = 'Four-Season Plot — plant, water, harvest.';
}

let last = performance.now();
function frame(now) {
  const delta = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += delta;
  if (time > messageUntil && messageUntil > 0) {
    message = 'Plant seeds, water them, pick them ripe — and mind what each season rewards.';
    messageUntil = 0;
  }
  draw(ctx, state, { screen, hover, message, time, best });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
