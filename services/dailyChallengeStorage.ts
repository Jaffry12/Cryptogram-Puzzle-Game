// services/dailyChallengeStorage.ts

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ChallengeCompletion {
  date: string; // YYYY-MM-DD
  challengeId: string;
  challengeType: string;
  completed: boolean;
  score: number;  // points earned for this completion
  time: number;
  mistakes: number;
  stars: number;
  rank?: number; // For community challenges
  badges: string[];
}

export interface DailyChallengeProgress {
  lastCompletedDate: string | null; // YYYY-MM-DD
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;

  /** Running total of all points earned from daily challenges */
  totalPoints: number;

  // Challenge history (last 30 days)
  completionHistory: ChallengeCompletion[];

  // Earned badges
  badges: string[];

  // Streak milestones achieved
  streakMilestones: number[];
}

const DAILY_CHALLENGE_KEY = '@daily_challenge_progress';

const defaultProgress: DailyChallengeProgress = {
  lastCompletedDate: null,
  currentStreak: 0,
  longestStreak: 0,
  totalCompleted: 0,
  totalPoints: 0,
  completionHistory: [],
  badges: [],
  streakMilestones: [],
};

/**
 * Safely parse stored JSON and migrate older shapes (without totalPoints)
 */
function parseAndMigrateProgress(json: string | null): DailyChallengeProgress {
  if (!json) return { ...defaultProgress };

  try {
    const parsed = JSON.parse(json) as Partial<DailyChallengeProgress>;

    // Base merge to ensure all fields exist
    const merged: DailyChallengeProgress = {
      ...defaultProgress,
      ...parsed,
      // Ensure arrays are arrays (avoid undefined)
      completionHistory: Array.isArray(parsed.completionHistory) ? parsed.completionHistory : [],
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      streakMilestones: Array.isArray(parsed.streakMilestones) ? parsed.streakMilestones : [],
      // Primitive fallbacks handled below
    };

    // If totalPoints missing from historical saves, compute from history
    if (typeof parsed.totalPoints !== 'number') {
      merged.totalPoints = computeTotalPointsFromHistory(merged.completionHistory);
    }

    // Guard other primitives (just in case)
    if (typeof merged.currentStreak !== 'number') merged.currentStreak = 0;
    if (typeof merged.longestStreak !== 'number') merged.longestStreak = 0;
    if (typeof merged.totalCompleted !== 'number') merged.totalCompleted = merged.completionHistory.length;
    if (merged.lastCompletedDate !== null && typeof merged.lastCompletedDate !== 'string') {
      merged.lastCompletedDate = null;
    }

    return merged;
  } catch (e) {
    console.error('Error parsing daily challenge progress, using defaults:', e);
    return { ...defaultProgress };
  }
}

/** Sum of scores across history (adjust if you want stars to add points too) */
function computeTotalPointsFromHistory(history: ChallengeCompletion[]): number {
  return history.reduce((sum, c) => sum + (Number(c.score) || 0), 0);
}

export const dailyChallengeStorage = {
  /**
   * Load daily challenge progress (with migration for older saves)
   */
  async loadProgress(): Promise<DailyChallengeProgress> {
    try {
      const data = await AsyncStorage.getItem(DAILY_CHALLENGE_KEY);
      const progress = parseAndMigrateProgress(data);

      // If we migrated something (e.g., computed totalPoints), persist the fixed shape
      await AsyncStorage.setItem(DAILY_CHALLENGE_KEY, JSON.stringify(progress));

      return progress;
    } catch (error) {
      console.error('Error loading daily challenge progress:', error);
      return { ...defaultProgress };
    }
  },

  /**
   * Save daily challenge progress
   */
  async saveProgress(progress: DailyChallengeProgress): Promise<void> {
    try {
      await AsyncStorage.setItem(DAILY_CHALLENGE_KEY, JSON.stringify(progress));
      console.log('✅ Daily challenge progress saved');
    } catch (error) {
      console.error('Error saving daily challenge progress:', error);
    }
  },

  /**
   * Check if challenge completed today
   */
  async isCompletedToday(): Promise<boolean> {
    const progress = await this.loadProgress();
    const today = new Date().toISOString().split('T')[0];
    return progress.lastCompletedDate === today;
  },

  /**
   * Complete today's challenge
   */
  async completeChallenge(completion: ChallengeCompletion): Promise<DailyChallengeProgress> {
    const progress = await this.loadProgress();
    const today = new Date().toISOString().split('T')[0];

    // Update completion history
    progress.completionHistory.push(completion);

    // Keep only last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];
    progress.completionHistory = progress.completionHistory.filter(c => c.date >= cutoffDate);

    // Update streak
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (progress.lastCompletedDate === yesterdayStr) {
      // Continuing streak
      progress.currentStreak += 1;
    } else if (progress.lastCompletedDate !== today) {
      // New streak or first completion
      progress.currentStreak = 1;
    }
    // (If lastCompletedDate === today, duplicate completion — ignore for streak)

    // Update longest streak
    if (progress.currentStreak > progress.longestStreak) {
      progress.longestStreak = progress.currentStreak;
    }

    // Update completion counters
    progress.lastCompletedDate = today;
    progress.totalCompleted += 1;

    // Update total points (adjust formula if you want to include stars as bonus)
    // Example bonus (optional): + (completion.stars * 5)
    const earned = Number(completion.score) || 0;
    progress.totalPoints += earned;

    // Add earned badges
    completion.badges.forEach(badge => {
      if (!progress.badges.includes(badge)) {
        progress.badges.push(badge);
      }
    });

    // Save
    await this.saveProgress(progress);
    return progress;
  },

  /**
   * Get current streak (0 if broken)
   */
  async getCurrentStreak(): Promise<number> {
    const progress = await this.loadProgress();

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (progress.lastCompletedDate === todayStr ||
        progress.lastCompletedDate === yesterdayStr) {
      return progress.currentStreak;
    }

    // Streak broken
    return 0;
  },

  /**
   * Get completion for a specific date
   */
  async getCompletionForDate(date: string): Promise<ChallengeCompletion | null> {
    const progress = await this.loadProgress();
    return progress.completionHistory.find(c => c.date === date) || null;
  },

  /**
   * Get today's completion
   */
  async getTodaysCompletion(): Promise<ChallengeCompletion | null> {
    const today = new Date().toISOString().split('T')[0];
    return this.getCompletionForDate(today);
  },

  /**
   * Check if specific badge earned
   */
  async hasBadge(badgeName: string): Promise<boolean> {
    const progress = await this.loadProgress();
    return progress.badges.includes(badgeName);
  },

  /**
   * Get all earned badges
   */
  async getAllBadges(): Promise<string[]> {
    const progress = await this.loadProgress();
    return progress.badges;
  },

  /**
   * Award streak milestone
   */
  async awardStreakMilestone(streak: number): Promise<void> {
    const progress = await this.loadProgress();
    if (!progress.streakMilestones.includes(streak)) {
      progress.streakMilestones.push(streak);
      await this.saveProgress(progress);
    }
  },

  /**
   * Reset all progress (for testing)
   */
  async resetProgress(): Promise<void> {
    try {
      await AsyncStorage.removeItem(DAILY_CHALLENGE_KEY);
      console.log('🔄 Daily challenge progress reset');
    } catch (error) {
      console.error('Error resetting daily challenge progress:', error);
    }
  },
};
