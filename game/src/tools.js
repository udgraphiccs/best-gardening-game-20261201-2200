// tools.js — what the gardener's hands do: plant, water, harvest, refill, sell, buy.

import { CROPS, isHarvestReady, sellPriceFor } from './crops.js';
import { CAN_CAPACITY, WATER_PER_POUR, clearPlot, plantInPlot, waterPlot } from './soil.js';
import { seasonForDay } from './season.js';

export function seedTool(cropId) { return { kind: 'seed', cropId }; }
export function waterTool() { return { kind: 'water' }; }
export function harvestTool() { return { kind: 'harvest' }; }

export function toolLabel(tool) {
  if (tool.kind === 'seed') return `${CROPS[tool.cropId].icon} ${CROPS[tool.cropId].name} seeds`;
  if (tool.kind === 'water') return '🫗 Watering can';
  return '🧺 Harvest basket';
}

// Apply the chosen tool to one plot. Returns { ok, message, event } for sound/particles.
export function applyToolToPlot(state, plot) {
  const tool = state.tool;
  if (tool.kind === 'seed') {
    if (plot.crop) return { ok: false, message: `That plot already grows ${CROPS[plot.crop.id].name}.`, event: 'error' };
    if (state.seeds[tool.cropId] <= 0) return { ok: false, message: `No ${CROPS[tool.cropId].name} seeds left — buy more at the market.`, event: 'error' };
    state.seeds[tool.cropId]--;
    plantInPlot(plot, tool.cropId);
    if (plot.moisture < 25) plot.moisture = 25; // tucking seed into soil, a splash from the can lip
    state.stats.planted++;
    return { ok: true, message: `Planted ${CROPS[tool.cropId].name} — keep it damp for ${CROPS[tool.cropId].growDays} days.`, event: 'plant' };
  }
  if (tool.kind === 'water') {
    if (state.water < WATER_PER_POUR) return { ok: false, message: 'The can is nearly empty — refill at the pump (R).', event: 'error' };
    if (plot.moisture >= 98) return { ok: false, message: 'That soil is already soaked.', event: 'error' };
    state.water -= WATER_PER_POUR;
    const added = waterPlot(plot);
    state.stats.watered++;
    return { ok: true, message: `Watered bed ${plot.bed + 1} (+${added} moisture, now ${plot.moisture}%).`, event: 'water' };
  }
  // harvest
  if (!plot.crop) return { ok: false, message: 'Nothing planted there yet.', event: 'error' };
  if (!isHarvestReady(plot.crop)) return { ok: false, message: `${CROPS[plot.crop.id].name} is not ready — wait for the gold glow.`, event: 'error' };
  const cropId = plot.crop.id;
  state.basket[cropId]++;
  state.stats.harvested++;
  clearPlot(plot);
  plot.moisture = Math.max(10, plot.moisture - 8); // roots took some with them
  return { ok: true, message: `Harvested ${CROPS[cropId].name}! Sell it while ${seasonForDay(state.day).name} prices hold.`, event: 'harvest', cropId };
}

export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) return { ok: false, message: 'The can is already full.', event: 'error' };
  state.water = CAN_CAPACITY;
  return { ok: true, message: 'Can refilled at the pump. 💧', event: 'refill' };
}

export function basketValue(state) {
  const seasonId = seasonForDay(state.day).id;
  return Object.entries(state.basket).reduce((sum, [id, n]) => sum + n * sellPriceFor(id, seasonId), 0);
}

export function sellBasket(state) {
  const value = basketValue(state);
  const items = Object.values(state.basket).reduce((a, b) => a + b, 0);
  if (items === 0) return { ok: false, message: 'The basket is empty — harvest something first.', event: 'error' };
  for (const id of Object.keys(state.basket)) state.basket[id] = 0;
  state.coins += value;
  state.stats.earned += value;
  return { ok: true, message: `Sold ${items} crop${items === 1 ? '' : 's'} for ${value} coins!`, event: 'coin', value };
}

export function buySeed(state, cropId) {
  const price = CROPS[cropId].seedPrice;
  if (state.coins < price) return { ok: false, message: `Not enough coins for ${CROPS[cropId].name} seeds (${price}).`, event: 'error' };
  state.coins -= price;
  state.seeds[cropId]++;
  return { ok: true, message: `Bought ${CROPS[cropId].name} seeds for ${price} coins.`, event: 'coin' };
}
