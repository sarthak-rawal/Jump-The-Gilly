// XP and stat progression system (client-side helpers)

export const STAT_KEYS = ['hands', 'legs', 'takedown', 'tdDefense', 'submission', 'mma'];

export const STAT_LABELS = {
  hands:      'Hands',
  legs:       'Legs',
  takedown:   'Takedown',
  tdDefense:  'TD Defense',
  submission: 'Submission',
  mma:        'MMA'
};

export const STAT_CATEGORIES = {
  Striking:  ['hands', 'legs'],
  Grappling: ['takedown', 'tdDefense', 'submission'],
  MMA:       ['mma']
};

export function calculateOverall(stats) {
  const vals = STAT_KEYS.map(k => stats[k] || 0);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

// Simulate XP application locally for post-fight preview
// Returns { newStats, newXpAccumulators, newOverall, statIncreases }
export function applyXPLocally(currentStats, currentXP, opponentBackground, won) {
  if (!won) return null;

  const BASE = 50;
  const BONUSES = {
    MMA:        { hands: 10, legs: 10, takedown: 10, tdDefense: 10, submission: 10, mma: 10 },
    Boxing:     { hands: 30, legs: 0,  takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    Kickboxing: { hands: 15, legs: 15, takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    'Muay Thai':{ hands: 15, legs: 15, takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    Wrestling:  { hands: 0,  legs: 0,  takedown: 15, tdDefense: 15, submission: 0,  mma: 0  },
    BJJ:        { hands: 0,  legs: 0,  takedown: 0,  tdDefense: 15, submission: 15, mma: 0  },
    Sambo:      { hands: 10, legs: 10, takedown: 10, tdDefense: 10, submission: 10, mma: 10 }
  };

  const bonus = BONUSES[opponentBackground] || {};
  const newStats = { ...currentStats };
  const newXP = { ...currentXP };
  const statIncreases = {};
  const xpGained = {};

  STAT_KEYS.forEach(stat => {
    const gain = BASE + (bonus[stat] || 0);
    xpGained[stat] = gain;
    newXP[stat] = (newXP[stat] || 0) + gain;
    statIncreases[stat] = 0;

    while (newXP[stat] >= 50) {
      newXP[stat] -= 50;
      newStats[stat] = Math.min(100, newStats[stat] + 1);
      statIncreases[stat]++;
    }
  });

  return {
    newStats,
    newXpAccumulators: newXP,
    newOverall: calculateOverall(newStats),
    statIncreases,
    xpGained
  };
}

// Starting stats by background — must average to 70
export const BACKGROUND_STARTING_STATS = {
  MMA:        { hands: 70, legs: 70, takedown: 70, tdDefense: 70, submission: 70, mma: 70 },
  Boxing:     { hands: 90, legs: 75, takedown: 60, tdDefense: 70, submission: 55, mma: 70 },
  Kickboxing: { hands: 80, legs: 80, takedown: 60, tdDefense: 65, submission: 55, mma: 80 },
  'Muay Thai':{ hands: 80, legs: 85, takedown: 55, tdDefense: 65, submission: 50, mma: 85 },
  Wrestling:  { hands: 60, legs: 60, takedown: 85, tdDefense: 85, submission: 65, mma: 65 },
  BJJ:        { hands: 55, legs: 55, takedown: 70, tdDefense: 80, submission: 90, mma: 70 },
  Sambo:      { hands: 70, legs: 65, takedown: 80, tdDefense: 75, submission: 75, mma: 55 }
};

export const BACKGROUNDS = Object.keys(BACKGROUND_STARTING_STATS);

// XP bar display data: how full is each stat's XP bar
export function getXPBarData(xpAccumulators) {
  return STAT_KEYS.reduce((acc, k) => ({
    ...acc,
    [k]: {
      current: xpAccumulators[k] || 0,
      max: 50,
      percent: Math.min(100, ((xpAccumulators[k] || 0) / 50) * 100)
    }
  }), {});
}
