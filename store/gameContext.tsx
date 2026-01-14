import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { DifficultySettings, getDifficultySettings } from '../constants/DifficultyConfig';
import { getPuzzleText } from '../constants/PuzzleData';
import { GameProgress, gameStorage } from '../services/gameStorage';

interface Letter {
  original: string;
  encrypted: string;
  cipherNumber: number;
  isPreFilled?: boolean;
}

interface Word {
  letters: Letter[];
}

interface SimplePuzzle {
  id: string;
  words: Word[];
  level: number;
  difficulty: DifficultySettings;
  originalText: string;
}

interface GameContextType {
  hearts: number;
  currentLevel: number;
  currentPuzzle: SimplePuzzle | null;
  hintsRemaining: number;
  mistakes: number;
  timeRemaining: number | null;
  score: number;
  stars: number;
  totalStars: number;
  hasSeenTutorial: boolean;
  isLoading: boolean;
  setCurrentPuzzle: (puzzle: SimplePuzzle) => void;
  loseHeart: () => void;
  resetHearts: () => void;
  nextLevel: () => void;
  generatePuzzle: (level: number) => void;
  useHint: () => void;
  addMistake: () => void;
  resetMistakes: () => void;
  updateTimeRemaining: (time: number) => void;
  addScore: (points: number) => void;
  setStars: (stars: number) => void;
  resetGame: () => void;
  completeTutorial: () => void;
  saveProgress: () => Promise<void>;
  setHintsRemaining: (hints: number) => void;
  setMistakes: (mistakes: number) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

// Cipher generators
const createRandomCipher = (): { [key: string]: string } => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const shuffled = alphabet.split('').sort(() => Math.random() - 0.5).join('');
  const cipher: { [key: string]: string } = {};
  for (let i = 0; i < alphabet.length; i++) {
    cipher[alphabet[i]] = shuffled[i];
  }
  return cipher;
};

// FIXED: Proper Fisher-Yates shuffle to ensure unique cipher numbers
const createRandomCipherNumbers = (): { [key: string]: number } => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  
  // Create array of numbers 1-26
  const numbers = Array.from({ length: 26 }, (_, i) => i + 1);
  
  // Fisher-Yates shuffle algorithm for proper randomization
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }
  
  // Map each letter to a unique number
  const cipherNumbers: { [key: string]: number } = {};
  for (let i = 0; i < alphabet.length; i++) {
    cipherNumbers[alphabet[i]] = numbers[i];
  }
  
  return cipherNumbers;
};

// Helper function to fill remaining slots randomly if needed
function fillRemaining(
  allPositions: { wordIndex: number; letterIndex: number; char: string }[],
  selected: { wordIndex: number; letterIndex: number }[],
  count: number
): { wordIndex: number; letterIndex: number }[] {
  const remaining = allPositions.filter(pos => 
    !selected.some(s => s.wordIndex === pos.wordIndex && s.letterIndex === pos.letterIndex)
  );
  
  // Fisher-Yates shuffle for remaining positions
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }
  
  while (selected.length < count && remaining.length > 0) {
    const pos = remaining.shift()!;
    selected.push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  }
  
  return selected.slice(0, count);
}

// Pre-fill strategies
function selectAllUniqueLetters(
  positions: { wordIndex: number; letterIndex: number; char: string }[],
  words: string[],
  count: number,
  quality: number
): { wordIndex: number; letterIndex: number }[] {
  const selected: { wordIndex: number; letterIndex: number }[] = [];
  
  const letterFrequency: { [key: string]: { wordIndex: number; letterIndex: number }[] } = {};
  positions.forEach(pos => {
    if (!letterFrequency[pos.char]) {
      letterFrequency[pos.char] = [];
    }
    letterFrequency[pos.char].push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  });
  
  const uniqueLetters = Object.entries(letterFrequency)
    .sort((a, b) => b[1].length - a[1].length);
  
  uniqueLetters.forEach(([char, occurrences]) => {
    if (selected.length < count) {
      selected.push(occurrences[0]);
    }
  });
  
  if (selected.length < count && quality >= 80) {
    const commonLetters = ['E', 'A', 'O', 'T', 'I', 'N'];
    commonLetters.forEach(letter => {
      if (letterFrequency[letter] && selected.length < count) {
        letterFrequency[letter].forEach((pos, index) => {
          if (index > 0 && selected.length < count) {
            const alreadySelected = selected.some(s => s.wordIndex === pos.wordIndex && s.letterIndex === pos.letterIndex);
            if (!alreadySelected) {
              selected.push(pos);
            }
          }
        });
      }
    });
  }
  
  return fillRemaining(positions, selected, count);
}

