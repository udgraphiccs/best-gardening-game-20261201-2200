// season.js — the 18-day Fernwick calendar: seasons, weather, drying, day summaries.

export const TOTAL_DAYS = 18;

export const SEASONS = [
  { id: 'spring', name: 'Spring', from: 1, to: 6, dryRate: 16, sky: '#bfe3a8', note: 'Lettuce & carrots pay extra' },
  { id: 'summer', name: 'Summer', from: 7, to: 12, dryRate: 26, sky: '#ffe9a8', note: 'Tomatoes pay extra · soil dries fast' },
  { id: 'autumn', name: 'Autumn', from: 13, to: 18, dryRate: 18, sky: '#f6c98a', note: 'Pumpkins pay extra' },
];

export function seasonForDay(day) {
  return SEASONS.find((s) => day >= s.from && day <= s.to) ?? SEASONS[SEASONS.length - 1];
}

// Gentle, readable weather: rain on fixed days so planning is a real choice.
const RAIN_DAYS = new Set([3, 6, 10, 14, 17]);

export function forecastForDay(day) {
  if (day > TOTAL_DAYS) return { rain: false, label: 'Season over' };
  return RAIN_DAYS.has(day)
    ? { rain: true, label: '🌧 Rain today (+30 soil)' }
    : { rain: false, label: '☀ Sunny' };
}

export function isRainDay(day) {
  return RAIN_DAYS.has(day);
}

// Words for the sunset summary card, built from the night's growth report.
export function dayEndLines(day, report) {
  const season = seasonForDay(day);
  const lines = [];
  lines.push(`Day ${day} of ${TOTAL_DAYS} — ${season.name} draws to a close.`);
  lines.push(report.grew > 0 ? `🌱 ${report.grew} crop${report.grew === 1 ? '' : 's'} grew overnight.` : '🌱 Nothing grew — the soil was too dry.');
  if (report.becameReady > 0) lines.push(`✨ ${report.becameReady} crop${report.becameReady === 1 ? ' is' : 's are'} now harvest-ready (gold glow).`);
  if (report.stalled > 0) lines.push(`🥀 ${report.stalled} crop${report.stalled === 1 ? '' : 's'} stalled in dry soil — water before sunset.`);
  if (report.rained) lines.push('🌧 Rain soaked every bed (+30 moisture).');
  lines.push(`💧 Soil dried by ${season.dryRate} in ${season.name}. Moisture carries into tomorrow.`);
  const next = forecastForDay(day + 1);
  lines.push(day < TOTAL_DAYS ? `Tomorrow: ${next.label}. ${seasonForDay(day + 1).note}.` : 'Tomorrow the season is judged.');
  return lines;
}

export function seasonGrade(score) {
  if (score >= 420) return '🏆 Master Gardener of Fernwick';
  if (score >= 300) return '🌻 Seasoned Grower';
  if (score >= 200) return '🌿 Capable Gardener';
  if (score >= 120) return '🌱 Promising Sprout';
  return '🍂 The garden forgives you — try again';
}
