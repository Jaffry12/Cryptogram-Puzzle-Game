// app/dailyChallenge.tsx

import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, ArrowLeft, Award, CheckCircle, Clock, Flame, HelpCircle, Lightbulb, RefreshCw, Star, Target, Timer, Trophy, Users, X, Zap } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChallengeCompleteModal } from '../components/game/ChallengeCompleteModal';
import { ChallengeTimer } from '../components/game/ChallengeTimer';
import { KeyboardInput } from '../components/game/KeyboardInput';
import { ReverseModeUI } from '../components/game/ReverseModeUI';
import { getPuzzleForChallengeType } from '../constants/DailyChallengePuzzles';
import { calculateChallengeBonus, getDailyChallengePuzzleText, getMarathonPuzzlesForChallenge, getTodaysDailyChallenge } from '../services/dailyChallengeService';
import { dailyChallengeStorage } from '../services/dailyChallengeStorage';
import { leaderboardService } from '../services/leaderboardService';
import { useGame } from '../store/gameContext';

const { width, height } = Dimensions.get('window');

// Color palette for words
const WORD_COLORS = [
  '#3FE0D0', // Cyan
  '#FBBF24', // Yellow
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#10B981', // Green
  '#F59E0B', // Orange
  '#EC4899', // Pink
  '#06B6D4', // Teal
];

