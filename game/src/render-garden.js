// render-garden.js — drawing the garden: beds, soil, crops at every stage, the can in hand, particles.

import { CROPS, stageForGrowth } from './crops.js';
import { MOISTURE_GROW_MIN } from './soil.js';
import { forecastForDay, seasonForDay } from './season.js';

export const VIEW_W = 920;
export const VIEW_H = 620;

const BED_W = 372, BED_H = 188, GAP_X = 28, GAP_Y = 22, ORIGIN_X = 74, ORIGIN_Y = 104;

export function bedRect(bedCol, bedRow) {
  return { x: ORIGIN_X + bedCol * (BED_W + GAP_X), y: ORIGIN_Y + bedRow * (BED_H + GAP_Y), w: BED_W, h: BED_H };
}

export function plotRect(plot) {
  const bed = bedRect(plot.bedCol, plot.bedRow);
  const pad = 15, gap = 8;
  const w = (BED_W - pad * 2 - gap * 2) / 3;
  const h = (BED_H - pad * 2 - gap) / 2;
  return { x: bed.x + pad + plot.px * (w + gap), y: bed.y + pad + plot.py * (h + gap), w, h };
}

export function plotAtPoint(plots, x, y) {
  for (const plot of plots) {
    const r = plotRect(plot);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return plot;
  }
  return null;
}

