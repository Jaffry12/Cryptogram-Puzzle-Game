// services/dailyChallengeService.ts

import { getMarathonPuzzles, getPuzzleForChallengeType } from '../constants/DailyChallengePuzzles';
import { getChallengeForDate } from '../constants/DailyChallengeSchedule';
import { CHALLENGE_CONFIGS, DailyChallengeConfig, THEME_CONFIG } from '../constants/DailyChallengeTypes';

/**
 * Generate daily challenge configuration for a specific date
 */
export function generateDailyChallenge(date: Date = new Date()): DailyChallengeConfig {
  const schedule = getChallengeForDate(date);
  const baseConfig = CHALLENGE_CONFIGS[schedule.type];
  
  // Generate unique ID for this challenge
  const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
  const challengeId = `daily_${dateStr}_${schedule.type}`;
  
  // Build the complete configuration
  const challenge: DailyChallengeConfig = {
    id: challengeId,
    date: dateStr,
    dayOfMonth: date.getDate(),
    type: schedule.type,
    theme: schedule.theme,
    
    // Copy base config
    title: baseConfig.title || 'Daily Challenge',
    description: baseConfig.description || 'Complete today\'s challenge',
    icon: baseConfig.icon || '🎯',
    color: baseConfig.color || '#3B82F6',
    
    difficulty: baseConfig.difficulty || 'medium',
    timeLimit: baseConfig.timeLimit,
    hintsAvailable: baseConfig.hintsAvailable ?? 3,
    mistakesAllowed: baseConfig.mistakesAllowed ?? 5,
    preFilledPercentage: baseConfig.preFilledPercentage ?? 30,
    puzzleCount: baseConfig.puzzleCount,
    
    rewards: baseConfig.rewards || {
      basePoints: 300,
      baseStars: 4,
      badges: [],
    },
    
    globalPuzzleId: baseConfig.leaderboardEnabled ? challengeId : undefined,
    leaderboardEnabled: baseConfig.leaderboardEnabled ?? false,
    isReverse: baseConfig.isReverse,
  };
  
  // Override title and description for themed challenges
  if (schedule.theme && THEME_CONFIG[schedule.theme]) {
    const themeInfo = THEME_CONFIG[schedule.theme];
    challenge.title = themeInfo.name;
    challenge.description = `Solve today's ${themeInfo.name.toLowerCase()} puzzle`;
    challenge.icon = themeInfo.icon;
    challenge.color = themeInfo.color;
  }
  
  // For mystery challenges, randomize difficulty
  if (schedule.type === 'mystery') {
    const difficulties = ['easy', 'medium', 'hard', 'expert'];
    const randomDiff = difficulties[Math.floor(Math.random() * difficulties.length)];
    challenge.difficulty = randomDiff as any;
    
    // Adjust parameters based on random difficulty
    const difficultyMap = {
      easy: { preFilled: 50, mistakes: 8, hints: 5 },
      medium: { preFilled: 30, mistakes: 5, hints: 3 },
      hard: { preFilled: 20, mistakes: 3, hints: 2 },
      expert: { preFilled: 10, mistakes: 2, hints: 1 },
    };
    
    const settings = difficultyMap[randomDiff as keyof typeof difficultyMap];
    challenge.preFilledPercentage = settings.preFilled;
    challenge.mistakesAllowed = settings.mistakes;
    challenge.hintsAvailable = settings.hints;
  }
  
  return challenge;
}

/**
 * Get today's daily challenge
 */
export function getTodaysDailyChallenge(): DailyChallengeConfig {
  return generateDailyChallenge(new Date());
}

/**
 * Get puzzle text for a daily challenge
 * NOW USES UNIQUE PUZZLE POOLS FOR EACH MODE
 */
export function getDailyChallengePuzzleText(challenge: DailyChallengeConfig): string {
  // For marathon, return indicator (handled separately with 3 puzzles)
  if (challenge.type === 'marathon') {
    return 'MARATHON_MODE';
  }
  
  // Get puzzle from the appropriate pool for this challenge type
  return getPuzzleForChallengeType(challenge.type, challenge.dayOfMonth, challenge.theme);
}

/**
 * Check if user can play daily challenge
 * (Must be level 3 or higher)
 */
export function canPlayDailyChallenge(userLevel: number): boolean {
  return userLevel >= 3;
}

/**
 * Calculate bonus points for challenge completion
 */
export function calculateChallengeBonus(
  challenge: DailyChallengeConfig,
  completionTime: number,
  mistakes: number
): { bonusPoints: number; bonusStars: number; earnedBadges: string[] } {
  let bonusPoints = 0;
  let bonusStars = 0;
  const earnedBadges: string[] = [];
  
  // Perfect game bonus (no mistakes)
  if (mistakes === 0 && challenge.rewards.perfectBonusPoints) {
    bonusPoints += challenge.rewards.perfectBonusPoints;
    bonusStars += 3;
    
    // Award relevant badges
    if (challenge.type === 'no_hints' && challenge.rewards.badges.includes('genius_solver')) {
      earnedBadges.push('genius_solver');
    }
    if (challenge.type === 'perfect' && challenge.rewards.badges.includes('perfectionist')) {
      earnedBadges.push('perfectionist');
    }
    if (challenge.type === 'limited' && challenge.rewards.badges.includes('minimal_master')) {
      earnedBadges.push('minimal_master');
    }
  }
  
  // Speed bonus for time attack
  if (challenge.type === 'time_attack' && challenge.timeLimit && completionTime < 180 && challenge.rewards.speedBonusPoints) {
    bonusPoints += challenge.rewards.speedBonusPoints;
    bonusStars += 2;
    
    if (challenge.rewards.badges.includes('speed_demon')) {
      earnedBadges.push('speed_demon');
    }
    
    // Extra fast completion (under 2 minutes)
    if (completionTime < 120) {
      earnedBadges.push('lightning_fast');
      bonusPoints += 100;
      bonusStars += 1;
    }
  }
  
  // Challenge-specific badges
  if (challenge.type === 'marathon' && mistakes <= 5) {
    earnedBadges.push('marathon_master');
    if (mistakes <= 2) {
      earnedBadges.push('endurance_champion');
      bonusPoints += 200;
    }
  }
  
  if (challenge.type === 'limited' && mistakes === 0) {
    earnedBadges.push('expert_solver');
  }
  
  if (challenge.type === 'reverse') {
    earnedBadges.push('cipher_master');
    if (mistakes === 0) {
      earnedBadges.push('code_breaker');
      bonusPoints += 300;
    }
  }
  
  if (challenge.type === 'mystery') {
    earnedBadges.push('risk_taker');
    if (mistakes <= 2) {
      earnedBadges.push('mystery_solver');
      bonusPoints += 150;
    }
  }
  
  if (challenge.type === 'community') {
    // Community badges based on rank (awarded in leaderboard service)
    if (challenge.rewards.badges.includes('community_champion')) {
      earnedBadges.push('community_champion');
    }
  }
  
  if (challenge.type === 'themed') {
    earnedBadges.push('theme_master');
  }
  
  if (challenge.type === 'no_hints' && mistakes === 0) {
    earnedBadges.push('pure_solver');
  }
  
  return { bonusPoints, bonusStars, earnedBadges };
}

/**
 * Get marathon puzzles for the challenge
 */
export function getMarathonPuzzlesForChallenge(dayOfMonth: number): string[] {
  return getMarathonPuzzles(dayOfMonth);
}