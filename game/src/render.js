// Every pixel the player sees: the top bar, the seed shop, the beds, the calendar, the
// harvest basket, the tools, the day's settlement and the title and final screens. The
// garden is a fixed 1280x720 logical area; the canvas scales it to the window.

import { FIELD, PALETTE, WATER_TANK } from './config.js';
import { CROPS, CROP_ORDER, seasonCrop } from './crops.js';
import { BED_COLS, BED_ROWS, growthStage, isMature, score, seasonOf, dayInSeason } from './garden.js';

// ---- layout (logical pixels) ----
export const TOP_BAR = { x: 0, y: 0, w: FIELD.width, h: 64 };
export const SHOP = { x: 16, y: 80, w: 180, h: 532 };
export const GARDEN_AREA = { x: 220, y: 84, w: 664, h: 556 };
export const SIDE = { x: 908, y: 80, w: 356, h: 544 };
export const HINT_BAR = { x: 0, y: 660, w: FIELD.width, h: 52 };

const BED_W = 152;
const BED_H = 168;
const BED_GAP_X = 18;
const BED_GAP_Y = 16;

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: GARDEN_AREA.x + col * (BED_W + BED_GAP_X),
    y: GARDEN_AREA.y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function shopCardRect(index) {
  return { x: SHOP.x, y: SHOP.y + 28 + index * 104, w: SHOP.w, h: 96 };
}

export function buyButtonRect(index) {
  const card = shopCardRect(index);
  return { x: card.x + card.w - 62, y: card.y + card.h - 30, w: 54, h: 22 };
}

export const TOOL_BUTTONS = [
  { id: 'seed', label: 'Seeds', key: '1-5' },
  { id: 'water', label: 'Water', key: 'C' },
  { id: 'harvest', label: 'Harvest', key: 'H' },
];

export function toolButtonRect(index) {
  return { x: SIDE.x + index * 122, y: 456, w: 112, h: 56 };
}

export const END_DAY_RECT = { x: SIDE.x, y: 556, w: SIDE.w, h: 68 };
export const CONTINUE_RECT = { x: 540, y: 470, w: 200, h: 52 };
export const RESTART_RECT = { x: 540, y: 440, w: 200, h: 52 };

// ---- hit testing ----
function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function bedAt(x, y) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    if (inside(bedRect(i), x, y)) return i;
  }
  return -1;
}

export function shopCardAt(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(shopCardRect(i), x, y)) return i;
  }
  return -1;
}

export function buyButtonAt(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(buyButtonRect(i), x, y)) return i;
  }
  return -1;
}

export function toolAt(x, y) {
  for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
    if (inside(toolButtonRect(i), x, y)) return TOOL_BUTTONS[i].id;
  }
  return null;
}

export function endDayAt(x, y) {
  return inside(END_DAY_RECT, x, y);
}