function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndFence(ctx, state, time) {
  const season = seasonForDay(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, 120);
  grad.addColorStop(0, season.id === 'summer' ? '#8fd8ff' : '#a8dcff');
  grad.addColorStop(1, season.sky);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun with slow rays
  const sx = 845, sy = 44;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.00012);
  ctx.fillStyle = '#ffd96888';
  for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(26, -3, 14, 6); }
  ctx.restore();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(sx, sy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(sx - 6, sy - 6, 9, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = '#ffffffd9';
  for (let i = 0; i < 3; i++) {
    const cx = ((hash(i + 3) * VIEW_W + time * 0.008 * (i + 1)) % (VIEW_W + 160)) - 80;
    const cy = 22 + i * 16;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy + 3, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // picket fence
  ctx.fillStyle = '#e8dcc0';
  for (let x = 6; x < VIEW_W; x += 30) {
    ctx.fillRect(x, 62, 17, 34);
    ctx.beginPath(); ctx.moveTo(x, 62); ctx.lineTo(x + 8.5, 52); ctx.lineTo(x + 17, 62); ctx.fill();
  }
  ctx.fillStyle = '#cbb98e';
  ctx.fillRect(0, 72, VIEW_W, 5); ctx.fillRect(0, 86, VIEW_W, 5);
  // grass
  const grass = ctx.createLinearGradient(0, 96, 0, VIEW_H);
  grass.addColorStop(0, season.id === 'autumn' ? '#a9b95e' : '#7ec850');
  grass.addColorStop(1, season.id === 'autumn' ? '#8a9a45' : '#4d9b3a');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 96, VIEW_W, VIEW_H - 96);
  ctx.strokeStyle = '#00000018';
  for (let i = 0; i < 90; i++) {
    const gx = hash(i * 7) * VIEW_W, gy = 100 + hash(i * 13) * (VIEW_H - 110);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 7); ctx.stroke();
  }
  // flower border along the bottom
  for (let i = 0; i < 26; i++) {
    const fx = 18 + i * 35, fy = VIEW_H - 16 - hash(i * 3) * 8;
    ctx.fillStyle = ['#ff8fab', '#ffd968', '#ffffff', '#c39bff'][i % 4];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f59b23';
    ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPump(ctx) {
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(26, 300, 10, 58);
  ctx.fillStyle = '#3f6d8e';
  roundedRect(ctx, 18, 288, 34, 20, 5); ctx.fill();
  ctx.fillRect(46, 296, 16, 6);
  ctx.fillStyle = '#2f9be8';
  ctx.beginPath(); ctx.ellipse(66, 306, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.font = 'bold 10px Georgia';
  ctx.fillText('PUMP', 20, 374);
}

function soilColour(moisture) {
  if (moisture >= 65) return '#4a2f1c';
  if (moisture >= MOISTURE_GROW_MIN) return '#6e4a2a';
  if (moisture >= 10) return '#8a6136';
  return '#a67c4f';
}

function drawLeaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#00000022';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.restore();
}

function drawCropStage(ctx, plot, rect, time) {
  const crop = CROPS[plot.crop.id];
  const stage = stageForGrowth(plot.crop.growth);
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 12;
  const wilted = plot.moisture < MOISTURE_GROW_MIN && stage > 0 && stage < 4;
  const leaf = wilted ? '#8a9a6a' : crop.leaf;
  const leafDark = wilted ? '#6b7a52' : crop.leafDark;
  const droop = wilted ? 0.55 : 0;

  if (stage === 4) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.006 + plot.id);
    ctx.strokeStyle = `rgba(255, 210, 60, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 14, 34 + pulse * 3, 26 + pulse * 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }

  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(cx + i * 12, baseY - 4, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f6efcf';
    ctx.font = '11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.icon} seed`, cx, baseY - 14);
    ctx.textAlign = 'left';
    return;
  }

  // stem
  const stemH = [0, 12, 22, 30, 32][stage];
  ctx.strokeStyle = leafDark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + (wilted ? 5 : 0), baseY - stemH / 2, cx, baseY - stemH); ctx.stroke();
  ctx.lineWidth = 1;

  const leafCount = [0, 2, 5, 7, 8][stage];
  const leafLen = [0, 13, 20, 25, 27][stage];
  for (let i = 0; i < leafCount; i++) {
    const a = -Math.PI / 2 + (i - (leafCount - 1) / 2) * 0.5 + droop * (i % 2 ? 1 : -0.4);
    drawLeaf(ctx, cx, baseY - stemH + 4 + (i % 3) * 4, leafLen, a, i % 2 ? leaf : leafDark);
  }

  if (crop.id === 'lettuce' && stage >= 2) {
    const r = [0, 0, 15, 20, 25][stage];
    // scalloped rosette: overlapping leaf lobes around a pale heart
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? crop.leaf : leafDark;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.62, baseY - 9 + Math.sin(a) * r * 0.34, r * 0.42, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 9, r * 0.52, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9f7b0';
    ctx.beginPath(); ctx.ellipse(cx, baseY - 10, r * 0.28, r * 0.19, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (crop.id === 'carrot' && stage >= 3) {
    ctx.fillStyle = crop.fruit;
    const w = stage === 4 ? 17 : 10;
    ctx.beginPath();
    ctx.moveTo(cx - w, baseY - 9); ctx.lineTo(cx + w, baseY - 9); ctx.lineTo(cx, baseY + 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.beginPath(); ctx.moveTo(cx - w + 4, baseY - 4); ctx.lineTo(cx + w - 5, baseY - 4); ctx.stroke();
    ctx.fillStyle = '#ffffff77'; ctx.fillRect(cx - w + 4, baseY - 8, 5, 3);
  }
  if (crop.id === 'tomato' && stage >= 3) {
    ctx.strokeStyle = '#7a5a22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 14, baseY); ctx.lineTo(cx + 14, baseY - 34); ctx.stroke();
    ctx.lineWidth = 1;
    const fruits = stage === 4 ? [[-13, -24], [3, -31], [13, -17]] : [[-8, -22], [8, -26]];
    for (const [dx, dy] of fruits) {
      ctx.fillStyle = stage === 4 ? crop.fruit : '#9ed07a';
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, stage === 4 ? 9.5 : 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff88';
      ctx.beginPath(); ctx.arc(cx + dx - 2.5, baseY + dy - 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (crop.id === 'pumpkin' && stage >= 3) {
    const r = stage === 4 ? 23 : 15;
    // curling vine first, then the ribbed fruit in front of the leaves
    ctx.strokeStyle = leafDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx + r + 4, baseY - 8, 5, 0, Math.PI * 1.6); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = stage === 4 ? crop.fruit : '#b5d95e';
    ctx.beginPath(); ctx.ellipse(cx, baseY - r * 0.5, r, r * 0.76, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96a12';
    for (const k of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse(cx + k * r, baseY - r * 0.5, r * 0.32, r * 0.72, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#2a6b24';
    ctx.fillRect(cx - 2.5, baseY - r * 1.32, 5, 7);
  }
  // crop icon tag so each plant is recognisable at a glance
  ctx.font = '14px Georgia';
  ctx.fillText(crop.icon, rect.x + 5, rect.y + 16);
  if (stage === 4) {
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('★ READY ★', cx, rect.y + 14);
    ctx.textAlign = 'left';
  } else if (wilted) {
    ctx.fillStyle = '#ffeeb0';
    ctx.font = '11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('💧 thirsty', cx, rect.y + 14);
    ctx.textAlign = 'left';
  }
}

function drawBed(ctx, state, bedCol, bedRow, time) {
  const bed = bedRect(bedCol, bedRow);
  const bedIndex = bedRow * 2 + bedCol;
  ctx.fillStyle = '#00000033';
  roundedRect(ctx, bed.x + 5, bed.y + 7, bed.w, bed.h, 12); ctx.fill();
  ctx.fillStyle = '#8a5a2e';
  roundedRect(ctx, bed.x, bed.y, bed.w, bed.h, 12); ctx.fill();
  ctx.fillStyle = '#a06a35';
  for (let i = 0; i < 4; i++) ctx.fillRect(bed.x + 6, bed.y + 6 + i * (bed.h / 4), bed.w - 12, 3);
  ctx.fillStyle = '#2c2417cc';
  roundedRect(ctx, bed.x + 8, bed.y - 11, 52, 15, 7); ctx.fill();
  ctx.fillStyle = '#ffd968';
  ctx.font = 'bold 11px Georgia';
  ctx.fillText(`BED ${bedIndex + 1}`, bed.x + 15, bed.y);

  for (const plot of state.plots.filter((p) => p.bed === bedIndex)) {
    const r = plotRect(plot);
    ctx.fillStyle = soilColour(plot.moisture);
    roundedRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    // soil rows
    ctx.strokeStyle = '#0000002a';
    for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + (r.h / 3) * i); ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 3) * i); ctx.stroke(); }
    if (plot.moisture >= 65) {
      ctx.fillStyle = '#7ec8ff55';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(r.x + 12 + hash(plot.id * 9 + i) * (r.w - 24), r.y + 8 + hash(plot.id * 5 + i) * (r.h - 16), 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
    if (plot.moisture < 10) {
      ctx.strokeStyle = '#5a3a1e88';
      ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + r.h - 8); ctx.lineTo(r.x + r.w / 2, r.y + r.h - 16); ctx.lineTo(r.x + r.w - 12, r.y + r.h - 7); ctx.stroke();
    }
    // moisture meter on each plot
    ctx.fillStyle = '#00000055';
    ctx.fillRect(r.x + 6, r.y + r.h - 7, r.w - 12, 4);
    ctx.fillStyle = plot.moisture >= MOISTURE_GROW_MIN ? '#4db8ff' : '#ff9a3d';
    ctx.fillRect(r.x + 6, r.y + r.h - 7, (r.w - 12) * plot.moisture / 100, 4);

    if (plot.crop) drawCropStage(ctx, plot, r, time);

    if (state.hoverPlotId === plot.id && state.selectedPlotId !== plot.id) {
      ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 2;
      roundedRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8); ctx.stroke(); ctx.lineWidth = 1;
    }
    if (state.selectedPlotId === plot.id) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 0.008);
      ctx.strokeStyle = `rgba(255,217,104,${pulse})`; ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      roundedRect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 9); ctx.stroke();
      ctx.setLineDash([]); ctx.lineWidth = 1;
    }
  }
}

