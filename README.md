# Four-Season Plot

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/isnames2/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/isnames2/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

https://make.fun/bounty/best-gardening-game-20261201-2200

A year in a little vegetable patch. Plant seeds, water them, pick them ripe — and mind
what each season rewards. Twelve beds, five crops, four seasons, one watering can with
only six pours a day.

## How to play

- **Click a seed card** (or press `1`–`5`) to pick a seed, then click an empty bed to plant it.
- **Watering can** (`C`): click a planted bed to soak its soil. Crops only grow in moist
  soil, and the can holds six pours a day — it refills at dawn, and rain soaks every bed.
- **Harvest** (`H`): click a ripe crop to pick it and sell it at once. The season's star
  crop sells for double.
- **End Day** (`Space`): crops in moist soil grow overnight, soil dries, the season may
  turn. After Winter day 5 the year ends with a final score.

Five crops pay off on different schedules: Pea (2 days, Spring star), Tomato (4 days,
Summer star), Corn (5 days, steady), Pumpkin (6 days, Autumn star), Carrot (3 days,
Winter star). Water and soil carry between days, so the real choice is what to plant now
versus what the season rewards.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no
build step, no network requests, all art drawn in code and all sound synthesized with
WebAudio.

Screenshots are staged from `?shot=garden|start|tend|harvest|settle&seed=7`, which plays
the real rules forward from a fresh garden so each frame is a real game state.

## Layout

- `game/index.html` — the page shell
- `game/src/config.js` — tuning numbers and palette
- `game/src/crops.js` — the five crops and season bonuses
- `game/src/garden.js` — beds, days, seasons, coins, rules
- `game/src/render.js` — every pixel: beds, plants, panels, screens
- `game/src/input.js` — pointer and keyboard
- `game/src/audio.js` — WebAudio sound effects
- `game/src/shots.js` — screenshot staging (autopilot)
- `game/src/main.js` — boot and the game loop
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
