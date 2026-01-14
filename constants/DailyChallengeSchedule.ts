// constants/DailyChallengeSchedule.ts

import { ChallengeTheme, ChallengeType } from './DailyChallengeTypes';

/**
 * Monthly rotation schedule for daily challenges
 * Determines which challenge type appears on which day
 */

export interface DaySchedule {
  day: number; // Day of month (1-31)
  type: ChallengeType;
  theme?: ChallengeTheme;
}

// Base monthly schedule (repeats every month)
export const MONTHLY_SCHEDULE: DaySchedule[] = [
  // Week 1
  { day: 1, type: 'time_attack' },
  { day: 2, type: 'no_hints' },
  { day: 3, type: 'perfect' },
  { day: 4, type: 'marathon' },
  { day: 5, type: 'limited' },
  { day: 6, type: 'themed', theme: 'movies' },
  { day: 7, type: 'community' }, // Sunday
  
  // Week 2
  { day: 8, type: 'time_attack' },
  { day: 9, type: 'no_hints' },
  { day: 10, type: 'perfect' },
  { day: 11, type: 'marathon' },
  { day: 12, type: 'limited' },
  { day: 13, type: 'themed', theme: 'sayings' },
  { day: 14, type: 'community' }, // Sunday
  
  // Week 3
  { day: 15, type: 'time_attack' },
  { day: 16, type: 'no_hints' },
  { day: 17, type: 'perfect' },
  { day: 18, type: 'marathon' },
  { day: 19, type: 'limited' },
  { day: 20, type: 'themed', theme: 'songs' },
  { day: 21, type: 'community' }, // Sunday
  
  // Week 4
  { day: 22, type: 'time_attack' },
  { day: 23, type: 'no_hints' },
  { day: 24, type: 'perfect' },
  { day: 25, type: 'marathon' },
  { day: 26, type: 'limited' },
  { day: 27, type: 'themed', theme: 'history' },
  { day: 28, type: 'community' }, // Sunday
  
  // Week 5 (if month has 29-31 days)
  { day: 29, type: 'mystery' },
  { day: 30, type: 'time_attack' },
  { day: 31, type: 'reverse' }, // Last day of month = Reverse Mode
];

/**
 * Get challenge type for a specific date
 */
export function getChallengeForDate(date: Date): DaySchedule {
  const dayOfMonth = date.getDate();
  
  // Check if it's Sunday (always community challenge)
  const dayOfWeek = date.getDay();
  if (dayOfWeek === 0) {
    return { day: dayOfMonth, type: 'community' };
  }
  
  // Check if it's the last day of the month (reverse mode)
  const lastDayOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  if (dayOfMonth === lastDayOfMonth && lastDayOfMonth === 31) {
    return { day: dayOfMonth, type: 'reverse' };
  }
  
  // Find in schedule
  const schedule = MONTHLY_SCHEDULE.find(s => s.day === dayOfMonth);
  
  if (schedule) {
    return schedule;
  }
  
  // Fallback: Use modulo to cycle through basic challenges
  const basicChallenges: ChallengeType[] = [
    'time_attack',
    'no_hints',
    'perfect',
    'marathon',
    'limited',
  ];
  
  const index = (dayOfMonth - 1) % basicChallenges.length;
  return { day: dayOfMonth, type: basicChallenges[index] };
}

/**
 * Get challenge type for today
 */
export function getTodaysChallenge(): DaySchedule {
  return getChallengeForDate(new Date());
}

/**
 * Get challenge type for tomorrow
 */
export function getTomorrowsChallenge(): DaySchedule {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return getChallengeForDate(tomorrow);
}

/**
 * Get upcoming challenges (next 7 days)
 */
export function getUpcomingChallenges(days: number = 7): DaySchedule[] {
  const challenges: DaySchedule[] = [];
  const today = new Date();
  
  for (let i = 1; i <= days; i++) {
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + i);
    challenges.push(getChallengeForDate(futureDate));
  }
  
  return challenges;
}