function drawWateringCanInHand(ctx, x, y, pouring, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : -0.16);
  // sleeve + hand gripping the handle
  ctx.fillStyle = '#4d9b3a';
  roundedRect(ctx, 16, -30, 26, 15, 7); ctx.fill();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(17, -16, 9, 0, Math.PI * 2); ctx.fill();
  // can body
  ctx.fillStyle = '#2f9be8';
  roundedRect(ctx, -16, -16, 38, 28, 7); ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  roundedRect(ctx, -13, -13, 12, 20, 5); ctx.fill();
  ctx.fillStyle = '#1c6db3';
  ctx.fillRect(-16, 4, 38, 4);
  // handle
  ctx.strokeStyle = '#1c6db3'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(4, -18, 13, Math.PI, 0); ctx.stroke();
  ctx.lineWidth = 1;
  // spout + rose head
  ctx.fillStyle = '#2f9be8';
  ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(-40, 6); ctx.lineTo(-34, 13); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c6db3';
  ctx.beginPath(); ctx.ellipse(-38, 10, 6, 4.5, 0.6, 0, Math.PI * 2); ctx.fill();
  if (pouring) {
    ctx.fillStyle = '#bfeaff';
    for (let i = 0; i < 6; i++) {
      const dx = -44 - hash(i + Math.floor(time / 90)) * 12;
      const dy = 14 + ((time * 0.25 + i * 13) % 30);
      ctx.beginPath(); ctx.ellipse(dx, dy, 2.2, 3.6, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawSeedPouchInHand(ctx, x, y, cropId) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4d9b3a';
  roundedRect(ctx, 8, -22, 22, 13, 6); ctx.fill();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(9, -9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b0783a';
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(10, -8); ctx.lineTo(14, 16); ctx.quadraticCurveTo(0, 24, -14, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-14, -12, 24, 6);
  ctx.font = '17px Georgia';
  ctx.fillText(CROPS[cropId].icon, -8, 10);
  ctx.restore();
}

function drawBasketInHand(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4d9b3a';
  roundedRect(ctx, 10, -24, 22, 13, 6); ctx.fill();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(11, -11, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-2, -4, 16, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(16, -4); ctx.lineTo(11, 16); ctx.lineTo(-15, 16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5a2e';
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 2, -4); ctx.lineTo(i * 8 - 2, 16); ctx.stroke(); }
  ctx.font = '13px Georgia';
  ctx.fillText('🍅', -13, -6);
  ctx.fillText('🥕', 0, -7);
  ctx.restore();
}

function drawToolInHand(ctx, state, time) {
  if (state.screen !== 'playing') return;
  const selected = state.plots[state.selectedPlotId];
  const selRect = selected ? plotRect(selected) : null;
  const x = state.mouse.inside ? state.mouse.x : (selRect ? selRect.x + selRect.w / 2 + 34 : VIEW_W / 2);
  const y = state.mouse.inside ? state.mouse.y : (selRect ? selRect.y + 16 : VIEW_H / 2);
  const pouring = time < state.wateringUntil;
  if (state.tool.kind === 'water') drawWateringCanInHand(ctx, x, y, pouring, time);
  else if (state.tool.kind === 'seed') drawSeedPouchInHand(ctx, x, y, state.tool.cropId);
  else drawBasketInHand(ctx, x, y);
}

function drawParticlesAndFloaters(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life);
    if (p.type === 'drop') {
      ctx.fillStyle = `rgba(90,190,255,${a})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.6, 4.2, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'sparkle') {
      ctx.fillStyle = `rgba(255,217,104,${a})`;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 3);
      ctx.fillRect(-5, -1.4, 10, 2.8); ctx.fillRect(-1.4, -5, 2.8, 10);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(120,200,90,${a})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2.2, p.life * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.colour;
    ctx.font = 'bold 19px Georgia';
    ctx.strokeStyle = '#2c2417aa'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    ctx.lineWidth = 1;
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawRain(ctx, state, time) {
  if (!forecastForDay(state.day).rain || state.screen !== 'playing') return;
  ctx.strokeStyle = '#bfeaff99'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = (hash(i * 11) * VIEW_W + time * 0.12) % VIEW_W;
    const y = 100 + ((hash(i * 7) * 420 + time * 0.35) % 460);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke();
  }
  ctx.lineWidth = 1;
}

export function drawGarden(ctx, state, time) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSkyAndFence(ctx, state, time);
  drawPump(ctx);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) drawBed(ctx, state, c, r, time);
  drawRain(ctx, state, time);
  drawParticlesAndFloaters(ctx, state);
  drawToolInHand(ctx, state, time);
}

export function spawnWaterParticles(state, plot) {
  const r = plotRect(plot);
  for (let i = 0; i < 42; i++) {
    state.particles.push({
      type: 'drop',
      x: r.x + 10 + Math.random() * (r.w - 20),
      y: r.y - 30 + Math.random() * 22,
      vx: -12 + Math.random() * 24,
      vy: 95 + Math.random() * 85,
      life: 1.15,
    });
  }
}

export function spawnHarvestParticles(state, plot) {
  const r = plotRect(plot);
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      type: i % 2 ? 'sparkle' : 'leaf',
      x: r.x + r.w / 2 + (Math.random() - 0.5) * 30,
      y: r.y + r.h / 2,
      vx: (Math.random() - 0.5) * 90,
      vy: -70 - Math.random() * 80,
      life: 1,
    });
  }
}

export function spawnPlantParticles(state, plot) {
  const r = plotRect(plot);
  for (let i = 0; i < 9; i++) {
    state.particles.push({
      type: 'leaf',
      x: r.x + r.w / 2 + (Math.random() - 0.5) * 24,
      y: r.y + r.h - 14,
      vx: (Math.random() - 0.5) * 60,
      vy: -40 - Math.random() * 50,
      life: 0.9,
    });
  }
}

export function addFloater(state, plot, text, colour = '#ffd968') {
  const r = plotRect(plot);
  state.floaters.push({ x: r.x + r.w / 2, y: r.y + 12, text, colour, life: 1.15 });
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type !== 'drop') p.vy += 190 * dt;
    p.life -= dt * (p.type === 'drop' ? 1.5 : 0.9);
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 30 * dt; f.life -= dt * 1.05; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}
