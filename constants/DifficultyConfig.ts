export interface DifficultySettings {
  level: number;
  tier: number;
  tierName: string;
  preFilledPercentage: number;
  targetLength: number;
  hintsAvailable: number;
  timeLimitSeconds: number | null;
  mistakesAllowed: number;
  cipherComplexity: 'simple' | 'random' | 'confusing' | 'advanced' | 'expert';
  pointsMultiplier: number;
  showFrequency: boolean;
  showVowelHints: boolean;
  hasPunctuation: boolean;
  // NEW: Fine-grained difficulty adjustments
  fillStrategy: 'all_unique' | 'most_unique' | 'repeated_only' | 'strategic' | 'minimal';
  fillQuality: number; // 0-100: How "helpful" the pre-filled letters are
}

interface TierSettings {
  preFilledStart: number;
  preFilledEnd: number;
  lengthStart: number;
  lengthEnd: number;
  hints: number;
  timeLimit: number | null;
  mistakes: number;
  complexity: 'simple' | 'random' | 'confusing' | 'advanced' | 'expert';
  fillStrategyStart: 'all_unique' | 'most_unique' | 'repeated_only' | 'strategic' | 'minimal';
  fillStrategyEnd: 'all_unique' | 'most_unique' | 'repeated_only' | 'strategic' | 'minimal';
}

const TIER_SETTINGS: Record<number, TierSettings> = {
  1: { // Beginner (1-15)
    preFilledStart: 60,
    preFilledEnd: 50,
    lengthStart: 15,
    lengthEnd: 30,
    hints: 5,
    timeLimit: null,
    mistakes: Infinity,
    complexity: 'simple',
    fillStrategyStart: 'all_unique',     // Level 1-5: All unique letters
    fillStrategyEnd: 'most_unique'       // Level 10-15: Most unique letters
  },
  2: { // Easy (16-30)
    preFilledStart: 45,
    preFilledEnd: 35,
    lengthStart: 30,
    lengthEnd: 50,
    hints: 4,
    timeLimit: 720, // 12 minutes
    mistakes: 7,
    complexity: 'random',
    fillStrategyStart: 'most_unique',    // Level 16-20: Most unique
    fillStrategyEnd: 'repeated_only'     // Level 25-30: Only repeated letters
  },
  3: { // Medium (31-50)
    preFilledStart: 30,
    preFilledEnd: 20,
    lengthStart: 50,
    lengthEnd: 80,
    hints: 3,
    timeLimit: 600, // 10 minutes
    mistakes: 5,
    complexity: 'confusing',
    fillStrategyStart: 'repeated_only',  // Level 31-35: Repeated letters
    fillStrategyEnd: 'strategic'         // Level 45-50: Strategic selection
  },
  4: { // Hard (51-75)
    preFilledStart: 15,
    preFilledEnd: 8,
    lengthStart: 80,
    lengthEnd: 120,
    hints: 2,
    timeLimit: 480, // 8 minutes
    mistakes: 3,
    complexity: 'advanced',
    fillStrategyStart: 'strategic',      // Level 51-60: Strategic
    fillStrategyEnd: 'minimal'           // Level 70-75: Minimal help
  },
  5: { // Expert (76-100)
    preFilledStart: 5,
    preFilledEnd: 0,
    lengthStart: 120,
    lengthEnd: 200,
    hints: 1,
    timeLimit: 360, // 6 minutes
    mistakes: 1,
    complexity: 'expert',
    fillStrategyStart: 'minimal',        // Level 76-85: Minimal
    fillStrategyEnd: 'minimal'           // Level 90-100: Almost nothing
  }
};

const TIER_NAMES = ['', 'Beginner', 'Easy', 'Medium', 'Hard', 'Expert'];

export function getDifficultySettings(level: number): DifficultySettings {
  // Determine tier
  let tier: number;
  let tierStart: number;
  let tierEnd: number;

  if (level <= 15) {
    tier = 1;
    tierStart = 1;
    tierEnd = 15;
  } else if (level <= 30) {
    tier = 2;
    tierStart = 16;
    tierEnd = 30;
  } else if (level <= 50) {
    tier = 3;
    tierStart = 31;
    tierEnd = 50;
  } else if (level <= 75) {
    tier = 4;
    tierStart = 51;
    tierEnd = 75;
  } else {
    tier = 5;
    tierStart = 76;
    tierEnd = 100;
  }

  // Calculate progression within tier (0 to 1)
  const tierProgress = (level - tierStart) / (tierEnd - tierStart);
  const settings = TIER_SETTINGS[tier];

  // Determine fill strategy based on level progression
  let fillStrategy: 'all_unique' | 'most_unique' | 'repeated_only' | 'strategic' | 'minimal';
  const strategyMap: Record<string, number> = {
    'all_unique': 0,
    'most_unique': 1,
    'repeated_only': 2,
    'strategic': 3,
    'minimal': 4
  };
  
  const startStrategyValue = strategyMap[settings.fillStrategyStart];
  const endStrategyValue = strategyMap[settings.fillStrategyEnd];
  const currentStrategyValue = Math.round(startStrategyValue + (endStrategyValue - startStrategyValue) * tierProgress);
  
  const strategyArray: ('all_unique' | 'most_unique' | 'repeated_only' | 'strategic' | 'minimal')[] = [
    'all_unique', 'most_unique', 'repeated_only', 'strategic', 'minimal'
  ];
  fillStrategy = strategyArray[currentStrategyValue];

  // Calculate fill quality (how helpful the pre-filled letters are)
  // 100 = most helpful, 0 = least helpful
  const fillQuality = Math.round(100 - (tierProgress * 30 + (tier - 1) * 20));

  return {
    level,
    tier,
    tierName: TIER_NAMES[tier],
    preFilledPercentage: Math.round(
      settings.preFilledStart - (settings.preFilledStart - settings.preFilledEnd) * tierProgress
    ),
    targetLength: Math.round(
      settings.lengthStart + (settings.lengthEnd - settings.lengthStart) * tierProgress
    ),
    hintsAvailable: settings.hints,
    timeLimitSeconds: settings.timeLimit,
    mistakesAllowed: settings.mistakes,
    cipherComplexity: settings.complexity,
    pointsMultiplier: tier,
    showFrequency: tier <= 2,
    showVowelHints: tier === 1,
    hasPunctuation: tier <= 3,
    fillStrategy,
    fillQuality
  };
}

export function getTierColor(tier: number): string {
  const colors = {
    1: '#22C55E', // Green - Beginner
    2: '#3B82F6', // Blue - Easy
    3: '#FBBF24', // Yellow - Medium
    4: '#F97316', // Orange - Hard
    5: '#EF4444', // Red - Expert
  };
  return colors[tier as keyof typeof colors] || '#9CA3AF';
}

export function calculateScore(
  textLength: number,
  tier: number,
  timeRemaining: number,
  mistakes: number
): number {
  const baseScore = textLength * 10;
  const tierMultiplier = tier;
  const timeBonus = timeRemaining * 2;
  const noMistakesBonus = mistakes === 0 ? 500 : 0;
  
  return Math.round(baseScore * tierMultiplier + timeBonus + noMistakesBonus);
}

export function getStars(mistakes: number, timeLimit: number | null, timeUsed: number): number {
  if (timeLimit && timeUsed > timeLimit) {
    return mistakes === 0 ? 2 : 1; // Overtime but completed
  }
  
  if (mistakes === 0) return 3; // Perfect
  if (mistakes <= 2) return 2; // Good
  return 1; // Completed
}