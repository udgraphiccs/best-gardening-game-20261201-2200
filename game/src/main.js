// main.js — Fernwick Seasons: game state, the day loop, demo garden, and wiring every module together.

import { CROP_IDS } from './crops.js';
import { TOTAL_DAYS, dayEndLines } from './season.js';
import { CAN_CAPACITY, createPlots, growOvernight, plantInPlot } from './soil.js';
import { applyToolToPlot, buySeed, harvestTool, refillCan, seedTool, sellBasket, waterTool } from './tools.js';
import { addFloater, drawGarden, plotRect, spawnHarvestParticles, spawnPlantParticles, spawnWaterParticles, updateParticles } from './render-garden.js';
import { buildPanels, refreshHud, refreshPlotInfo, showDayEnd, showMessage, showOverlay, showSeasonEnd } from './render-ui.js';
import { bindKeyboard, bindMouse } from './input.js';
import { playSound } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

function freshState() {
  return {
    screen: 'title', // title | playing | dayend | seasonend | paused
    day: 1,
    coins: 60,
    water: CAN_CAPACITY,
    tool: seedTool('lettuce'),
    seeds: { lettuce: 6, carrot: 6, tomato: 4, pumpkin: 2 },
    basket: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots: createPlots(),
    selectedPlotId: 0,
    hoverPlotId: -1,
    mouse: { x: 460, y: 300, inside: false },
    particles: [],
    floaters: [],
    wateringUntil: 0,
    stats: { planted: 0, harvested: 0, watered: 0, earned: 0 },
    message: '',
    pendingReport: null,
  };
}

let state = freshState();

function resetState(next) {
  state = next;
  refreshHud(state);
}

function startSeason() {
  const s = freshState();
  s.screen = 'playing';
  resetState(s);
  showOverlay(null);
  showMessage(state, 'Spring Day 1 — plant lettuce & carrots, keep soil damp, end the day at sunset.');
  playSound('select');
}

function plantDemo(plotId, cropId, growth, moisture) {
  const plot = state.plots[plotId];
  plantInPlot(plot, cropId, growth);
  plot.moisture = moisture;
}

// A real, playable mid-season garden: every crop at several stages, some ready, some thirsty.
function startDemoGarden() {
  const s = freshState();
  s.screen = 'playing';
  s.day = 8; // Summer — tomatoes pay 1.5x
  s.coins = 84;
  s.water = 80;
  s.tool = waterTool();
  s.seeds = { lettuce: 3, carrot: 4, tomato: 2, pumpkin: 1 };
  s.basket = { lettuce: 2, carrot: 1, tomato: 0, pumpkin: 0 };
  s.stats = { planted: 19, harvested: 6, watered: 14, earned: 96 };
  resetState(s);
  // Bed 1: lettuce + carrots at mixed stages
  plantDemo(0, 'lettuce', 1, 72);
  plantDemo(1, 'lettuce', 0.55, 58);
  plantDemo(2, 'carrot', 0.8, 44);
  plantDemo(3, 'carrot', 0.34, 66);
  plantDemo(4, 'lettuce', 0.08, 38);
  plantDemo(5, 'carrot', 1, 70);
  // Bed 2: summer tomatoes
  plantDemo(6, 'tomato', 1, 76);
  plantDemo(7, 'tomato', 0.72, 52);
  plantDemo(8, 'tomato', 0.45, 30);
  plantDemo(9, 'tomato', 0.2, 62);
  plantDemo(10, 'lettuce', 0.68, 18); // thirsty — invites watering
  // plot 11 left empty for planting
  // Bed 3: pumpkins coming on for autumn
  plantDemo(12, 'pumpkin', 0.5, 68);
  plantDemo(13, 'pumpkin', 0.3, 48);
  plantDemo(14, 'carrot', 0.62, 56);
  plantDemo(15, 'pumpkin', 1, 74);
  plantDemo(16, 'lettuce', 1, 64);
  plantDemo(17, 'tomato', 0.58, 40);
  // Bed 4: late plantings
  plantDemo(18, 'carrot', 0.18, 60);
  plantDemo(19, 'pumpkin', 0.12, 46);
  plantDemo(20, 'tomato', 0.9, 58);
  plantDemo(21, 'lettuce', 0.42, 52);
  plantDemo(22, 'tomato', 0.3, 64);
  plantDemo(23, 'carrot', 0.55, 50);
  state.selectedPlotId = 10;
  const r = plotRect(state.plots[10]);
  state.mouse = { x: r.x + r.w / 2 + 30, y: r.y + 18, inside: true };
  showOverlay(null);
  refreshHud(state);
  showMessage(state, 'Demo Garden — Summer Day 8. Water the thirsty lettuce, harvest the gold-glowing crops!');
  playSound('select');
}