function selectMostUniqueLetters(
  positions: { wordIndex: number; letterIndex: number; char: string }[],
  words: string[],
  count: number,
  quality: number
): { wordIndex: number; letterIndex: number }[] {
  const selected: { wordIndex: number; letterIndex: number }[] = [];
  
  const letterFrequency: { [key: string]: { wordIndex: number; letterIndex: number }[] } = {};
  positions.forEach(pos => {
    if (!letterFrequency[pos.char]) {
      letterFrequency[pos.char] = [];
    }
    letterFrequency[pos.char].push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  });
  
  const lettersByFrequency = Object.entries(letterFrequency)
    .sort((a, b) => b[1].length - a[1].length);
  
  const lettersToInclude = Math.ceil(lettersByFrequency.length * (quality / 100));
  
  for (let i = 0; i < Math.min(lettersToInclude, lettersByFrequency.length) && selected.length < count; i++) {
    selected.push(lettersByFrequency[i][1][0]);
  }
  
  return fillRemaining(positions, selected, count);
}

function selectRepeatedLetters(
  positions: { wordIndex: number; letterIndex: number; char: string }[],
  words: string[],
  count: number,
  quality: number
): { wordIndex: number; letterIndex: number }[] {
  const selected: { wordIndex: number; letterIndex: number }[] = [];
  const vowels = ['A', 'E', 'I', 'O', 'U'];
  
  const letterFrequency: { [key: string]: { wordIndex: number; letterIndex: number }[] } = {};
  positions.forEach(pos => {
    if (!letterFrequency[pos.char]) {
      letterFrequency[pos.char] = [];
    }
    letterFrequency[pos.char].push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  });
  
  const repeatedLetters = Object.entries(letterFrequency)
    .filter(([_, occurrences]) => occurrences.length >= 2)
    .sort((a, b) => b[1].length - a[1].length);
  
  const minFrequency = quality >= 70 ? 2 : quality >= 50 ? 3 : 4;
  
  repeatedLetters.forEach(([char, occurrences]) => {
    if (occurrences.length >= minFrequency && selected.length < count) {
      selected.push(occurrences[0]);
    }
  });
  
  if (quality >= 60) {
    vowels.forEach(vowel => {
      if (letterFrequency[vowel] && letterFrequency[vowel].length >= 2 && selected.length < count) {
        const alreadySelected = selected.some(s => 
          s.wordIndex === letterFrequency[vowel][0].wordIndex && 
          s.letterIndex === letterFrequency[vowel][0].letterIndex
        );
        if (!alreadySelected) {
          selected.push(letterFrequency[vowel][0]);
        }
      }
    });
  }
  
  return fillRemaining(positions, selected, count);
}

function selectStrategicLetters(
  positions: { wordIndex: number; letterIndex: number; char: string }[],
  words: string[],
  count: number,
  quality: number
): { wordIndex: number; letterIndex: number }[] {
  const selected: { wordIndex: number; letterIndex: number }[] = [];
  const rareLetters = ['Q', 'X', 'Z', 'J', 'K'];
  const vowels = ['A', 'E', 'I', 'O', 'U'];
  
  const letterFrequency: { [key: string]: { wordIndex: number; letterIndex: number }[] } = {};
  positions.forEach(pos => {
    if (!letterFrequency[pos.char]) {
      letterFrequency[pos.char] = [];
    }
    letterFrequency[pos.char].push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  });
  
  rareLetters.forEach(rare => {
    if (letterFrequency[rare] && selected.length < count) {
      selected.push(letterFrequency[rare][0]);
    }
  });
  
  const vowelsToFill = Math.floor(count * (quality / 200));
  vowels.forEach(vowel => {
    if (letterFrequency[vowel] && selected.length < vowelsToFill) {
      const alreadySelected = selected.some(s => 
        s.wordIndex === letterFrequency[vowel][0].wordIndex && 
        s.letterIndex === letterFrequency[vowel][0].letterIndex
      );
      if (!alreadySelected) {
        selected.push(letterFrequency[vowel][0]);
      }
    }
  });
  
  return fillRemaining(positions, selected, count);
}