export default function DailyChallengeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setCurrentPuzzle } = useGame();
  
  // Read navigation parameters and parse challenge data
  const passedChallenge = params.challengeData ? JSON.parse(params.challengeData as string) : null;
  const dayOffset = params.dayOffset ? parseInt(params.dayOffset as string, 10) : 0;
  
  // Use passed challenge or fall back to today's challenge
  const [challenge] = useState(passedChallenge || getTodaysDailyChallenge());
  
  // Custom puzzle state (not using gameContext puzzle)
  const [currentPuzzle, setCurrentPuzzleState] = useState<any>(null);
  
  // CRITICAL FIX: Store the original puzzle and pre-filled inputs to restore on retry
  const [originalPuzzle, setOriginalPuzzle] = useState<any>(null);
  const [originalPreFilledInputs, setOriginalPreFilledInputs] = useState<{ [key: string]: string }>({});
  
  // Log which challenge is being loaded
  useEffect(() => {
    console.log('📅 Daily Challenge Screen Loaded');
    console.log('🎯 Challenge Type:', challenge.type);
    console.log('📌 Challenge Title:', challenge.title);
    console.log('🔢 Day Offset:', dayOffset);
    console.log('📦 Challenge Data:', passedChallenge ? 'Passed from navigation' : 'Generated from today');
  }, []);
  
  const [selectedCell, setSelectedCell] = useState<{ wordIndex: number; letterIndex: number } | null>(null);
  const [userInputs, setUserInputs] = useState<{ [key: string]: string }>({});
  const [mistakes, setMistakes] = useState(0);
  const [hintsRemaining, setHintsRemaining] = useState(challenge.hintsAvailable);
  const [revealedHints, setRevealedHints] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState(Date.now());
  const [timeRemaining, setTimeRemaining] = useState(challenge.timeLimit || null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completionData, setCompletionData] = useState<any>(null);
  const [showInfoModal, setShowInfoModal] = useState(true);
  
  // Marathon mode state
  const [marathonPuzzleIndex, setMarathonPuzzleIndex] = useState(0);
  const [marathonScores, setMarathonScores] = useState<number[]>([]);

  // Animation refs for modal
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shimmerAnim = useRef(new Animated.Value(-1)).current;

  // Get color for word
  const getWordColor = (wordIndex: number) => {
    return WORD_COLORS[wordIndex % WORD_COLORS.length];
  };

  useEffect(() => {
    loadChallengePuzzle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (showInfoModal) {
      // Entrance animations
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();

      // Continuous glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Icon pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Shimmer animation
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showInfoModal]);

  const loadChallengePuzzle = useCallback(() => {
    if (challenge.type === 'reverse') {
      // Reverse mode handled separately
      return;
    }
    
    // Get the correct puzzle text for this challenge
    let puzzleText: string;
    
    if (challenge.type === 'marathon') {
      const marathonPuzzles = getMarathonPuzzlesForChallenge(challenge.dayOfMonth);
      puzzleText = marathonPuzzles[marathonPuzzleIndex];
    } else {
      puzzleText = getPuzzleForChallengeType(challenge.type, challenge.dayOfMonth, challenge.theme);
    }
    
    // Generate puzzle WITH challenge-specific pre-fill percentage
    generateCustomChallengePuzzle(puzzleText);
  }, [challenge, marathonPuzzleIndex]);

  const generateCustomChallengePuzzle = useCallback((text: string) => {
    // Create cipher-based puzzle with challenge's pre-fill percentage
    const createRandomCipher = (): { [key: string]: string } => {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const shuffled = alphabet.split('').sort(() => Math.random() - 0.5).join('');
      const cipher: { [key: string]: string } = {};
      for (let i = 0; i < alphabet.length; i++) {
        cipher[alphabet[i]] = shuffled[i];
      }
      return cipher;
    };

    const createRandomCipherNumbers = (): { [key: string]: number } => {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const numbers = Array.from({ length: 26 }, (_, i) => i + 1);
      
      for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
      }
      
      const cipherNumbers: { [key: string]: number } = {};
      for (let i = 0; i < alphabet.length; i++) {
        cipherNumbers[alphabet[i]] = numbers[i];
      }
      return cipherNumbers;
    };

    text = text.toUpperCase();
    const cipher = createRandomCipher();
    const cipherNumbers = createRandomCipherNumbers();
    const words = text.split(' ');
    
    // Calculate pre-fills based on challenge percentage
    const allPositions: { wordIndex: number; letterIndex: number; char: string }[] = [];
    words.forEach((word, wordIndex) => {
      word.split('').forEach((char, letterIndex) => {
        allPositions.push({ wordIndex, letterIndex, char });
      });
    });
    
    const totalLetters = allPositions.length;
    const lettersToFill = Math.floor(totalLetters * (challenge.preFilledPercentage / 100));
    
    console.log(`📊 Pre-fill Stats: ${lettersToFill}/${totalLetters} letters (${challenge.preFilledPercentage}%)`);
    
    // Random selection of pre-fills
    const shuffledPositions = [...allPositions].sort(() => Math.random() - 0.5);
    const preFilledPositions = shuffledPositions.slice(0, lettersToFill);
    
    const puzzleWords = words.map((word, wordIndex) => ({
      letters: word.split('').map((char, letterIndex) => {
        const isPreFilled = preFilledPositions.some(
          pos => pos.wordIndex === wordIndex && pos.letterIndex === letterIndex
        );
        
        return {
          original: char,
          encrypted: cipher[char] || char,
          cipherNumber: cipherNumbers[char] || 0,
          isPreFilled: isPreFilled,
        };
      }),
    }));

    const puzzle = {
      id: `challenge_${challenge.id}`,
      level: 1,
      words: puzzleWords,
      difficulty: {} as any,
      originalText: text,
    };
    
    setCurrentPuzzleState(puzzle);
    setCurrentPuzzle(puzzle); // Also update game context for compatibility
    
    // CRITICAL FIX: Store the original puzzle for retry functionality
    setOriginalPuzzle(puzzle);
    
    // Set pre-filled inputs
    const preFilledInputs: { [key: string]: string } = {};
    puzzleWords.forEach((word: any, wordIndex: number) => {
      word.letters.forEach((letter: any, letterIndex: number) => {
        if (letter.isPreFilled) {
          const key = `${wordIndex}-${letterIndex}`;
          preFilledInputs[key] = letter.original;
        }
      });
    });
    setUserInputs(preFilledInputs);
    
    // CRITICAL FIX: Store the original pre-filled inputs for retry
    setOriginalPreFilledInputs(preFilledInputs);
    
    setHintsRemaining(challenge.hintsAvailable);
    
    console.log('✅ Custom puzzle generated successfully!');
  }, [challenge, setCurrentPuzzle]);

  // CRITICAL FIX: Add retry function that preserves pre-filled letters
  const handleRetry = useCallback(() => {
    console.log('🔄 Retrying challenge - restoring original puzzle state');
    
    // Reset to original puzzle (same cipher, same pre-fills)
    if (originalPuzzle) {
      setCurrentPuzzleState(originalPuzzle);
      setCurrentPuzzle(originalPuzzle);
    }
    
    // Reset user inputs to only the original pre-filled letters
    setUserInputs({ ...originalPreFilledInputs });
    
    // Reset game state
    setMistakes(0);
    setHintsRemaining(challenge.hintsAvailable);
    setRevealedHints(new Set());
    setStartTime(Date.now());
    setTimeRemaining(challenge.timeLimit || null);
    setSelectedCell(null);
    setIsCompleting(false);
    
    console.log('✅ Retry complete - pre-filled letters preserved!');
  }, [originalPuzzle, originalPreFilledInputs, challenge, setCurrentPuzzle]);

  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0 && !isCompleting) {
      const timer = setInterval(() => {
        setTimeRemaining(function (prev: number) {
            if (prev && prev > 0) {
              return prev - 1;
            }
            return 0;
          });
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeRemaining === 0) {
      handleTimeUp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRemaining, isCompleting]);

  const handleTimeUp = () => {
    alert('Time\'s up! Challenge failed.');
    router.back();
  };

  const checkCompletion = useCallback(() => {
    if (!currentPuzzle) return false;
    
    for (let wordIndex = 0; wordIndex < currentPuzzle.words.length; wordIndex++) {
      const word = currentPuzzle.words[wordIndex];
      for (let letterIndex = 0; letterIndex < word.letters.length; letterIndex++) {
        const key = `${wordIndex}-${letterIndex}`;
        const userInput = userInputs[key];
        const correctLetter = word.letters[letterIndex].original;
        
        if (userInput !== correctLetter) {
          return false;
        }
      }
    }
    return true;
  }, [currentPuzzle, userInputs]);

  useEffect(() => {
    if (Object.keys(userInputs).length > 0 && checkCompletion() && !isCompleting) {
      handlePuzzleComplete();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInputs, checkCompletion, isCompleting]);

  const handlePuzzleComplete = async () => {
    setIsCompleting(true);
    
    const completionTime = Math.floor((Date.now() - startTime) / 1000);
    
    if (challenge.type === 'marathon' && marathonPuzzleIndex < 2) {
      const puzzleScore = 200 * (marathonPuzzleIndex + 1);
      setMarathonScores([...marathonScores, puzzleScore]);
      
      setMarathonPuzzleIndex(marathonPuzzleIndex + 1);
      setUserInputs({});
      setIsCompleting(false);
      loadChallengePuzzle();
      return;
    }
    
    const baseScore = challenge.rewards.basePoints;
    const bonus = calculateChallengeBonus(challenge, completionTime, mistakes);
    const totalScore = baseScore + bonus.bonusPoints;
    const totalStars = challenge.rewards.baseStars + bonus.bonusStars;
    
    let rank: number | undefined;
    if (challenge.leaderboardEnabled && challenge.globalPuzzleId) {
      const result = await leaderboardService.submitScore(
        challenge.globalPuzzleId,
        'user_' + Date.now(),
        'Player',
        completionTime,
        mistakes
      );
      rank = result.rank;
    }
    
    await dailyChallengeStorage.completeChallenge({
      date: challenge.date,
      challengeId: challenge.id,
      challengeType: challenge.type,
      completed: true,
      score: totalScore,
      time: completionTime,
      mistakes,
      stars: totalStars,
      rank,
      badges: bonus.earnedBadges,
    });
    
    setCompletionData({
      score: totalScore,
      stars: totalStars,
      time: completionTime,
      mistakes,
      badges: bonus.earnedBadges,
      rank,
      bonusPoints: bonus.bonusPoints,
    });
    
    setShowCompleteModal(true);
  };

  const handleCellPress = (wordIndex: number, letterIndex: number) => {
    const letter = currentPuzzle?.words[wordIndex]?.letters[letterIndex];
    if ((letter as any)?.isPreFilled) return;
    
    setSelectedCell({ wordIndex, letterIndex });
  };

  const handleKeyPress = (letter: string) => {
    if (selectedCell) {
      const currentLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex];
      if ((currentLetter as any)?.isPreFilled) return;
      
      const key = `${selectedCell.wordIndex}-${selectedCell.letterIndex}`;
      const correctLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex].original;
      
      if (challenge.type === 'perfect' && letter.toUpperCase() !== correctLetter) {
        alert('Wrong letter! Perfect Game failed.');
        router.back();
        return;
      }
      
      if (letter.toUpperCase() !== correctLetter) {
        const newMistakes = mistakes + 1;
        setMistakes(newMistakes);
        
        // CRITICAL FIX: Instead of going back, offer retry
        if (newMistakes > challenge.mistakesAllowed) {
          // Show confirmation dialog for retry
          setTimeout(() => {
            if (confirm('Too many mistakes! Would you like to try again?')) {
              handleRetry();
            } else {
              router.back();
            }
          }, 100);
        }
        return;
      }
      
      setUserInputs(prev => ({
        ...prev,
        [key]: letter.toUpperCase(),
      }));
      
      moveToNextCell();
    }
  };

  const moveToNextCell = () => {
    if (!selectedCell || !currentPuzzle) return;
    
    let nextWordIndex = selectedCell.wordIndex;
    let nextLetterIndex = selectedCell.letterIndex + 1;
    
    while (nextWordIndex < currentPuzzle.words.length) {
      const word = currentPuzzle.words[nextWordIndex];
      if (!word) break;
      
      while (nextLetterIndex < word.letters.length) {
        if (!(word.letters[nextLetterIndex] as any).isPreFilled) {
          setSelectedCell({ wordIndex: nextWordIndex, letterIndex: nextLetterIndex });
          return;
        }
        nextLetterIndex++;
      }
      nextWordIndex++;
      nextLetterIndex = 0;
    }
  };

  const handleBackspace = () => {
    if (selectedCell) {
      const key = `${selectedCell.wordIndex}-${selectedCell.letterIndex}`;
      const currentLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex];
      
      // CRITICAL FIX: Don't allow deleting pre-filled letters
      if ((currentLetter as any)?.isPreFilled) return;
      
      if (userInputs[key]) {
        setUserInputs(prev => {
          const newInputs = { ...prev };
          delete newInputs[key];
          return newInputs;
        });
      }
    }
  };

  const handleUseHint = () => {
    if (hintsRemaining <= 0 || !currentPuzzle) return;
    
    // Find all empty, non-prefilled cells
    const emptyCells: { wordIndex: number; letterIndex: number; letter: string }[] = [];
    
    currentPuzzle.words.forEach((word: any, wordIndex: number) => {
      word.letters.forEach((letter: any, letterIndex: number) => {
        const key = `${wordIndex}-${letterIndex}`;
        if (!letter.isPreFilled && !userInputs[key] && !revealedHints.has(key)) {
          emptyCells.push({ wordIndex, letterIndex, letter: letter.original });
        }
      });
    });
    
    if (emptyCells.length === 0) return;
    
    // Pick random empty cell
    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const key = `${randomCell.wordIndex}-${randomCell.letterIndex}`;
    
    // Reveal the letter
    setUserInputs(prev => ({
      ...prev,
      [key]: randomCell.letter,
    }));
    
    setRevealedHints(prev => new Set(prev).add(key));
    setHintsRemaining(hintsRemaining - 1);
  };

  const handleClose = () => {
    router.back();
  };

  const handleCompleteModalClose = () => {
    setShowCompleteModal(false);
    router.back();
  };

  const handleStartChallenge = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => setShowInfoModal(false));
  };

  const getResponsiveSizes = () => {
    if (!currentPuzzle) return { boxWidth: 24, boxHeight: 32, fontSize: 16, cipherSize: 6 };
    
    const totalLetters = currentPuzzle.originalText.replace(/ /g, '').length;
    
    if (totalLetters < 25) {
      return { boxWidth: 34, boxHeight: 42, fontSize: 21, cipherSize: 8 };
    } else if (totalLetters < 40) {
      return { boxWidth: 30, boxHeight: 38, fontSize: 19, cipherSize: 7 };
    } else if (totalLetters < 60) {
      return { boxWidth: 26, boxHeight: 34, fontSize: 17, cipherSize: 6 };
    } else {
      return { boxWidth: 22, boxHeight: 30, fontSize: 15, cipherSize: 5 };
    }
  };

  const responsiveSizes = getResponsiveSizes();

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: [-width, width],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  if (challenge.type === 'reverse') {
    return (
      <View style={styles.container}>
        <View style={styles.safeTop} />
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
            <ArrowLeft size={20} color="#FBBF24" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <RefreshCw size={20} color="#A855F7" strokeWidth={2.5} />
            <Text style={styles.headerTitle}>Reverse Mode</Text>
          </View>
          <View style={styles.iconButton} />
        </View>
        
        <ReverseModeUI
          puzzleText={getDailyChallengePuzzleText(challenge)}
          onComplete={(mapping) => {
            handlePuzzleComplete();
          }}
        />
      </View>
    );
  }

  if (!currentPuzzle) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading challenge...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.safeTop} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
          <ArrowLeft size={20} color="#FBBF24" />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          {challenge.type === 'time_attack' && <Clock size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'no_hints' && <Lightbulb size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'perfect' && <Star size={22} color="#FBBF24" strokeWidth={2.5} fill="#FBBF24" />}
          {challenge.type === 'marathon' && <Flame size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'limited' && <Target size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'themed' && <Award size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'community' && <Users size={22} color="#FBBF24" strokeWidth={2.5} />}
          {challenge.type === 'mystery' && <HelpCircle size={22} color="#FBBF24" strokeWidth={2.5} />}
          <Text style={styles.headerTitle}>{challenge.title}</Text>
        </View>
        
        <View style={styles.levelBadge}>
          <Trophy size={12} color="#FBBF24" />
        </View>
      </View>

      {/* Timer */}
      {challenge.timeLimit && timeRemaining !== null && (
        <ChallengeTimer timeRemaining={timeRemaining} />
      )}

      {/* Stats Bar with Dynamic Content Based on Challenge Type */}
      <View style={styles.statsBar}>
        {/* Mistakes Counter (for all except perfect mode) */}
        {challenge.type !== 'perfect' && challenge.type !== 'marathon' && challenge.type !== 'no_hints' && (
          <View style={styles.mistakesSection}>
            <Text style={styles.mistakesLabel}>Mistakes</Text>
            <View style={styles.mistakeCircles}>
              {Array.from({ length: challenge.mistakesAllowed === Infinity ? 5 : Math.min(challenge.mistakesAllowed, 10) }).map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.mistakeCircle,
                    index < mistakes && styles.mistakeCircleFilled
                  ]}
                />
              ))}
            </View>
          </View>
        )}

        {/* Perfect Mode - Zero Tolerance Indicator */}
        {challenge.type === 'perfect' && (
          <View style={styles.perfectSection}>
            <Star size={20} color="#22C55E" strokeWidth={2.5} fill="#22C55E" />
            <Text style={styles.perfectText}>Perfect Game Mode</Text>
            <Text style={styles.perfectSubtext}>Zero mistakes allowed</Text>
          </View>
        )}
        
        {/* Marathon Mode - Puzzle Progress */}
        {challenge.type === 'marathon' && (
          <View style={styles.marathonSection}>
            <Flame size={20} color="#EF4444" strokeWidth={2.5} />
            <Text style={styles.marathonLabel}>Puzzle Progress</Text>
            <View style={styles.marathonDots}>
              {[0, 1, 2].map((index) => (
                <View
                  key={index}
                  style={[
                    styles.marathonDot,
                    index < marathonPuzzleIndex && styles.marathonDotComplete,
                    index === marathonPuzzleIndex && styles.marathonDotActive,
                  ]}
                >
                  <Text style={[
                    styles.marathonDotText,
                    (index < marathonPuzzleIndex || index === marathonPuzzleIndex) && styles.marathonDotTextActive
                  ]}>
                    {index + 1}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
        
        {/* No Hints Mode - Indicator */}
        {challenge.type === 'no_hints' && (
          <View style={styles.noHintsSection}>
            <Lightbulb size={20} color="#8B5CF6" strokeWidth={2.5} />
            <Text style={styles.noHintsLabelBig}>No Hints Available</Text>
            <Text style={styles.noHintsSubtext}>Pure skill challenge</Text>
          </View>
        )}

        {/* Time Attack - Countdown with Icon */}
        {challenge.type === 'time_attack' && challenge.timeLimit && (
          <View style={styles.timeAttackSection}>
            <Clock size={20} color="#F59E0B" strokeWidth={2.5} />
            <Text style={styles.timeAttackLabel}>Time Challenge</Text>
            <Text style={styles.timeAttackTime}>{Math.floor(challenge.timeLimit / 60)} min limit</Text>
          </View>
        )}

        {/* Limited Mode - Pre-fill Percentage */}
        {challenge.type === 'limited' && (
          <View style={styles.limitedSection}>
            <Target size={20} color="#EC4899" strokeWidth={2.5} />
            <Text style={styles.limitedLabel}>Limited Pre-fills</Text>
            <View style={styles.limitedBar}>
              <View style={[styles.limitedBarFill, { width: `${challenge.preFilledPercentage}%` }]} />
            </View>
            <Text style={styles.limitedPercent}>{challenge.preFilledPercentage}% filled</Text>
          </View>
        )}
        
        {/* Mystery Mode - Question Marks */}
        {challenge.type === 'mystery' && (
          <View style={styles.mysterySection}>
            <HelpCircle size={20} color="#64748B" strokeWidth={2.5} />
            <Text style={styles.mysteryLabel}>Mystery Challenge</Text>
            <View style={styles.mysteryIndicators}>
              <Text style={styles.mysteryIcon}>?</Text>
              <Text style={styles.mysteryIcon}>?</Text>
              <Text style={styles.mysteryIcon}>?</Text>
            </View>
          </View>
        )}

        {/* Themed Mode - Category Badge */}
        {challenge.type === 'themed' && (
          <View style={styles.themedSection}>
            <Award size={20} color="#3B82F6" strokeWidth={2.5} />
            <Text style={styles.themedLabel}>
              {challenge.theme ? challenge.theme.charAt(0).toUpperCase() + challenge.theme.slice(1) : 'Themed'} Puzzle
            </Text>
            <Text style={styles.themedSubtext}>Special category</Text>
          </View>
        )}

        {/* Community Mode - Global Competition */}
        {challenge.type === 'community' && (
          <View style={styles.communitySection}>
            <Users size={20} color="#06B6D4" strokeWidth={2.5} />
            <Text style={styles.communityLabel}>Global Competition</Text>
            <Text style={styles.communitySubtext}>Compete worldwide</Text>
          </View>
        )}
      </View>

      {/* Puzzle Grid */}
      <ScrollView 
        style={styles.puzzleContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.wordsWrapper}>
          {currentPuzzle.words.map((word: any, wordIndex: number) => {
            const wordColor = getWordColor(wordIndex);
            
            return (
              <View key={wordIndex} style={styles.wordContainer}>
                {word.letters.map((letter: any, letterIndex: number) => {
                  const isSelected = 
                    selectedCell?.wordIndex === wordIndex && 
                    selectedCell?.letterIndex === letterIndex;
                  const key = `${wordIndex}-${letterIndex}`;
                  const userInput = userInputs[key];
                  const isHintRevealed = revealedHints.has(key);
                  
                  return (
                    <TouchableOpacity
                      key={letterIndex}
                      style={styles.letterContainer}
                      onPress={() => handleCellPress(wordIndex, letterIndex)}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.letterBox,
                        { 
                          width: responsiveSizes.boxWidth, 
                          height: responsiveSizes.boxHeight,
                          backgroundColor: isHintRevealed ? '#FBBF2420' : `${wordColor}15`,
                          borderColor: isHintRevealed ? '#FBBF24' : (letter.isPreFilled ? wordColor : `${wordColor}80`),
                          borderWidth: letter.isPreFilled ? 3 : 2,
                        },
                        isSelected && {
                          borderColor: wordColor,
                          borderWidth: 3,
                          backgroundColor: `${wordColor}20`,
                        },
                      ]}>
                        <Text style={[
                          styles.userLetter,
                          { 
                            fontSize: responsiveSizes.fontSize,
                            color: isHintRevealed ? '#FBBF24' : wordColor,
                            fontWeight: letter.isPreFilled ? '900' : '900',
                          },
                        ]}>
                          {userInput || ''}
                        </Text>
                      </View>
                      <View style={styles.cipherContainer}>
                        <Text style={[styles.cipherNumber, { fontSize: responsiveSizes.cipherSize }]}>
                          {letter.cipherNumber}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Hints Section - Only show if hints available */}
      {challenge.hintsAvailable > 0 && (
        <View style={styles.hintSection}>
          <TouchableOpacity 
            style={[
              styles.hintButton,
              hintsRemaining === 0 && styles.hintButtonDisabled
            ]} 
            activeOpacity={0.8}
            onPress={handleUseHint}
            disabled={hintsRemaining === 0}
          >
            <Lightbulb size={18} color={hintsRemaining === 0 ? '#4B5563' : '#FBBF24'} />
            <Text style={[
              styles.hintButtonText,
              hintsRemaining === 0 && styles.hintButtonTextDisabled
            ]}>
              Hint ({hintsRemaining})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Keyboard */}
      <KeyboardInput
        onLetterPress={handleKeyPress}
        onBackspace={handleBackspace}
        selectedLetter={null}
        completedLetters={new Set()}
      />

      {/* Completion Modal */}
      <ChallengeCompleteModal
        visible={showCompleteModal}
        challenge={challenge}
        completionData={completionData}
        onClose={handleCompleteModalClose}
      />


      {/* Compact Info Modal */}
      {showInfoModal && (
        <Animated.View 
          style={[
            styles.infoModalOverlay,
            { opacity: fadeAnim }
          ]}
        >
          <Animated.View 
            style={[
              styles.infoModal,
              { 
                transform: [
                  { scale: scaleAnim },
                  { translateY: slideAnim }
                ]
              }
            ]}
          >
            {/* Animated background glow */}
            <Animated.View 
              style={[
                styles.glowCircle1,
                { 
                  opacity: glowOpacity,
                  backgroundColor: challenge.color + '40'
                }
              ]} 
            />
            <Animated.View 
              style={[
                styles.glowCircle2,
                { 
                  opacity: glowOpacity,
                  backgroundColor: challenge.color + '30'
                }
              ]} 
            />

            {/* Close button */}
            <TouchableOpacity 
              style={styles.closeModalButton}
              onPress={handleClose}
            >
              <X size={20} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Challenge name badge - NO ICON */}
            <View style={[styles.todayBadge, { backgroundColor: challenge.color + '25', borderColor: challenge.color + '50' }]}>
              <Text style={[styles.todayBadgeText, { color: challenge.color }]}>
                TODAYS CHALLENGE
              </Text>
            </View>

            <Text style={styles.infoTitle}>{challenge.title}</Text>
            <Text style={styles.infoDescription}>{challenge.description}</Text>

            {/* Rules section - NO STATS CARDS */}
            <View style={styles.rulesSection}>
              <View style={styles.rulesSectionHeader}>
                <Target size={14} color="#9CA3AF" />
                <Text style={styles.rulesSectionTitle}>Challenge Rules</Text>
              </View>
              
              <View style={styles.infoRules}>
                {challenge.timeLimit && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <Timer size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      Complete within {Math.floor(challenge.timeLimit / 60)} minutes
                    </Text>
                  </View>
                )}
                {challenge.mistakesAllowed !== Infinity && challenge.type !== 'perfect' && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <AlertCircle size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      Maximum {challenge.mistakesAllowed} mistakes allowed
                    </Text>
                  </View>
                )}
                {challenge.hintsAvailable > 0 && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <Lightbulb size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      {challenge.hintsAvailable} hint{challenge.hintsAvailable > 1 ? 's' : ''} available
                    </Text>
                  </View>
                )}
                {challenge.type === 'no_hints' && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <Lightbulb size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      No hints available - pure skill challenge
                    </Text>
                  </View>
                )}
                {challenge.type === 'perfect' && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <CheckCircle size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      Perfect game required - zero mistakes
                    </Text>
                  </View>
                )}
                {challenge.type === 'marathon' && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <Flame size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      Complete 3 puzzles in a row
                    </Text>
                  </View>
                )}
                {challenge.type === 'limited' && (
                  <View style={styles.ruleItem}>
                    <View style={[styles.ruleIconContainer, { backgroundColor: challenge.color + '20' }]}>
                      <Target size={12} color={challenge.color} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.infoRule}>
                      Only {challenge.preFilledPercentage}% of letters pre-filled
                    </Text>
                  </View>
                )}
              </View>
            </View>
            
            {/* Start button */}
            <TouchableOpacity 
              style={[styles.startButton, { backgroundColor: challenge.color }]}
              onPress={handleStartChallenge}
              activeOpacity={0.9}
            >
              <Zap size={18} color="#1E1E1E" fill="#1E1E1E" />
              <Text style={styles.startButtonText}>START CHALLENGE</Text>
            </TouchableOpacity>

            {/* Hint text */}
            <Text style={styles.hintText}>Complete to earn rewards!</Text>
          </Animated.View>
        </Animated.View>
      )}
            
            
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  safeTop: {
    height: 44,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E1E1E',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FBBF24',
  },
  levelBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E1E1E',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#1E1E1E',
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  mistakesSection: {
    flex: 1,
    alignItems: 'center',
  },
  mistakesLabel: {
    fontSize: 12,
    color: '#FBBF24',
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mistakeCircles: {
    flexDirection: 'row',
    gap: 8,
  },
  mistakeCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FBBF24',
    backgroundColor: 'transparent',
  },
  mistakeCircleFilled: {
    backgroundColor: '#FBBF24',
  },
  perfectSection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  perfectText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#22C55E',
  },
  perfectSubtext: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  marathonSection: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  marathonLabel: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  marathonDots: {
    flexDirection: 'row',
    gap: 12,
  },
  marathonDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#4B5563',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  marathonDotComplete: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  marathonDotActive: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  marathonDotText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#4B5563',
  },
  marathonDotTextActive: {
    color: '#1E1E1E',
  },
  noHintsSection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  noHintsLabelBig: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  noHintsSubtext: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  timeAttackSection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  timeAttackLabel: {
    fontSize: 12,
    color: '#F59E0B',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timeAttackTime: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F59E0B',
  },
  limitedSection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  limitedLabel: {
    fontSize: 12,
    color: '#EC4899',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  limitedBar: {
    width: '80%',
    height: 8,
    backgroundColor: 'rgba(236, 72, 153, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  limitedBarFill: {
    height: '100%',
    backgroundColor: '#EC4899',
    borderRadius: 4,
  },
  limitedPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EC4899',
  },
  mysterySection: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  mysteryLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mysteryIndicators: {
    flexDirection: 'row',
    gap: 8,
  },
  mysteryIcon: {
    fontSize: 20,
    fontWeight: '900',
    color: '#64748B',
  },
  themedSection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  themedLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
  },
  themedSubtext: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  communitySection: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  communityLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#06B6D4',
  },
  communitySubtext: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  puzzleContainer: {
    flex: 1,
    paddingHorizontal: 8,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  wordsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: '100%',
    paddingHorizontal: 4,
    gap: 8,
  },
  wordContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(26, 26, 36, 0.3)',
    paddingHorizontal: 2,
    paddingVertical: 2,
    borderRadius: 5,
    marginHorizontal: 1.5,
    marginVertical: 1,
  },
  letterContainer: {
    alignItems: 'center',
    marginHorizontal: 0.5,
    marginVertical: 0.5,
  },
  letterBox: {
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 2,
  },
  userLetter: {
    fontWeight: '900',
  },
  cipherContainer: {
    backgroundColor: 'rgba(156, 163, 175, 0.1)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
  },
  cipherNumber: {
    color: '#9CA3AF',
    fontWeight: '600',
  },
  hintSection: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  hintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FBBF24',
  },
  hintButtonDisabled: {
    backgroundColor: 'rgba(75, 85, 99, 0.2)',
    borderColor: '#4B5563',
  },
  hintButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FBBF24',
  },
  hintButtonTextDisabled: {
    color: '#4B5563',
  },
  loadingText: {
    color: '#F5F5F5',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  infoModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  infoModal: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 380,
    maxHeight: height * 0.75, // ✅ Reduced from 0.85 to 0.75
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(63, 224, 208, 0.3)',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 16,
  },
  glowCircle1: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  glowCircle2: {
    position: 'absolute',
    bottom: -100,
    left: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  closeModalButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(31, 41, 55, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  todayBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    zIndex: 1,
  },
  todayBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  infoTitle: {
    fontSize: 24, // ✅ Reduced from 32
    fontWeight: '900',
    color: '#F5F5F5',
    marginBottom: 8,
    textAlign: 'center',
    zIndex: 1,
    letterSpacing: 0.5,
  },
  infoDescription: {
    fontSize: 13, // ✅ Reduced from 16
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
    zIndex: 1,
    paddingHorizontal: 8,
  },
  rulesSection: {
    width: '100%',
    marginBottom: 16,
    zIndex: 1,
  },
  rulesSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  rulesSectionTitle: {
    fontSize: 11, // ✅ Reduced from 14
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  infoRules: {
    backgroundColor: 'rgba(63, 224, 208, 0.08)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(63, 224, 208, 0.2)',
    gap: 8,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ruleIconContainer: {
    width: 22, // ✅ Reduced from 28
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -1,
  },
  infoRule: {
    flex: 1,
    fontSize: 12, // ✅ Reduced from 14
    color: '#F5F5F5',
    lineHeight: 18,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14, // ✅ Reduced from 18
    paddingHorizontal: 36,
    borderRadius: 16,
    width: '100%',
    gap: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
    position: 'relative',
    zIndex: 1,
  },
  startButtonText: {
    fontSize: 14, // ✅ Reduced from 16
    fontWeight: '900',
    color: '#1E1E1E',
    letterSpacing: 1.2,
  },
  hintText: {
    fontSize: 11, // ✅ Reduced from 13
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
    zIndex: 1,
    paddingHorizontal: 16,
  },});