// ---- small drawing helpers ----
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8912a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a6d1a';
  ctx.font = `700 ${r}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

// ---- plants: one recognisable shape per crop and stage ----
function drawPlant(ctx, crop, stage, cx, baseY, time) {
  const sway = Math.sin(time * 1.4 + cx) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = crop.fruit;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves on a short stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(-9, -20, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(9, -20, 10, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    // Growing: the crop's own bush, no fruit yet.
    drawBush(ctx, crop, 0.7);
  } else {
    // Ready: full plant, fruit showing, golden glow and a "!" bubble.
    const pulse = 1 + Math.sin(time * 3) * 0.04;
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7 + Math.sin(time * 3) * 0.2;
    ctx.beginPath();
    ctx.arc(0, -34, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawBush(ctx, crop, 1);
    drawFruit(ctx, crop);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(30, -78, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2a1e';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 30, -77);
  }
  ctx.restore();
}

function drawBush(ctx, crop, scale) {
  ctx.fillStyle = crop.leaf;
  if (crop.id === 'corn') {
    // Tall stalk with long leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -64 * scale);
    ctx.stroke();
    for (const [dx, dy, rot] of [[-16, -30, -0.9], [16, -40, 0.9], [-14, -52, -0.7], [14, -58, 0.7]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 16 * scale, 5 * scale, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (crop.id === 'pumpkin') {
    // Wide flat leaves.
    for (const [dx, dy] of [[-20, -14], [0, -22], [20, -14]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 20 * scale, 12 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (crop.id === 'carrot') {
    // Feathery tops.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * scale;
    for (const dx of [-16, -8, 0, 8, 16]) {
      ctx.beginPath();
      ctx.moveTo(dx * 0.5, 0);
      ctx.quadraticCurveTo(dx, -26 * scale, dx * 1.4, -38 * scale);
      ctx.stroke();
    }
    return;
  }
  // Pea vine and tomato bush: rounded leaf clusters.
  for (const [dx, dy, r] of [[-16, -16, 14], [0, -26, 17], [16, -16, 14], [0, -8, 15]]) {
    ctx.beginPath();
    ctx.arc(dx * scale, dy * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.id === 'pea') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(14, -30);
    ctx.quadraticCurveTo(28, -44, 20, -52);
    ctx.stroke();
  }
}

function drawFruit(ctx, crop) {
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'pea') {
    for (const [dx, dy] of [[-18, -22], [4, -34], [18, -18]]) {
      roundRect(ctx, dx - 5, dy - 12, 10, 24, 5);
      ctx.fill();
    }
  } else if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-16, -20], [2, -32], [16, -18]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'corn') {
    for (const [dx, dy] of [[-12, -34], [12, -46]]) {
      roundRect(ctx, dx - 6, dy - 16, 12, 32, 6);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(0, -16, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(dx, -34);
      ctx.quadraticCurveTo(dx * 1.4, -16, dx, 2);
      ctx.stroke();
    }
  } else if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, -2);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
  }
}

// A watering can, tilted when pouring.
function drawCan(ctx, x, y, pouring, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(pouring ? -0.5 : 0);
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#5d8a4c';
  ctx.fillRect(-20, -14, 8, 28);
  ctx.strokeStyle = '#5d8a4c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -8);
  ctx.lineTo(34, -20);
  ctx.stroke();
  ctx.fillStyle = '#5d8a4c';
  ctx.beginPath();
  ctx.arc(36, -21, 5, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    ctx.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(40 + i * 3, -8 + i * 9, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The gardener, standing by the beds with the can in hand.
function drawGardener(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -46, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -48, 11, Math.PI, 0);
  ctx.fill();
  // Head and body.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -38, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a7c59';
  roundRect(ctx, -13, -28, 26, 26, 8);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#5b4a35';
  ctx.fillRect(-11, -4, 8, 10);
  ctx.fillRect(3, -4, 8, 10);
  // Arm holding the can.
  ctx.strokeStyle = '#4a7c59';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -20);
  ctx.lineTo(24, -12);
  ctx.stroke();
  drawCan(ctx, 30, -8, false, 0.7);
  ctx.restore();
}

// ---- panels ----
function drawTopBar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = PALETTE.panelDark;
  ctx.fillRect(0, 60, FIELD.width, 4);
  text(ctx, 'Four-Season Plot', 20, 32, 26, PALETTE.ink, 'left', true);
  const season = seasonOf(state.day);
  const featured = seasonCrop(season);
  text(ctx, `Day ${state.day} of ${20}  ·  ${['Spring', 'Summer', 'Autumn', 'Winter'][season]} ${dayInSeason(state.day)}/5`, 640, 24, 18, PALETTE.ink, 'center', true);
  text(ctx, featured ? `Season star: ${featured.name} sells double` : 'No season star', 640, 46, 13, PALETTE.muted, 'center');
  coinIcon(ctx, 1020, 32, 13);
  text(ctx, `${state.coins}`, 1040, 32, 20, PALETTE.ink, 'left', true);
  // The can's remaining pours for today.
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.arc(1115, 34, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1115, 22);
  ctx.lineTo(1121, 32);
  ctx.lineTo(1109, 32);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${state.waterLeft}/${WATER_TANK}`, 1128, 32, 16, PALETTE.ink, 'left', true);
  text(ctx, `Score ${score(state)}`, 1190, 32, 18, PALETTE.ink, 'left', true);
}