function selectMinimalLetters(
  positions: { wordIndex: number; letterIndex: number; char: string }[],
  words: string[],
  count: number,
  quality: number
): { wordIndex: number; letterIndex: number }[] {
  const selected: { wordIndex: number; letterIndex: number }[] = [];
  const difficultLetters = ['Q', 'X', 'Z', 'J', 'K', 'V'];
  
  const letterFrequency: { [key: string]: { wordIndex: number; letterIndex: number }[] } = {};
  positions.forEach(pos => {
    if (!letterFrequency[pos.char]) {
      letterFrequency[pos.char] = [];
    }
    letterFrequency[pos.char].push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
  });
  
  difficultLetters.forEach(letter => {
    if (letterFrequency[letter] && selected.length < count) {
      selected.push(letterFrequency[letter][0]);
    }
  });
  
  if (selected.length < count && quality > 20) {
    const longWordLetters = positions.filter(pos => {
      const word = words[pos.wordIndex];
      return word.length >= 8;
    });
    
    // Fisher-Yates shuffle for long word letters
    for (let i = longWordLetters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [longWordLetters[i], longWordLetters[j]] = [longWordLetters[j], longWordLetters[i]];
    }
    
    const maxFromLongWords = Math.min(count - selected.length, Math.ceil((quality / 100) * 3));
    for (let i = 0; i < longWordLetters.length && selected.length < count && i < maxFromLongWords; i++) {
      const pos = longWordLetters[i];
      const alreadySelected = selected.some(s => s.wordIndex === pos.wordIndex && s.letterIndex === pos.letterIndex);
      if (!alreadySelected) {
        selected.push({ wordIndex: pos.wordIndex, letterIndex: pos.letterIndex });
      }
    }
  }
  
  return selected.slice(0, count);
}

// Debug function to verify cipher uniqueness
function verifyCipherUniqueness(puzzle: SimplePuzzle): boolean {
  const letterToCipher: { [key: string]: number } = {};
  const cipherToLetter: { [key: number]: string[] } = {};
  
  puzzle.words.forEach(word => {
    word.letters.forEach(letter => {
      const { original, cipherNumber } = letter;
      
      // Track letter to cipher mapping
      if (letterToCipher[original] && letterToCipher[original] !== cipherNumber) {
        console.error(`❌ Letter "${original}" has multiple cipher numbers: ${letterToCipher[original]} and ${cipherNumber}`);
        return false;
      }
      letterToCipher[original] = cipherNumber;
      
      // Track cipher to letter mapping
      if (!cipherToLetter[cipherNumber]) {
        cipherToLetter[cipherNumber] = [];
      }
      if (!cipherToLetter[cipherNumber].includes(original)) {
        cipherToLetter[cipherNumber].push(original);
      }
    });
  });
  
  // Check for duplicate cipher numbers
  let hasError = false;
  Object.entries(cipherToLetter).forEach(([cipher, letters]) => {
    if (letters.length > 1) {
      console.error(`❌ Cipher number ${cipher} is assigned to multiple letters: ${letters.join(', ')}`);
      hasError = true;
    }
  });
  
  if (!hasError) {
    console.log('✅ Cipher mapping is correct - each letter has a unique number');
  }
  
  return !hasError;
}

const generatePuzzleForLevel = (level: number): SimplePuzzle => {
  const difficulty = getDifficultySettings(level);
  let text = getPuzzleText(level);
  
  // CRITICAL FIX: Ensure all text is uppercase
  text = text.toUpperCase();
  
  const cipher = createRandomCipher();
  const cipherNumbers = createRandomCipherNumbers();
  
  // DEBUG: Log the cipher to verify it's correct
  console.log('🔐 Generated cipher numbers:', Object.keys(cipherNumbers).length, 'letters');
  
  const words = text.split(' ');
  
  const allPositions: { wordIndex: number; letterIndex: number; char: string }[] = [];
  words.forEach((word, wordIndex) => {
    word.split('').forEach((char, letterIndex) => {
      allPositions.push({ wordIndex, letterIndex, char });
    });
  });
  
  const totalLetters = allPositions.length;
  const lettersToFill = Math.floor(totalLetters * (difficulty.preFilledPercentage / 100));
  
  let preFilledPositions: { wordIndex: number; letterIndex: number }[] = [];
  
  switch (difficulty.fillStrategy) {
    case 'all_unique':
      preFilledPositions = selectAllUniqueLetters(allPositions, words, lettersToFill, difficulty.fillQuality);
      break;
    case 'most_unique':
      preFilledPositions = selectMostUniqueLetters(allPositions, words, lettersToFill, difficulty.fillQuality);
      break;
    case 'repeated_only':
      preFilledPositions = selectRepeatedLetters(allPositions, words, lettersToFill, difficulty.fillQuality);
      break;
    case 'strategic':
      preFilledPositions = selectStrategicLetters(allPositions, words, lettersToFill, difficulty.fillQuality);
      break;
    case 'minimal':
      preFilledPositions = selectMinimalLetters(allPositions, words, lettersToFill, difficulty.fillQuality);
      break;
    default:
      preFilledPositions = selectAllUniqueLetters(allPositions, words, lettersToFill, 100);
  }
  
  const puzzleWords: Word[] = words.map((word, wordIndex) => ({
    letters: word.split('').map((char, letterIndex) => {
      const encrypted = cipher[char] || char;
      const isPreFilled = preFilledPositions.some(
        pos => pos.wordIndex === wordIndex && pos.letterIndex === letterIndex
      );
      
      // Get cipher number - char is already uppercase from text.toUpperCase()
      const cipherNum = cipherNumbers[char];
      if (cipherNum === undefined || cipherNum === 0) {
        console.warn(`⚠️ No cipher number found for "${char}"`);
      }
      
      return {
        original: char,
        encrypted: encrypted,
        cipherNumber: cipherNum || 0,
        isPreFilled: isPreFilled,
      };
    }),
  }));

  const puzzle: SimplePuzzle = {
    id: `level_${level}`,
    level,
    words: puzzleWords,
    difficulty,
    originalText: text,
  };

  // Debug: Verify cipher uniqueness (only in development)
  if (__DEV__) {
    verifyCipherUniqueness(puzzle);
  }

  return puzzle;
};

