// soil.js — beds, plots and moisture: the soil remembers yesterday's watering.

import { CROPS } from './crops.js';
import { isRainDay, seasonForDay } from './season.js';

export const BED_COLS = 2;
export const BED_ROWS = 2;
export const PLOTS_PER_BED_X = 3;
export const PLOTS_PER_BED_Y = 2;
export const PLOT_COUNT = BED_COLS * BED_ROWS * PLOTS_PER_BED_X * PLOTS_PER_BED_Y;

export const MOISTURE_GROW_MIN = 25; // below this, growth stalls
export const WATER_PER_POUR = 20;    // can water spent per watering
export const MOISTURE_PER_POUR = 48; // soil moisture gained per watering
export const CAN_CAPACITY = 100;

export function createPlots() {
  const plots = [];
  let id = 0;
  for (let bedRow = 0; bedRow < BED_ROWS; bedRow++) {
    for (let bedCol = 0; bedCol < BED_COLS; bedCol++) {
      for (let py = 0; py < PLOTS_PER_BED_Y; py++) {
        for (let px = 0; px < PLOTS_PER_BED_X; px++) {
          plots.push({
            id: id++,
            bed: bedRow * BED_COLS + bedCol,
            bedCol, bedRow, px, py,
            moisture: 42,
            crop: null, // { id, growth }
          });
        }
      }
    }
  }
  return plots;
}

export function plantInPlot(plot, cropId, growth = 0) {
  plot.crop = { id: cropId, growth };
}

export function clearPlot(plot) {
  plot.crop = null;
}

// Pour the can on one plot. Returns moisture actually added.
export function waterPlot(plot) {
  const before = plot.moisture;
  plot.moisture = Math.min(100, plot.moisture + MOISTURE_PER_POUR);
  return plot.moisture - before;
}

export function moistureWord(moisture) {
  if (moisture >= 65) return 'soaked';
  if (moisture >= MOISTURE_GROW_MIN) return 'damp';
  if (moisture >= 10) return 'dry';
  return 'parched';
}

// Night passes: crops grow in damp soil, then every bed dries by the season's rate.
// Rain (if the new day brings it) soaks the beds after drying. Returns a report.
export function growOvernight(plots, endingDay) {
  const report = { grew: 0, stalled: 0, becameReady: 0, rained: false };
  for (const plot of plots) {
    if (!plot.crop) continue;
    const crop = CROPS[plot.crop.id];
    if (plot.moisture >= MOISTURE_GROW_MIN) {
      const wasReady = plot.crop.growth >= 1;
      const boost = plot.moisture >= 65 ? 1.2 : 1;
      plot.crop.growth = Math.min(1, plot.crop.growth + boost / crop.growDays);
      report.grew++;
      if (!wasReady && plot.crop.growth >= 1) report.becameReady++;
    } else {
      report.stalled++;
    }
  }
  const dry = seasonForDay(endingDay).dryRate;
  for (const plot of plots) plot.moisture = Math.max(0, plot.moisture - dry);
  if (isRainDay(endingDay + 1)) {
    report.rained = true;
    for (const plot of plots) plot.moisture = Math.min(100, plot.moisture + 30);
  }
  return report;
}

export function countReady(plots) {
  return plots.filter((p) => p.crop && p.crop.growth >= 1).length;
}

export function countGrowing(plots) {
  return plots.filter((p) => p.crop).length;
}