function drawShop(ctx, state) {
  text(ctx, 'Seed Pouch', SHOP.x, SHOP.y + 10, 16, PALETTE.panel, 'left', true);
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const crop = CROPS[CROP_ORDER[i]];
    const card = shopCardRect(i);
    const selected = state.seedPick === crop.id && state.tool === 'seed';
    ctx.fillStyle = selected ? '#fff6d8' : PALETTE.panel;
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.coin;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Sprout preview.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(card.x + 22, card.y + 30, 12, 7, -0.5, 0, Math.PI * 2);
    ctx.ellipse(card.x + 30, card.y + 24, 10, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, card.x + 48, card.y + 18, 16, PALETTE.ink, 'left', true);
    text(ctx, `${crop.growDays} days · sells ${crop.sellPrice}¢`, card.x + 48, card.y + 40, 12, PALETTE.muted);
    text(ctx, crop.season >= 0 ? `★ ${['Spring', 'Summer', 'Autumn', 'Winter'][crop.season]} star` : crop.blurb, card.x + 48, card.y + 58, 12, crop.season === seasonOf(state.day) ? '#b8860b' : PALETTE.muted, 'left', true);
    text(ctx, `Seeds: ${state.seeds[crop.id]}`, card.x + 12, card.y + 80, 13, PALETTE.ink, 'left', true);
    const buy = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? PALETTE.coin : '#cfc4a8';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `Buy ${crop.seedCost}¢`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 11, PALETTE.ink, 'center', true);
  }
  text(ctx, 'Click a card to pick a seed,', SHOP.x, 628, 12, PALETTE.panel);
  text(ctx, 'then click an empty bed.', SHOP.x, 646, 12, PALETTE.panel);
}

