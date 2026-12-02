// The five crops: what they cost, how long they take, what they pay, and which season
// rewards them. Each crop is recognisable at every growth stage by its own shape and colour.

export const CROPS = {
  pea: {
    id: 'pea',
    name: 'Pea',
    seedCost: 3,
    sellPrice: 6,
    growDays: 2,
    season: 0, // Spring
    sprout: '#7ec850',
    leaf: '#58a34a',
    fruit: '#8ed081',
    blurb: 'Quick and cheap',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    seedCost: 6,
    sellPrice: 14,
    growDays: 4,
    season: 1, // Summer
    sprout: '#6fbf5a',
    leaf: '#3e7d33',
    fruit: '#e5534b',
    blurb: 'Summer star',
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    seedCost: 7,
    sellPrice: 20,
    growDays: 5,
    season: -1, // no season bonus, steady earner
    sprout: '#8fce62',
    leaf: '#4d8a3a',
    fruit: '#f2c94c',
    blurb: 'Tall and steady',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedCost: 10,
    sellPrice: 28,
    growDays: 6,
    season: 2, // Autumn
    sprout: '#7ec850',
    leaf: '#2f6b2a',
    fruit: '#ef8f2e',
    blurb: 'Slow, big payoff',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    seedCost: 4,
    sellPrice: 9,
    growDays: 3,
    season: 3, // Winter
    sprout: '#86c95c',
    leaf: '#4c8a3f',
    fruit: '#ef7d2e',
    blurb: 'Hardy in winter',
  },
};

export const CROP_ORDER = ['pea', 'tomato', 'corn', 'pumpkin', 'carrot'];

/** The crop the season rewards (its sell price doubles), or null when none. */
export function seasonCrop(seasonIndex) {
  for (const id of CROP_ORDER) {
    if (CROPS[id].season === seasonIndex) return CROPS[id];
  }
  return null;
}

/** What one harvested crop pays right now (season bonus applied). */
export function sellPrice(crop, seasonIndex) {
  return crop.season === seasonIndex ? crop.sellPrice * 2 : crop.sellPrice;
}
