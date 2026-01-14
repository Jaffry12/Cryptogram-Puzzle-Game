import AsyncStorage from '@react-native-async-storage/async-storage';

export interface GameProgress {
  currentLevel: number;
  hearts: number;
  score: number;
  completedLevels: number[];
  bestTimes: { [level: number]: number };
  totalStars: number;
  levelStars: { [level: number]: number };
  hasSeenTutorial: boolean;
}

// ✅ Added puzzleData to save the cipher and structure
export interface GameState {
  userInputs: { [key: string]: string };
  mistakes: number;
  hintsRemaining: number;
  revealedHints: string[];
  timeRemaining: number | null;
  startTime: number;
  level: number;
  timestamp: number;
  selectedCell: { wordIndex: number; letterIndex: number } | null;
  puzzleData: any; // The entire puzzle structure (cipher, pre-filled, etc.)
}

const GAME_PROGRESS_KEY = '@game_progress';
const GAME_STATE_KEY = '@game_state';

// ✅ Flag that tells Home to advance to the next level after exiting success
const PENDING_ADVANCE_KEY = '@pending_advance_next_level';

const defaultProgress: GameProgress = {
  currentLevel: 1,
  hearts: 5,
  score: 0,
  completedLevels: [],
  bestTimes: {},
  totalStars: 0,
  levelStars: {},
  hasSeenTutorial: false,
};

export const gameStorage = {
  // Save complete game progress
  async saveProgress(progress: GameProgress): Promise<void> {
    try {
      await AsyncStorage.setItem(GAME_PROGRESS_KEY, JSON.stringify(progress));
    } catch (error) {
      console.error('Error saving game progress:', error);
    }
  },

  // Load game progress
  async loadProgress(): Promise<GameProgress> {
    try {
      const data = await AsyncStorage.getItem(GAME_PROGRESS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      return defaultProgress;
    } catch (error) {
      console.error('Error loading game progress:', error);
      return defaultProgress;
    }
  },

  // Save current game state (for resuming mid-game)
  async saveGameState(state: GameState): Promise<void> {
    try {
      await AsyncStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
      console.log('✅ Game state saved successfully');
    } catch (error) {
      console.error('Error saving game state:', error);
    }
  },

  // Load game state
  async loadGameState(): Promise<GameState | null> {
    try {
      const data = await AsyncStorage.getItem(GAME_STATE_KEY);
      if (data) {
        const state = JSON.parse(data);
        // Only return state if it's less than 24 hours old
        const now = Date.now();
        if (now - state.timestamp < 24 * 60 * 60 * 1000) {
          console.log('✅ Game state loaded successfully');
          return state;
        } else {
          console.log('⏰ Game state expired, clearing...');
          await this.clearGameState();
        }
      }
      return null;
    } catch (error) {
      console.error('Error loading game state:', error);
      return null;
    }
  },

  // Clear game state (after completing or abandoning level)
  async clearGameState(): Promise<void> {
    try {
      await AsyncStorage.removeItem(GAME_STATE_KEY);
      console.log('🗑️ Game state cleared');
    } catch (error) {
      console.error('Error clearing game state:', error);
    }
  },

  // Update specific fields
  async updateLevel(level: number): Promise<void> {
    const progress = await this.loadProgress();
    progress.currentLevel = level;
    await this.saveProgress(progress);
  },

  async updateHearts(hearts: number): Promise<void> {
    const progress = await this.loadProgress();
    progress.hearts = hearts;
    await this.saveProgress(progress);
  },

  async updateScore(score: number): Promise<void> {
    const progress = await this.loadProgress();
    progress.score = score;
    await this.saveProgress(progress);
  },

  async completeLevel(level: number, time: number, stars: number): Promise<void> {
    const progress = await this.loadProgress();

    // Add to completed levels if not already there
    if (!progress.completedLevels.includes(level)) {
      progress.completedLevels.push(level);
    }

    // Update best time if this is better
    if (!progress.bestTimes[level] || time < progress.bestTimes[level]) {
      progress.bestTimes[level] = time;
    }

    // Update stars for this level (keep highest)
    if (!progress.levelStars[level] || stars > progress.levelStars[level]) {
      progress.levelStars[level] = stars;
    }

    // Recalculate total stars
    progress.totalStars = Object.values(progress.levelStars).reduce((sum, s) => sum + s, 0);

    await this.saveProgress(progress);

    // Clear game state after completing level
    await this.clearGameState();
  },

  async markTutorialComplete(): Promise<void> {
    const progress = await this.loadProgress();
    progress.hasSeenTutorial = true;
    await this.saveProgress(progress);
  },

  // ✅ Mark whether Home should advance to the next level after exit
  async setPendingAdvanceNextLevel(flag: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(PENDING_ADVANCE_KEY, flag ? '1' : '0');
    } catch (error) {
      console.error('Error setting pending advance flag:', error);
    }
  },

  // ✅ Read (without consuming) the pending-advance flag
  async getPendingAdvanceNextLevel(): Promise<boolean> {
    try {
      const v = await AsyncStorage.getItem(PENDING_ADVANCE_KEY);
      return v === '1';
    } catch (error) {
      console.error('Error reading pending advance flag:', error);
      return false;
    }
  },

  // ✅ Consume the pending-advance flag (read & clear)
  async consumePendingAdvanceNextLevel(): Promise<boolean> {
    try {
      const v = await AsyncStorage.getItem(PENDING_ADVANCE_KEY);
      if (v === '1') {
        await AsyncStorage.removeItem(PENDING_ADVANCE_KEY);
        return true;
      }
    } catch (error) {
      console.error('Error consuming pending advance flag:', error);
    }
    return false;
  },

  // Reset all progress
  async resetProgress(): Promise<void> {
    try {
      await AsyncStorage.removeItem(GAME_PROGRESS_KEY);
      await AsyncStorage.removeItem(GAME_STATE_KEY);
      await AsyncStorage.removeItem(PENDING_ADVANCE_KEY); // ✅ clear new flag too
      console.log('🔄 All progress reset');
    } catch (error) {
      console.error('Error resetting progress:', error);
    }
  },
};
