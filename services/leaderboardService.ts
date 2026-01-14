// services/leaderboardService.ts

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  score: number;
  time: number;
  mistakes: number;
  rank: number;
  completedAt: string; // ISO timestamp
}

export interface CommunityLeaderboard {
  challengeId: string;
  date: string;
  entries: LeaderboardEntry[];
  totalPlayers: number;
  lastUpdated: string;
}

const LEADERBOARD_KEY_PREFIX = '@leaderboard_';

/**
 * Calculate leaderboard score
 * Formula: (1000 - time_in_seconds) - (mistakes × 50)
 */
export function calculateLeaderboardScore(timeInSeconds: number, mistakes: number): number {
  const timeScore = Math.max(0, 1000 - timeInSeconds);
  const mistakePenalty = mistakes * 50;
  return Math.max(0, timeScore - mistakePenalty);
}

/**
 * Simulated leaderboard service
 * In production, this would connect to a backend API
 */
export const leaderboardService = {
  /**
   * Submit score to leaderboard
   */
  async submitScore(
    challengeId: string,
    userId: string,
    userName: string,
    time: number,
    mistakes: number
  ): Promise<{ rank: number; score: number }> {
    const score = calculateLeaderboardScore(time, mistakes);
    
    // Load existing leaderboard
    const leaderboard = await this.getLeaderboard(challengeId);
    
    // Create new entry
    const entry: LeaderboardEntry = {
      userId,
      userName,
      score,
      time,
      mistakes,
      rank: 0, // Will be calculated
      completedAt: new Date().toISOString(),
    };
    
    // Add to entries and sort
    leaderboard.entries.push(entry);
    leaderboard.entries.sort((a, b) => b.score - a.score);
    
    // Assign ranks
    leaderboard.entries.forEach((e, index) => {
      e.rank = index + 1;
    });
    
    // Update metadata
    leaderboard.totalPlayers = leaderboard.entries.length;
    leaderboard.lastUpdated = new Date().toISOString();
    
    // Save
    await this.saveLeaderboard(challengeId, leaderboard);
    
    // Find user's rank
    const userEntry = leaderboard.entries.find(e => e.userId === userId);
    
    return {
      rank: userEntry?.rank || 0,
      score,
    };
  },

  /**
   * Get leaderboard for a challenge
   */
  async getLeaderboard(challengeId: string): Promise<CommunityLeaderboard> {
    try {
      const key = `${LEADERBOARD_KEY_PREFIX}${challengeId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (data) {
        return JSON.parse(data);
      }
      
      // Return empty leaderboard
      return {
        challengeId,
        date: new Date().toISOString().split('T')[0],
        entries: [],
        totalPlayers: 0,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      return {
        challengeId,
        date: new Date().toISOString().split('T')[0],
        entries: [],
        totalPlayers: 0,
        lastUpdated: new Date().toISOString(),
      };
    }
  },

  /**
   * Save leaderboard
   */
  async saveLeaderboard(challengeId: string, leaderboard: CommunityLeaderboard): Promise<void> {
    try {
      const key = `${LEADERBOARD_KEY_PREFIX}${challengeId}`;
      await AsyncStorage.setItem(key, JSON.stringify(leaderboard));
    } catch (error) {
      console.error('Error saving leaderboard:', error);
    }
  },

  /**
   * Get top N players
   */
  async getTopPlayers(challengeId: string, limit: number = 100): Promise<LeaderboardEntry[]> {
    const leaderboard = await this.getLeaderboard(challengeId);
    return leaderboard.entries.slice(0, limit);
  },

  /**
   * Get user's rank
   */
  async getUserRank(challengeId: string, userId: string): Promise<number | null> {
    const leaderboard = await this.getLeaderboard(challengeId);
    const entry = leaderboard.entries.find(e => e.userId === userId);
    return entry?.rank || null;
  },

  /**
   * Get players around user's rank
   */
  async getPlayersAroundUser(
    challengeId: string,
    userId: string,
    range: number = 5
  ): Promise<LeaderboardEntry[]> {
    const leaderboard = await this.getLeaderboard(challengeId);
    const userEntry = leaderboard.entries.find(e => e.userId === userId);
    
    if (!userEntry) {
      return [];
    }
    
    const userIndex = leaderboard.entries.indexOf(userEntry);
    const startIndex = Math.max(0, userIndex - range);
    const endIndex = Math.min(leaderboard.entries.length, userIndex + range + 1);
    
    return leaderboard.entries.slice(startIndex, endIndex);
  },

  /**
   * Generate mock leaderboard data for demo purposes
   */
  async generateMockLeaderboard(challengeId: string, count: number = 100): Promise<void> {
    const names = [
      'Alex', 'Bailey', 'Casey', 'Drew', 'Elliot', 'Finley', 'Grey', 'Harley',
      'Indigo', 'Jordan', 'Kendall', 'Logan', 'Morgan', 'Nico', 'Parker', 'Quinn',
      'Reese', 'Sage', 'Taylor', 'Val', 'Winter', 'Zion',
    ];
    
    const entries: LeaderboardEntry[] = [];
    
    for (let i = 0; i < count; i++) {
      const time = 120 + Math.floor(Math.random() * 180); // 2-5 minutes
      const mistakes = Math.floor(Math.random() * 5);
      const score = calculateLeaderboardScore(time, mistakes);
      
      entries.push({
        userId: `user_${i}`,
        userName: `${names[i % names.length]}${Math.floor(Math.random() * 1000)}`,
        score,
        time,
        mistakes,
        rank: i + 1,
        completedAt: new Date().toISOString(),
      });
    }
    
    // Sort by score
    entries.sort((a, b) => b.score - a.score);
    
    // Reassign ranks
    entries.forEach((e, index) => {
      e.rank = index + 1;
    });
    
    const leaderboard: CommunityLeaderboard = {
      challengeId,
      date: new Date().toISOString().split('T')[0],
      entries,
      totalPlayers: count,
      lastUpdated: new Date().toISOString(),
    };
    
    await this.saveLeaderboard(challengeId, leaderboard);
  },
};