export function GameProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [hearts, setHearts] = useState(5);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentPuzzle, setCurrentPuzzle] = useState<SimplePuzzle | null>(null);
  const [hintsRemaining, setHintsRemaining] = useState(5);
  const [mistakes, setMistakes] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [stars, setStarsState] = useState(0);
  const [totalStars, setTotalStars] = useState(0);
  const [hasSeenTutorial, setHasSeenTutorial] = useState(false);

  useEffect(() => {
    loadSavedProgress();
     
  }, []);

  const loadSavedProgress = async () => {
    setIsLoading(true);
    const progress = await gameStorage.loadProgress();
    
    setCurrentLevel(progress.currentLevel);
    setHearts(progress.hearts);
    setScore(progress.score);
    setTotalStars(progress.totalStars);
    setHasSeenTutorial(progress.hasSeenTutorial);
    
    setIsLoading(false);
  };

  const saveProgress = async () => {
    const progress: GameProgress = {
      currentLevel,
      hearts,
      score,
      completedLevels: [],
      bestTimes: {},
      totalStars,
      levelStars: {},
      hasSeenTutorial,
    };
    await gameStorage.saveProgress(progress);
  };

  useEffect(() => {
    if (!isLoading) {
      saveProgress();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLevel, hearts, score, totalStars]);

  const generatePuzzle = (level: number) => {
    const puzzle = generatePuzzleForLevel(level);
    setCurrentPuzzle(puzzle);
    setHintsRemaining(puzzle.difficulty.hintsAvailable);
    setMistakes(0);
    setTimeRemaining(puzzle.difficulty.timeLimitSeconds);
    setStarsState(0);
  };

  const loseHeart = () => {
    if (hearts > 0) {
      setHearts(hearts - 1);
    }
  };

  const resetHearts = () => {
    setHearts(5);
  };

  const nextLevel = async () => {
    const newLevel = Math.min(currentLevel + 1, 100);
    setCurrentLevel(newLevel);
    generatePuzzle(newLevel);
    await gameStorage.updateLevel(newLevel);
  };

  const useHint = () => {
    if (hintsRemaining > 0) {
      setHintsRemaining(hintsRemaining - 1);
    }
  };

  const addMistake = () => {
    setMistakes(mistakes + 1);
    
    if (currentPuzzle) {
      const allowedMistakes = currentPuzzle.difficulty.mistakesAllowed;
      if (mistakes + 1 >= allowedMistakes && allowedMistakes !== Infinity) {
        loseHeart();
        setMistakes(0);
      }
    }
  };

  const resetMistakes = () => {
    setMistakes(0);
  };

  const updateTimeRemaining = (time: number) => {
    setTimeRemaining(time);
  };

  const addScore = async (points: number) => {
    const newScore = score + points;
    setScore(newScore);
    await gameStorage.updateScore(newScore);
  };

  const setStars = async (newStars: number) => {
    setStarsState(newStars);
    const newTotal = totalStars + newStars;
    setTotalStars(newTotal);
  };

  const resetGame = async () => {
    setCurrentLevel(1);
    setHearts(5);
    setScore(0);
    setMistakes(0);
    setTotalStars(0);
    generatePuzzle(1);
    await gameStorage.resetProgress();
  };

  const completeTutorial = async () => {
    setHasSeenTutorial(true);
    await gameStorage.markTutorialComplete();
  };

  return (
    <GameContext.Provider
      value={{
        hearts,
        currentLevel,
        currentPuzzle,
        hintsRemaining,
        mistakes,
        timeRemaining,
        score,
        stars,
        totalStars,
        hasSeenTutorial,
        isLoading,
        setCurrentPuzzle,
        loseHeart,
        resetHearts,
        nextLevel,
        generatePuzzle,
        useHint,
        addMistake,
        resetMistakes,
        updateTimeRemaining,
        addScore,
        setStars,
        resetGame,
        completeTutorial,
        saveProgress,
        setHintsRemaining,
        setMistakes,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}