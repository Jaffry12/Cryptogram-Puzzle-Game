// constants/DailyChallengeTypes.ts

export type ChallengeType = 
  | 'time_attack'
  | 'no_hints'
  | 'perfect'
  | 'marathon'
  | 'limited'
  | 'themed'
  | 'community'
  | 'reverse'
  | 'mystery';

export type ChallengeTheme = 
  | 'movies'
  | 'sayings'
  | 'songs'
  | 'history'
  | 'facts';

export interface ChallengeRewards {
  basePoints: number;
  baseStars: number;
  perfectBonusPoints?: number;
  speedBonusPoints?: number;
  badges: string[];
}

export interface DailyChallengeConfig {
  id: string;
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  type: ChallengeType;
  theme?: ChallengeTheme;
  
  // Display info
  title: string;
  description: string;
  icon: string;
  color: string;
  
  // Challenge settings
  difficulty: 'easy' | 'medium' | 'hard' | 'expert' | 'random';
  timeLimit?: number; // seconds
  hintsAvailable: number;
  mistakesAllowed: number;
  preFilledPercentage: number;
  puzzleCount?: number; // for marathon
  
  // Rewards
  rewards: ChallengeRewards;
  
  // Special features
  globalPuzzleId?: string;
  leaderboardEnabled: boolean;
  isReverse?: boolean;
}

// Challenge type definitions - EACH MODE IS NOW UNIQUE
export const CHALLENGE_CONFIGS: Record<ChallengeType, Partial<DailyChallengeConfig>> = {
  time_attack: {
    title: 'Time Attack',
    description: 'Beat the clock - solve under 5 minutes!',
    icon: '⏱️',
    color: '#F59E0B',
    timeLimit: 300, // 5 minutes - STRICT TIME PRESSURE
    hintsAvailable: 3,
    mistakesAllowed: 3, // More mistakes allowed since time is the challenge
    preFilledPercentage: 35, // More pre-fills to help with speed
    difficulty: 'medium',
    leaderboardEnabled: true,
    rewards: {
      basePoints: 300,
      baseStars: 4,
      speedBonusPoints: 250, // Big bonus for speed
      badges: ['speed_demon', 'lightning_fast'],
    },
  },
  
  no_hints: {
    title: 'No Hints Challenge',
    description: 'Pure skill - zero hints available',
    icon: '💡',
    color: '#8B5CF6',
    hintsAvailable: 0, // ZERO HINTS - This is the key difference
    mistakesAllowed: 3, // More mistakes to compensate for no hints
    preFilledPercentage: 35, // Higher pre-fills to balance difficulty
    difficulty: 'hard',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 450,
      baseStars: 5,
      perfectBonusPoints: 400,
      badges: ['pure_solver', 'genius_solver'],
    },
  },
  
  perfect: {
    title: 'Perfect Game',
    description: 'Flawless execution - one mistake and you fail',
    icon: '⭐',
    color: '#10B981',
    hintsAvailable: 2, // Limited hints
    mistakesAllowed: 0, // ZERO MISTAKES - Instant fail
    preFilledPercentage: 40, // More pre-fills since it's so strict
    difficulty: 'expert',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 700,
      baseStars: 10,
      badges: ['perfectionist', 'flawless_victory'],
    },
  },
  
  marathon: {
    title: 'Marathon Mode',
    description: 'Endurance test - complete 3 puzzles back-to-back',
    icon: '🔥',
    color: '#EF4444',
    puzzleCount: 3, // THREE PUZZLES - Progressive difficulty
    hintsAvailable: 6, // More hints for 3 puzzles
    mistakesAllowed: 3, // More mistakes for 3 puzzles (4 per puzzle)
    preFilledPercentage: 30,
    difficulty: 'medium',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 900,
      baseStars: 12,
      badges: ['marathon_master', 'endurance_champion'],
    },
  },
  
  limited: {
    title: 'Limited Pre-fills',
    description: 'Expert mode - only 10% letters revealed',
    icon: '🎯',
    color: '#EC4899',
    hintsAvailable: 1, // ONLY 1 HINT
    mistakesAllowed: 3, // FEWER mistakes - strict mode
    preFilledPercentage: 10, // MINIMAL pre-fills - this is the challenge
    difficulty: 'expert',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 800,
      baseStars: 9,
      perfectBonusPoints: 400,
      badges: ['expert_solver', 'minimal_master'],
    },
  },
  
  themed: {
    title: 'Themed Puzzle',
    description: 'Special category challenge',
    icon: '🎨',
    color: '#3B82F6',
    hintsAvailable: 4, // More hints for themed content
    mistakesAllowed: 3, // Balanced mistakes
    preFilledPercentage: 30,
    difficulty: 'easy',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 350,
      baseStars: 5,
      badges: ['culture_vulture', 'theme_master'],
    },
  },
  
  community: {
    title: 'Community Challenge',
    description: 'Global competition - same puzzle for everyone',
    icon: '🌍',
    color: '#06B6D4',
    hintsAvailable: 2, // Limited hints for fair competition
    mistakesAllowed: 3, // Standard mistakes
    preFilledPercentage: 25, // Less pre-fills for challenge
    difficulty: 'medium',
    leaderboardEnabled: true, // GLOBAL LEADERBOARD
    rewards: {
      basePoints: 500,
      baseStars: 6,
      badges: ['top_100', 'global_elite', 'community_champion'],
    },
  },
  
  reverse: {
    title: 'Reverse Mode',
    description: 'Decode the cipher - figure out letter mappings',
    icon: '🔄',
    color: '#A855F7',
    isReverse: true, // SPECIAL REVERSE GAMEPLAY
    hintsAvailable: 0, // No hints in reverse mode
    mistakesAllowed: 3, // Very strict - you map the letters
    preFilledPercentage: 0, // NO pre-fills - pure decoding
    difficulty: 'expert',
    leaderboardEnabled: false,
    rewards: {
      basePoints: 1000,
      baseStars: 12,
      badges: ['cipher_master', 'code_breaker'],
    },
  },
  
  mystery: {
    title: 'Mystery Challenge',
    description: 'Unknown rules - adapt and survive!',
    icon: '❓',
    color: '#64748B',
    hintsAvailable: 3,
    mistakesAllowed: 3,
    preFilledPercentage: 25,
    difficulty: 'random', // RANDOM DIFFICULTY each time
    leaderboardEnabled: false,
    rewards: {
      basePoints: 600,
      baseStars: 7,
      badges: ['risk_taker', 'mystery_solver'],
    },
  },
};

// Theme configurations with unique colors and icons
export const THEME_CONFIG: Record<ChallengeTheme, { name: string; icon: string; color: string }> = {
  movies: {
    name: 'Movie Quotes',
    icon: '🎬',
    color: '#EF4444',
  },
  sayings: {
    name: 'Famous Sayings',
    icon: '💭',
    color: '#8B5CF6',
  },
  songs: {
    name: 'Song Lyrics',
    icon: '🎵',
    color: '#EC4899',
  },
  history: {
    name: 'Historical Facts',
    icon: '📜',
    color: '#F59E0B',
  },
  facts: {
    name: 'Fun Facts',
    icon: '🧠',
    color: '#10B981',
  },
};