function handleResult(result, plot) {
  showMessage(state, result.message);
  playSound(result.event);
  if (result.ok && plot) {
    if (result.event === 'water') {
      state.wateringUntil = performance.now() + 1100;
      spawnWaterParticles(state, plot);
      addFloater(state, plot, '💧 +moisture', '#8fd8ff');
    } else if (result.event === 'plant') {
      spawnPlantParticles(state, plot);
      addFloater(state, plot, '🌱 planted', '#a8e063');
    } else if (result.event === 'harvest') {
      spawnHarvestParticles(state, plot);
      addFloater(state, plot, `+1 ${result.cropId === 'tomato' ? '🍅' : result.cropId === 'carrot' ? '🥕' : result.cropId === 'lettuce' ? '🥬' : '🎃'}`, '#ffd968');
    }
  }
  refreshHud(state);
}

function useToolOnPlot(plot) {
  if (state.screen !== 'playing' || !plot) return;
  handleResult(applyToolToPlot(state, plot), plot);
}

function endDay() {
  if (state.screen !== 'playing') return;
  const report = growOvernight(state.plots, state.day);
  state.pendingReport = report;
  state.screen = 'dayend';
  playSound('dayend');
  showDayEnd(state, dayEndLines(state.day, report));
  refreshHud(state);
}

function beginNextDay() {
  if (state.day >= TOTAL_DAYS) {
    state.screen = 'seasonend';
    playSound('seasonend');
    showSeasonEnd(state);
    refreshHud(state);
    return;
  }
  state.day++;
  state.screen = 'playing';
  showOverlay(null);
  showMessage(state, `Day ${state.day} begins. ${state.pendingReport?.rained ? 'Rain soaked the beds overnight. ' : ''}Check moisture, harvest gold-glowing crops.`);
  playSound('select');
  refreshHud(state);
}

function togglePause() {
  if (state.screen === 'playing') {
    state.screen = 'paused';
    showOverlay('pauseOverlay');
  } else if (state.screen === 'paused') {
    state.screen = 'playing';
    showOverlay(null);
  }
}

const handlers = {
  onPickSeed(cropId) {
    state.tool = seedTool(cropId);
    playSound('select');
    showMessage(state, `${cropId === 'lettuce' ? '🥬' : cropId === 'carrot' ? '🥕' : cropId === 'tomato' ? '🍅' : '🎃'} Seeds in hand — click an empty plot to plant.`);
    refreshHud(state);
  },
  onPickWater() {
    state.tool = waterTool();
    playSound('select');
    showMessage(state, 'Watering can in hand — click a plot to pour. Dry soil stalls growth.');
    refreshHud(state);
  },
  onPickHarvest() {
    state.tool = harvestTool();
    playSound('select');
    showMessage(state, 'Basket in hand — click a gold-glowing crop to harvest.');
    refreshHud(state);
  },
  onRefill() { if (state.screen === 'playing') handleResult(refillCan(state), null); },
  onSell() { if (state.screen === 'playing') handleResult(sellBasket(state), null); },
  onBuySeed(cropId) { if (state.screen === 'playing') handleResult(buySeed(state, cropId), null); },
  onUseTool: useToolOnPlot,
  onSelectPlot() { refreshPlotInfo(state); },
  onEndDay: endDay,
  onPauseToggle: togglePause,
  onConfirm() {
    if (state.screen === 'title') startSeason();
    else if (state.screen === 'dayend') beginNextDay();
    else if (state.screen === 'seasonend') startSeason();
    else if (state.screen === 'paused') togglePause();
  },
};

buildPanels(state, handlers);
document.getElementById('startBtn').addEventListener('click', startSeason);
document.getElementById('demoBtn').addEventListener('click', startDemoGarden);
document.getElementById('nextDayBtn').addEventListener('click', beginNextDay);
document.getElementById('restartBtn').addEventListener('click', startSeason);
document.getElementById('restartDemoBtn').addEventListener('click', startDemoGarden);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
document.getElementById('pauseBtn').addEventListener('click', togglePause);
document.getElementById('endDayBtn').addEventListener('click', endDay);
document.getElementById('waterToolBtn').addEventListener('click', handlers.onPickWater);
document.getElementById('harvestToolBtn').addEventListener('click', handlers.onPickHarvest);
document.getElementById('refillBtn').addEventListener('click', handlers.onRefill);
document.getElementById('sellBtn').addEventListener('click', handlers.onSell);
bindMouse(canvas, () => state, handlers);
bindKeyboard(() => state, handlers);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.screen === 'playing') updateParticles(state, dt);
  drawGarden(ctx, state, now);
  requestAnimationFrame(frame);
}

void CROP_IDS;
refreshHud(state);
showOverlay('titleOverlay');
requestAnimationFrame(frame);