function drawCalendar(ctx, state) {
  const box = { x: SIDE.x, y: 80, w: SIDE.w, h: 172 };
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fill();
  text(ctx, 'Season Calendar', box.x + 14, box.y + 16, 16, PALETTE.ink, 'left', true);
  const season = seasonOf(state.day);
  for (let s = 0; s < 4; s += 1) {
    const y = box.y + 44 + s * 30;
    const active = s === season;
    text(ctx, ['Spring', 'Summer', 'Autumn', 'Winter'][s], box.x + 14, y, 14, active ? PALETTE.ink : PALETTE.muted, 'left', active);
    for (let d = 0; d < 5; d += 1) {
      const dayNumber = s * 5 + d + 1;
      const cx = box.x + 96 + d * 26;
      const past = dayNumber < state.day;
      const today = dayNumber === state.day;
      ctx.fillStyle = today ? PALETTE.coin : past ? PALETTE.leaf : '#d8cdb2';
      ctx.beginPath();
      ctx.arc(cx, y, today ? 10 : 8, 0, Math.PI * 2);
      ctx.fill();
      if (today) {
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    const featured = seasonCrop(s);
    text(ctx, featured ? `★ ${featured.name}` : '', box.x + 240, y, 13, PALETTE.muted);
  }
}

function drawHarvest(ctx, state) {
  const box = { x: SIDE.x, y: 268, w: SIDE.w, h: 172 };
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fill();
  text(ctx, 'Harvest Basket', box.x + 14, box.y + 16, 16, PALETTE.ink, 'left', true);
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const crop = CROPS[CROP_ORDER[i]];
    const y = box.y + 40 + i * 24;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(box.x + 24, y, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, box.x + 40, y, 14, PALETTE.ink);
    text(ctx, `× ${state.harvest[crop.id]}`, box.x + box.w - 16, y, 14, PALETTE.ink, 'right', true);
  }
  text(ctx, `Total picked: ${state.totalHarvested}  ·  Earned: ${state.totalEarned}¢`, box.x + 14, box.y + 162, 13, PALETTE.muted);
}

function drawTools(ctx, state) {
  text(ctx, 'Tools', SIDE.x, 448, 16, PALETTE.panel, 'left', true);
  for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
    const tool = TOOL_BUTTONS[i];
    const rect = toolButtonRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#fff6d8' : PALETTE.panel;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = PALETTE.coin;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (tool.id === 'water') drawCan(ctx, rect.x + 26, rect.y + 28, false, 0.8);
    else if (tool.id === 'harvest') {
      ctx.fillStyle = '#8a6a44';
      roundRect(ctx, rect.x + 12, rect.y + 18, 28, 20, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.leaf;
      ctx.beginPath();
      ctx.arc(rect.x + 26, rect.y + 16, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = CROPS[state.seedPick].leaf;
      ctx.beginPath();
      ctx.ellipse(rect.x + 20, rect.y + 30, 12, 7, -0.5, 0, Math.PI * 2);
      ctx.ellipse(rect.x + 30, rect.y + 24, 10, 6, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, tool.label, rect.x + 56, rect.y + 22, 15, PALETTE.ink, 'left', true);
    text(ctx, `[${tool.key}]`, rect.x + 56, rect.y + 42, 12, PALETTE.muted);
  }
}

function drawEndDay(ctx, state) {
  ctx.fillStyle = state.settlement ? '#cfc4a8' : PALETTE.coin;
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 12);
  ctx.fill();
  text(ctx, 'End Day  [Space]', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 26, 22, PALETTE.ink, 'center', true);
  text(ctx, 'Crops grow overnight', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 50, 13, PALETTE.muted, 'center');
}

function drawBeds(ctx, state, time) {
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    const rect = bedRect(i);
    // Soil: darker when wet.
    const wet = bed.moisture >= 40;
    ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f < 4; f += 1) {
      const y = rect.y + (rect.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, y);
      ctx.lineTo(rect.x + rect.w - 10, y);
      ctx.stroke();
    }
    // Dry cracks when thirsty with a crop in.
    if (bed.crop !== null && bed.moisture < 40) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.moveTo(rect.x + 30, rect.y + 20);
      ctx.lineTo(rect.x + 44, rect.y + 34);
      ctx.lineTo(rect.x + 38, rect.y + 48);
      ctx.moveTo(rect.x + 110, rect.y + 120);
      ctx.lineTo(rect.x + 98, rect.y + 134);
      ctx.stroke();
      // A droplet mark on a thirsty bed.
      ctx.fillStyle = PALETTE.water;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 18, rect.y + 16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w - 18, rect.y + 4);
      ctx.lineTo(rect.x + rect.w - 12, rect.y + 14);
      ctx.lineTo(rect.x + rect.w - 24, rect.y + 14);
      ctx.closePath();
      ctx.fill();
    }
    // Moisture bar.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, rect.x + 10, rect.y + rect.h - 16, rect.w - 20, 8, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.water;
    roundRect(ctx, rect.x + 10, rect.y + rect.h - 16, (rect.w - 20) * (bed.moisture / 100), 8, 4);
    ctx.fill();
    // The plant.
    if (bed.crop !== null) {
      const crop = CROPS[bed.crop];
      drawPlant(ctx, crop, growthStage(bed), rect.x + rect.w / 2, rect.y + rect.h - 34, time);
      if (isMature(bed)) {
        text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 22, 13, '#ffd94d', 'center', true);
      } else {
        text(ctx, `${crop.name} · ${Math.floor(bed.growth * crop.growDays)}/${crop.growDays}d`, rect.x + rect.w / 2, rect.y + 22, 12, '#efe6cf', 'center');
      }
    } else {
      text(ctx, 'empty', rect.x + rect.w / 2, rect.y + rect.h / 2, 14, 'rgba(255,255,255,0.45)', 'center');
    }
  }
  drawGardener(ctx, GARDEN_AREA.x + 28, GARDEN_AREA.y + GARDEN_AREA.h - 4);
}

function drawHint(ctx, message) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(HINT_BAR.x, HINT_BAR.y, HINT_BAR.w, HINT_BAR.h);
  text(ctx, message, 20, HINT_BAR.y + 26, 15, '#f3e9d2');
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 24, 16, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.coin;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, state, best) {
  drawPanel(ctx, 340, 150, 600, 330);
  text(ctx, 'Four-Season Plot', 640, 210, 40, PALETTE.ink, 'center', true);
  text(ctx, 'A year in a little vegetable patch', 640, 256, 18, PALETTE.muted, 'center');
  text(ctx, 'Plant seeds, water them, pick them ripe —', 640, 300, 16, PALETTE.ink, 'center');
  text(ctx, 'and mind what each season rewards.', 640, 326, 16, PALETTE.ink, 'center');
  text(ctx, 'Click or press Enter to start', 640, 380, 18, PALETTE.ink, 'center', true);
  text(ctx, '1–5 pick seeds · C watering can · H harvest · Space ends the day', 640, 416, 14, PALETTE.muted, 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, 640, 448, 15, PALETTE.ink, 'center', true);
}

