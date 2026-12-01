// render-ui.js — the DOM around the beds: HUD, seed pouch, basket, market, calendar, summary cards.

import { CROP_IDS, CROPS, sellPriceFor, stageName } from './crops.js';
import { TOTAL_DAYS, forecastForDay, seasonForDay, seasonGrade } from './season.js';
import { countGrowing, countReady, moistureWord } from './soil.js';
import { basketValue } from './tools.js';

const $ = (id) => document.getElementById(id);

export function buildPanels(state, handlers) {
  const seedList = $('seedList');
  seedList.innerHTML = '';
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seedBtn';
    btn.id = `seedBtn-${id}`;
    btn.innerHTML = `${crop.icon} ${crop.name} <span class="count" id="seedCount-${id}">0</span><small>key ${crop.key} · ${crop.growDays} days · ${crop.blurb}</small>`;
    btn.addEventListener('click', () => handlers.onPickSeed(id));
    seedList.appendChild(btn);
  }
  const marketList = $('marketList');
  marketList.innerHTML = '';
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'buyBtn';
    btn.id = `buyBtn-${id}`;
    btn.addEventListener('click', () => handlers.onBuySeed(id));
    marketList.appendChild(btn);
  }
  const cells = $('calendarCells');
  cells.innerHTML = '';
  for (let day = 1; day <= TOTAL_DAYS; day++) {
    const cell = document.createElement('div');
    cell.className = `calCell ${seasonForDay(day).id}`;
    cell.id = `cal-${day}`;
    cell.innerHTML = `${day}<br>${forecastForDay(day).rain ? '🌧' : '☀'}`;
    cells.appendChild(cell);
  }
}

export function refreshHud(state) {
  const season = seasonForDay(state.day);
  $('dayLabel').textContent = `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`;
  $('seasonLabel').textContent = `${season.id === 'spring' ? '🌸' : season.id === 'summer' ? '☀️' : '🍂'} ${season.name}`;
  $('forecastLabel').textContent = forecastForDay(state.day).label;
  $('coinLabel').textContent = `● ${state.coins} coins`;
  $('waterLabel').textContent = `${state.water}`;
  $('waterFill').style.width = `${state.water}%`;

  for (const id of CROP_IDS) {
    $(`seedCount-${id}`).textContent = `${state.seeds[id]}`;
    $(`seedBtn-${id}`).classList.toggle('selected', state.tool.kind === 'seed' && state.tool.cropId === id);
    const buy = $(`buyBtn-${id}`);
    buy.textContent = `Buy ${CROPS[id].icon} ${CROPS[id].name} seed — ${CROPS[id].seedPrice} coins (sell ${sellPriceFor(id, season.id)} in ${season.name})`;
    buy.disabled = state.coins < CROPS[id].seedPrice || state.screen !== 'playing';
  }
  $('waterToolBtn').classList.toggle('selected', state.tool.kind === 'water');
  $('harvestToolBtn').classList.toggle('selected', state.tool.kind === 'harvest');
  $('sellBtn').textContent = `Sell Basket at Market — ${basketValue(state)} coins`;

  const basket = $('basketList');
  basket.innerHTML = CROP_IDS.map((id) =>
    `<div class="basketRow"><span>${CROPS[id].icon} ${CROPS[id].name}</span><span class="count" id="basketCount-${id}">${state.basket[id]}</span></div>`).join('');

  const rewards = $('rewardList');
  rewards.innerHTML = CROP_IDS.map((id) => {
    const mult = CROPS[id].seasonTaste[season.id];
    return `<div class="rewardRow${mult >= 1.3 ? ' hot' : ''}"><span>${CROPS[id].icon} ${CROPS[id].name}</span><span>${sellPriceFor(id, season.id)}c ×${mult}</span></div>`;
  }).join('');

  $('statsBox').innerHTML =
    `🌱 Planted ${state.stats.planted} · 🧺 Harvested ${state.stats.harvested}<br>` +
    `💧 Watered ${state.stats.watered}× · 💰 Earned ${state.stats.earned}c<br>` +
    `✨ Ready now: ${countReady(state.plots)} · Growing: ${countGrowing(state.plots)}/${state.plots.length}`;

  for (let day = 1; day <= TOTAL_DAYS; day++) {
    const cell = $(`cal-${day}`);
    cell.classList.toggle('today', day === state.day);
    cell.classList.toggle('past', day < state.day);
  }
  refreshPlotInfo(state);
}

export function refreshPlotInfo(state) {
  const plot = state.plots[state.selectedPlotId];
  if (!plot) return;
  const where = `Bed ${plot.bed + 1} · Plot ${plot.py * 3 + plot.px + 1}`;
  if (!plot.crop) {
    $('plotInfo').innerHTML = `<b>${where}</b><br>Empty soil · moisture ${plot.moisture}% (${moistureWord(plot.moisture)})<br>Pick a seed, then click to plant.`;
  } else {
    const crop = CROPS[plot.crop.id];
    const pct = Math.round(plot.crop.growth * 100);
    $('plotInfo').innerHTML =
      `<b>${where}</b><br>${crop.icon} ${crop.name} · ${stageName(plot.crop.growth)} (${pct}%)<br>` +
      `Moisture ${plot.moisture}% (${moistureWord(plot.moisture)})${plot.crop.growth >= 1 ? ' · ★ READY — harvest it!' : ''}`;
  }
}

export function showMessage(state, text) {
  state.message = text;
  $('messageBar').textContent = text;
}

export function showOverlay(id) {
  for (const oid of ['titleOverlay', 'dayEndOverlay', 'seasonEndOverlay', 'pauseOverlay']) {
    $(oid).classList.toggle('hidden', oid !== id);
  }
  if (!id) for (const oid of ['titleOverlay', 'dayEndOverlay', 'seasonEndOverlay', 'pauseOverlay']) $(oid).classList.add('hidden');
}

export function showDayEnd(state, lines) {
  $('dayEndTitle').textContent = `🌇 Sunset — Day ${state.day} ends`;
  $('dayEndBody').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  $('nextDayBtn').textContent = state.day >= TOTAL_DAYS ? 'See Season Results ▸' : `Begin Day ${state.day + 1} ▸`;
  showOverlay('dayEndOverlay');
}

export function showSeasonEnd(state) {
  const leftover = basketValue(state);
  const score = state.coins + leftover + state.stats.harvested * 4;
  $('seasonEndBody').innerHTML =
    `<div class="scoreBig">Final score: ${score}</div>` +
    `<div>${seasonGrade(score)}</div>` +
    `<div>● Coins in purse: ${state.coins}</div>` +
    `<div>🧺 Unsold basket value: ${leftover}</div>` +
    `<div>🌱 Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Watered ${state.stats.watered} times</div>` +
    `<div>💰 Total market earnings: ${state.stats.earned} coins</div>`;
  showOverlay('seasonEndOverlay');
  return score;
}
