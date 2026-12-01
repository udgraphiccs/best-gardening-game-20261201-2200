// input.js — mouse and keyboard: choosing plots and tools, ending the day, pausing.

import { CROP_IDS } from './crops.js';
import { VIEW_H, VIEW_W, plotAtPoint } from './render-garden.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

export function bindMouse(canvas, getState, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const state = getState();
    const p = canvasPoint(canvas, event);
    state.mouse.x = p.x; state.mouse.y = p.y; state.mouse.inside = true;
    const plot = plotAtPoint(state.plots, p.x, p.y);
    state.hoverPlotId = plot ? plot.id : -1;
    if (plot) { state.selectedPlotId = plot.id; handlers.onSelectPlot(); }
  });
  canvas.addEventListener('mouseleave', () => { const state = getState(); state.mouse.inside = false; state.hoverPlotId = -1; });
  canvas.addEventListener('click', (event) => {
    const state = getState();
    const p = canvasPoint(canvas, event);
    state.mouse.x = p.x; state.mouse.y = p.y; state.mouse.inside = true;
    const plot = plotAtPoint(state.plots, p.x, p.y);
    if (plot) { state.selectedPlotId = plot.id; handlers.onUseTool(plot); }
  });
}

// Move the plot cursor on the 6-wide by 4-tall logical grid of all plots.
function moveCursor(state, dx, dy) {
  const cols = 6, rows = 4;
  const col = state.selectedPlotId % cols;
  const row = Math.floor(state.selectedPlotId / cols);
  const nextCol = Math.min(cols - 1, Math.max(0, col + dx));
  const nextRow = Math.min(rows - 1, Math.max(0, row + dy));
  // Plots are ordered bed by bed; rebuild the visual grid from bed/plot coords.
  const visual = [...state.plots].sort((a, b) =>
    (a.bedRow * 2 + a.py) - (b.bedRow * 2 + b.py) || (a.bedCol * 3 + a.px) - (b.bedCol * 3 + b.px));
  const currentVisualIndex = visual.findIndex((p) => p.id === state.selectedPlotId);
  const vc = currentVisualIndex % cols, vr = Math.floor(currentVisualIndex / cols);
  const nc = Math.min(cols - 1, Math.max(0, vc + dx));
  const nr = Math.min(rows - 1, Math.max(0, vr + dy));
  void col; void row; void nextCol; void nextRow;
  state.selectedPlotId = visual[nr * cols + nc].id;
}

export function bindKeyboard(getState, handlers) {
  window.addEventListener('keydown', (event) => {
    const state = getState();
    const key = event.key.toLowerCase();
    if (key === 'p') { handlers.onPauseToggle(); return; }
    if (state.screen !== 'playing') {
      if (key === 'enter' || key === ' ') handlers.onConfirm();
      return;
    }
    if (key >= '1' && key <= '4') { handlers.onPickSeed(CROP_IDS[Number(key) - 1]); return; }
    if (key === 'w') { handlers.onPickWater(); return; }
    if (key === 'h') { handlers.onPickHarvest(); return; }
    if (key === 'r') { handlers.onRefill(); return; }
    if (key === 'e') { handlers.onEndDay(); return; }
    if (key === 's') { handlers.onSell(); return; }
    if (key === 'arrowleft') { moveCursor(state, -1, 0); handlers.onSelectPlot(); event.preventDefault(); return; }
    if (key === 'arrowright') { moveCursor(state, 1, 0); handlers.onSelectPlot(); event.preventDefault(); return; }
    if (key === 'arrowup') { moveCursor(state, 0, -1); handlers.onSelectPlot(); event.preventDefault(); return; }
    if (key === 'arrowdown') { moveCursor(state, 0, 1); handlers.onSelectPlot(); event.preventDefault(); return; }
    if (key === ' ' || key === 'enter') {
      handlers.onUseTool(state.plots[state.selectedPlotId]);
      event.preventDefault();
    }
  });
}