function drawSettlement(ctx, state, best) {
  const s = state.settlement;
  drawPanel(ctx, 390, 170, 500, 360);
  if (s.gameOver) {
    text(ctx, 'The Year Is Done!', 640, 220, 32, PALETTE.ink, 'center', true);
    text(ctx, `Final score: ${score(state)}`, 640, 272, 22, PALETTE.ink, 'center', true);
    text(ctx, `Coins earned: ${state.totalEarned}¢  ·  Crops picked: ${state.totalHarvested}`, 640, 312, 16, PALETTE.muted, 'center');
    text(ctx, 'Press R or click below to plant again', 640, 352, 15, PALETTE.ink, 'center');
    if (best > 0) text(ctx, `Best score: ${best}`, 640, 392, 15, PALETTE.ink, 'center', true);
    ctx.fillStyle = PALETTE.coin;
    roundRect(ctx, RESTART_RECT.x, RESTART_RECT.y, RESTART_RECT.w, RESTART_RECT.h, 10);
    ctx.fill();
    text(ctx, 'Play Again  [R]', RESTART_RECT.x + RESTART_RECT.w / 2, RESTART_RECT.y + 26, 18, PALETTE.ink, 'center', true);
    return;
  }
  text(ctx, `Day ${state.day - 1} ends`, 640, 220, 28, PALETTE.ink, 'center', true);
  text(ctx, s.rained ? 'Rain fell - every bed is soaked!' : "A dry night - water thirsty beds tomorrow.", 640, 262, 16, PALETTE.ink, 'center');
  text(ctx, `Picked today: ${s.harvested}  ·  Earned today: ${s.earned}¢`, 640, 296, 16, PALETTE.ink, 'center');
  if (s.seasonChanged) {
    const featured = seasonCrop(s.newSeason);
    text(ctx, `A new season: ${['Spring', 'Summer', 'Autumn', 'Winter'][s.newSeason]} — ${featured ? `${featured.name} now sells double!` : ''}`, 640, 330, 16, '#b8860b', 'center', true);
  }
  ctx.fillStyle = PALETTE.coin;
  roundRect(ctx, CONTINUE_RECT.x, CONTINUE_RECT.y, CONTINUE_RECT.w, CONTINUE_RECT.h, 10);
  ctx.fill();
  text(ctx, 'Continue  [Space]', CONTINUE_RECT.x + CONTINUE_RECT.w / 2, CONTINUE_RECT.y + 26, 18, PALETTE.ink, 'center', true);
}

// ---- the whole frame ----
export function draw(ctx, state, ui) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  // Grass backdrop.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.grassLight;
  for (let y = 70; y < FIELD.height; y += 56) {
    for (let x = (y % 112 === 0 ? 28 : 56); x < FIELD.width; x += 112) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawTopBar(ctx, state);
  drawShop(ctx, state);
  drawBeds(ctx, state, ui.time);
  drawCalendar(ctx, state);
  drawHarvest(ctx, state);
  drawTools(ctx, state);
  drawEndDay(ctx, state);
  drawHint(ctx, ui.message);
  // The tool in hand follows the mouse.
  if (ui.screen === 'play' && ui.hover) {
    if (state.tool === 'water') drawCan(ctx, ui.hover.x, ui.hover.y - 10, true, 1);
    else if (state.tool === 'harvest') {
      ctx.fillStyle = '#8a6a44';
      roundRect(ctx, ui.hover.x - 14, ui.hover.y - 10, 28, 20, 4);
      ctx.fill();
    }
  }
  if (ui.screen === 'title') drawTitle(ctx, state, ui.best);
  else if (state.settlement) drawSettlement(ctx, state, ui.best);
}
