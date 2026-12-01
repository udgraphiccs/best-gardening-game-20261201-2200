// crops.js — the four Fernwick crops: schedules, prices, season tastes, growth stages.

export const CROPS = {
  lettuce: {
    id: 'lettuce', name: 'Velvet Lettuce', icon: '🥬', key: '1',
    growDays: 2, seedPrice: 4, baseSell: 11,
    seasonTaste: { spring: 1.4, summer: 0.9, autumn: 1.0 },
    leaf: '#5dbb4a', leafDark: '#2f7a2a', fruit: '#a8e063',
    blurb: 'Fast spring rosettes',
  },
  carrot: {
    id: 'carrot', name: 'Golden Carrot', icon: '🥕', key: '2',
    growDays: 3, seedPrice: 5, baseSell: 15,
    seasonTaste: { spring: 1.3, summer: 1.0, autumn: 1.3 },
    leaf: '#3fa34d', leafDark: '#22662e', fruit: '#f2852a',
    blurb: 'Steady, sweet, reliable',
  },
  tomato: {
    id: 'tomato', name: 'Ruby Tomato', icon: '🍅', key: '3',
    growDays: 4, seedPrice: 8, baseSell: 24,
    seasonTaste: { spring: 0.9, summer: 1.5, autumn: 0.8 },
    leaf: '#2e8b3a', leafDark: '#1c5c26', fruit: '#e23b2e',
    blurb: 'Summer pays best',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', icon: '🎃', key: '4',
    growDays: 6, seedPrice: 12, baseSell: 40,
    seasonTaste: { spring: 0.8, summer: 1.0, autumn: 1.6 },
    leaf: '#4a9e3f', leafDark: '#2a6b24', fruit: '#f59b23',
    blurb: 'Slow autumn treasure',
  },
};

export const CROP_IDS = Object.keys(CROPS);

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Mature', 'Harvest-ready'];

// growth is 0..1 (1 = ready). Five visible stages across that span.
export function stageForGrowth(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.66) return 3;
  if (growth >= 0.4) return 2;
  if (growth >= 0.16) return 1;
  return 0;
}

export function stageName(growth) {
  return STAGE_NAMES[stageForGrowth(growth)];
}

export function isHarvestReady(crop) {
  return !!crop && crop.growth >= 1;
}

// Market price of one harvested crop on a given season.
export function sellPriceFor(cropId, seasonId) {
  const crop = CROPS[cropId];
  return Math.round(crop.baseSell * crop.seasonTaste[seasonId]);
}

// The crop the market rewards most this season (for the rewards panel).
export function seasonFavourite(seasonId) {
  let best = CROP_IDS[0];
  for (const id of CROP_IDS) {
    if (CROPS[id].seasonTaste[seasonId] > CROPS[best].seasonTaste[seasonId]) best = id;
  }
  return best;
}
