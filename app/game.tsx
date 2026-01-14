import { useRouter } from 'expo-router';
import { ArrowLeft, Frown, Lightbulb, Play, RotateCcw, Trophy, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, AppStateStatus, InteractionManager, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardInput } from '../components/game/KeyboardInput';
import { calculateScore, getStars } from '../constants/DifficultyConfig';
// add this
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameState, gameStorage } from '../services/gameStorage';
import { useGame } from '../store/gameContext';



export default function GameScreen() {
  const router = useRouter();
  const { 
    currentPuzzle, 
    nextLevel, 
    currentLevel, 
    hintsRemaining,
    timeRemaining,
    useHint: consumeHint,
    addMistake,
    updateTimeRemaining,
    addScore,
    setStars,
    generatePuzzle,
    setCurrentPuzzle,
  } = useGame();
  
  const [selectedCell, setSelectedCell] = useState<{ wordIndex: number; letterIndex: number } | null>(null);
  const [userInputs, setUserInputs] = useState<{ [key: string]: string }>({});
  const [revealedHints, setRevealedHints] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [timerInterval, setTimerInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showShake, setShowShake] = useState(false);
  const [showFlash, setShowFlash] = useState(false);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const [localMistakes, setLocalMistakes] = useState(0);
  const [hintMode, setHintMode] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const appState = useRef(AppState.currentState);
  // inside GameScreen()
  const insets = useSafeAreaInsets();


  useEffect(() => {
    if (!currentPuzzle && !isExiting) {
      console.log('No puzzle found, generating for level:', currentLevel);
      generatePuzzle(currentLevel);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPuzzle, currentLevel]);

  useEffect(() => {
    const loadSavedState = async () => {
      const savedState = await gameStorage.loadGameState();
      
      if (savedState && savedState.level === currentLevel && savedState.puzzleData) {
        console.log('📥 Restoring saved game state WITH PUZZLE...');
        
        setCurrentPuzzle(savedState.puzzleData);
        setUserInputs(savedState.userInputs);
        setRevealedHints(new Set(savedState.revealedHints));
        setSelectedCell(savedState.selectedCell);
        setStartTime(savedState.startTime);
        setLocalMistakes(savedState.mistakes || 0);
        
        if (savedState.timeRemaining !== null) {
          updateTimeRemaining(savedState.timeRemaining);
        }
        
        console.log('✅ Game state restored successfully!');
      } else {
        console.log('🆕 Starting fresh game state');
        setLocalMistakes(0);
        if (!isExiting) {                // ⬅️ guard while exiting
    if (!currentPuzzle) {       generatePuzzle(currentLevel);
    } else {
      initializeFreshState();
    }
  }
      }
      
      
    };

    loadSavedState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLevel, isExiting]);

  useEffect(() => {
    if (!currentPuzzle || isCompleting) return;

    // Count non-prefilled user inputs
    const userFilledCount = Object.entries(userInputs).filter(([key, value]) => {
      const [wordIndex, letterIndex] = key.split('-').map(Number);
      const letter = currentPuzzle.words[wordIndex]?.letters[letterIndex];
      return letter && !(letter as any).isPreFilled && value;
    }).length;

    // Only save if user has filled at least one letter
    if (userFilledCount === 0) return;

    const saveState = async () => {
      const state: GameState = {
        userInputs,
        mistakes: localMistakes,
        hintsRemaining,
        revealedHints: Array.from(revealedHints),
        timeRemaining,
        startTime,
        level: currentLevel,
        timestamp: Date.now(),
        selectedCell,
        puzzleData: currentPuzzle,
      };
      
      await gameStorage.saveGameState(state);
    };

    const timeoutId = setTimeout(saveState, 500);
    return () => clearTimeout(timeoutId);
  }, [userInputs, localMistakes, hintsRemaining, revealedHints, timeRemaining, selectedCell, currentLevel, currentPuzzle, isCompleting, startTime]);

  const handleAppStateChange = useCallback(async (nextAppState: AppStateStatus) => {
    if (appState.current.match(/active/) && nextAppState.match(/inactive|background/)) {
      console.log('📱 App going to background, saving state...');
      
      if (currentPuzzle && !isCompleting) {
        // Count non-prefilled user inputs
        const userFilledCount = Object.entries(userInputs).filter(([key, value]) => {
          const [wordIndex, letterIndex] = key.split('-').map(Number);
          const letter = currentPuzzle.words[wordIndex]?.letters[letterIndex];
          return letter && !(letter as any).isPreFilled && value;
        }).length;

        // Only save if user has filled at least one letter
        if (userFilledCount === 0) return;

        const state: GameState = {
          userInputs,
          mistakes: localMistakes,
          hintsRemaining,
          revealedHints: Array.from(revealedHints),
          timeRemaining,
          startTime,
          level: currentLevel,
          timestamp: Date.now(),
          selectedCell,
          puzzleData: currentPuzzle,
        };
        
        await gameStorage.saveGameState(state);
      }
    }
    
    appState.current = nextAppState;
  }, [currentPuzzle, isCompleting, userInputs, localMistakes, hintsRemaining, revealedHints, timeRemaining, startTime, currentLevel, selectedCell]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  const initializeFreshState = () => {
    if (!currentPuzzle) return;

    const preFilledInputs: { [key: string]: string } = {};
    currentPuzzle.words.forEach((word: any, wordIndex: number) => {
      word.letters.forEach((letter: any, letterIndex: number) => {
        if (letter.isPreFilled) {
          const key = `${wordIndex}-${letterIndex}`;
          preFilledInputs[key] = letter.original;
        }
      });
    });
    
    setUserInputs(preFilledInputs);
    setRevealedHints(new Set());
    setSelectedCell(null);
    setStartTime(Date.now());
    setLocalMistakes(0);
  };

  // Exit to Home from success state without flashing next level
const exitAfterWin = async () => {
  setIsExiting(true);          // hide all UI
  setShowSuccessModal(false);  // close modal first

  await gameStorage.clearGameState();
  await gameStorage.setPendingAdvanceNextLevel(true); // ⬅️ tell Home to advance

  // Double RAF avoids intermediate frame / white flash with modals
  requestAnimationFrame(() => {
   requestAnimationFrame(() => {
     InteractionManager.runAfterInteractions(() => {
       router.replace('/');
    });
  });
 });
};



  const getResponsiveSizes = () => {
    if (!currentPuzzle) return { boxWidth: 24, boxHeight: 32, fontSize: 16, cipherSize: 6, gap: 8 };
    
    const totalLetters = currentPuzzle.originalText.replace(/ /g, '').length;
    
    if (totalLetters < 25) {
      return { boxWidth: 34, boxHeight: 42, fontSize: 21, cipherSize: 8, gap: 12 };
    } else if (totalLetters < 40) {
      return { boxWidth: 30, boxHeight: 38, fontSize: 19, cipherSize: 7, gap: 10 };
    } else if (totalLetters < 60) {
      return { boxWidth: 26, boxHeight: 34, fontSize: 17, cipherSize: 6, gap: 8 };
    } else if (totalLetters < 90) {
      return { boxWidth: 22, boxHeight: 30, fontSize: 15, cipherSize: 5, gap: 6 };
    } else if (totalLetters < 120) {
      return { boxWidth: 19, boxHeight: 27, fontSize: 13, cipherSize: 5, gap: 5 };
    } else {
      return { boxWidth: 17, boxHeight: 25, fontSize: 12, cipherSize: 4, gap: 4 };
    }
  };

  const responsiveSizes = getResponsiveSizes();

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim, floatAnim]);

  useEffect(() => {
    if (currentPuzzle?.difficulty.timeLimitSeconds && timeRemaining !== null && timeRemaining > 0) {
      const interval = setInterval(() => {
        updateTimeRemaining((timeRemaining ?? 0) - 1);
      }, 1000);
      setTimerInterval(interval);
      return () => clearInterval(interval);
} else if (timeRemaining === 0) {
  setIsExiting(true);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      InteractionManager.runAfterInteractions(() => {
        router.replace('/');
      });
    });
  });
}

  }, [timeRemaining, currentPuzzle, router, updateTimeRemaining]);

  const triggerWrongAnswerFeedback = () => {
    setShowShake(true);
    setShowFlash(true);
    
    setTimeout(() => {
      setShowShake(false);
      setShowFlash(false);
    }, 300);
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
      setIsCompleting(true);
      
      if (timerInterval) clearInterval(timerInterval);
      
      const timeUsed = Math.floor((Date.now() - startTime) / 1000);
      const timeLeft = timeRemaining || 0;
      const puzzleScore = calculateScore(
        currentPuzzle?.originalText.length || 0,
        currentPuzzle?.difficulty.tier || 1,
        timeLeft,
        localMistakes
      );
      const earnedStars = getStars(
        localMistakes,
        currentPuzzle?.difficulty.timeLimitSeconds || null,
        timeUsed
      );
      
      addScore(puzzleScore);
      setStars(earnedStars);
      
      gameStorage.clearGameState();
      
      
      setShowSuccessModal(true);
    }
  }, [
    userInputs,
    checkCompletion,
    isCompleting,
    timerInterval,
    startTime,
    timeRemaining,
    currentPuzzle?.originalText.length,
    currentPuzzle?.difficulty.tier,
    currentPuzzle?.difficulty.timeLimitSeconds,
    localMistakes,
    addScore,
    setStars,
  ]);

  const handleCellPress = (wordIndex: number, letterIndex: number) => {
    const letter = currentPuzzle?.words[wordIndex]?.letters[letterIndex];
    if (!letter || (letter as any)?.isPreFilled) return;
    
    const key = `${wordIndex}-${letterIndex}`;
    
    // If hint mode is active, reveal this specific cell
    if (hintMode) {
      if (!userInputs[key]) {
        const correctLetter = letter.original;
        
        setUserInputs(prev => ({
          ...prev,
          [key]: correctLetter || '',
        }));
        
        setRevealedHints(prev => new Set([...prev, key]));
        consumeHint();
      }
      setHintMode(false); // Exit hint mode after clicking any cell
      return;
    }
    
    // Normal selection mode
    setSelectedCell({ wordIndex, letterIndex });
  };

  // === Navigation helpers ===
const isBlocked = (w: number, l: number) => {
  const letter = currentPuzzle?.words[w]?.letters[l];
  if (!letter) return true;
  const key = `${w}-${l}`;
  // skip if it's pre-filled OR already has user input
  return (letter as any).isPreFilled || !!userInputs[key];
};

  const handleKeyPress = (letter: string) => {
    if (selectedCell) {
      const currentLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex];
      if ((currentLetter as any)?.isPreFilled) return;
      
      const key = `${selectedCell.wordIndex}-${selectedCell.letterIndex}`;
      const correctLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex].original;
      
      if (letter.toUpperCase() !== correctLetter) {
        const newMistakes = localMistakes + 1;
        setLocalMistakes(newMistakes);
        addMistake();
        triggerWrongAnswerFeedback();
        
        if (newMistakes >= 3) {
          setTimeout(() => {
            setShowGameOverModal(true);
          }, 500);
        }
        
        return;
      }
      
      setUserInputs(prev => ({
        ...prev,
        [key]: letter.toUpperCase(),
      }));
      
      let nextWordIndex = selectedCell.wordIndex;
let nextLetterIndex = selectedCell.letterIndex + 1;

while (nextWordIndex < (currentPuzzle?.words.length || 0)) {
  const word = currentPuzzle?.words[nextWordIndex];
  if (!word) break;

  while (nextLetterIndex < word.letters.length) {
    if (!isBlocked(nextWordIndex, nextLetterIndex)) {
      setSelectedCell({ wordIndex: nextWordIndex, letterIndex: nextLetterIndex });
      return;
    }
    nextLetterIndex++;
  }
  nextWordIndex++;
  nextLetterIndex = 0;
}
// (no empty cells ahead — leave selection as-is)

    }
  };

  const handleBackspace = () => {
  if (selectedCell) {
    const key = `${selectedCell.wordIndex}-${selectedCell.letterIndex}`;
    const curLetter = currentPuzzle?.words[selectedCell.wordIndex]?.letters[selectedCell.letterIndex];

    if ((curLetter as any)?.isPreFilled) return;

    if (userInputs[key]) {
      setUserInputs(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }

    // move left to the nearest cell the user actually filled (and is not prefilled)
    let w = selectedCell.wordIndex;
    let l = selectedCell.letterIndex - 1;

    while (w >= 0) {
      const word = currentPuzzle?.words[w];
      if (!word) break;

      while (l >= 0) {
        const prevKey = `${w}-${l}`;
        const letter = word.letters[l];
        if (!(letter as any).isPreFilled && !!userInputs[prevKey]) {
          setSelectedCell({ wordIndex: w, letterIndex: l });
          return;
        }
        l--;
      }
      w--;
      if (w >= 0) l = (currentPuzzle?.words[w]?.letters.length || 0) - 1;
    }
  }
};


  const handleUseHint = () => {
    if (hintsRemaining <= 0) {
      return;
    }
    
    // Toggle hint mode - user will select which cell to reveal
    setHintMode(!hintMode);
  };

  // Calculate completed and partially filled letters
  // Calculate completed and partially filled letters (prefilled counts too)
const { completedLetters, partiallyFilledLetters } = React.useMemo(() => {
  if (!currentPuzzle || isCompleting) {
    return { completedLetters: new Set<string>(), partiallyFilledLetters: new Set<string>() };
  }

  // Tally per original letter across the whole puzzle
  const letterCounts: { [ch: string]: { total: number; filled: number; userFilled: number } } = {};

  currentPuzzle.words.forEach((word: any, wordIndex: number) => {
    word.letters.forEach((letter: any, letterIndex: number) => {
      const originalLetter: string = letter.original;
      const key = `${wordIndex}-${letterIndex}`;

      if (!letterCounts[originalLetter]) {
        letterCounts[originalLetter] = { total: 0, filled: 0, userFilled: 0 };
      }

      letterCounts[originalLetter].total++;

      // Count all filled (pre-filled OR user input)
      if (letter.isPreFilled || userInputs[key]) {
        letterCounts[originalLetter].filled++;
      }

      // Count only user-filled (not pre-filled)
      if (!letter.isPreFilled && userInputs[key]) {
        letterCounts[originalLetter].userFilled++;
      }
    });
  });

  const completed = new Set<string>();
  const partial = new Set<string>();

  Object.entries(letterCounts).forEach(([ch, counts]) => {
    // Completed when every occurrence (including prefilled) is filled
    if (counts.filled === counts.total) {
      completed.add(ch);
      return;
    }

    // Highlight if ANY instance is filled (even prefilled),
    // and there are still remaining unfilled occurrences.
    if (counts.filled > 0 && counts.filled < counts.total) {
      partial.add(ch);
    }
  });

  return { completedLetters: completed, partiallyFilledLetters: partial };
}, [currentPuzzle, userInputs, isCompleting]);


  // ✅ FIXED: Reset the puzzle without regenerating it to keep prefilled letters in same positions
  const handlePlayAgain = () => {
    setShowGameOverModal(false);
    
    // Clear game state
    gameStorage.clearGameState();
    
    // Reset all game states
    setLocalMistakes(0);
    setRevealedHints(new Set());
    setSelectedCell(null);
    setStartTime(Date.now());
    setHintMode(false);
    
    // Reinitialize the same puzzle with only prefilled letters
    // This keeps the same cipher and prefilled positions
    if (currentPuzzle) {
      initializeFreshState();
    }
  };

  const handleResume = () => {
    setShowGameOverModal(false);
  };

  
  const handleClose = () => {
  setIsExiting(true);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      // ⬇️ send skipSplash=1 so Home doesn't show LoadingScreen
      router.replace({ pathname: '/', params: { skipSplash: '1' } });
    });
  });
};


  const handleNextLevel = () => {
    setShowSuccessModal(false);
    setIsCompleting(false);
    setLocalMistakes(0);
    gameStorage.clearGameState(); // Clear when moving to next level
    nextLevel();
  };

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15],
  });

  if (!currentPuzzle) {
  return (
    <View style={styles.container}>
      <Text style={styles.loadingText}>Loading puzzle...</Text>
    </View>
  );
}
  if (isExiting) {
  // keep a solid dark screen mounted so no white flash can show
  return <View style={{ flex: 1, backgroundColor: '#121212' }} />;
}



  return (
  <SafeAreaView style={styles.container} edges={['top']}>


      {showFlash && <View style={styles.flashOverlay} />}
      
      <Animated.View style={[styles.bgLetter1, { transform: [{ translateY }] }]}>
        <Text style={styles.bgLetterText}>Q</Text>
      </Animated.View>
      <Animated.View style={[styles.bgLetter2, { transform: [{ translateY: Animated.multiply(translateY, -1) }] }]}>
        <Text style={styles.bgLetterText}>K</Text>
      </Animated.View>

      

      {/* Hide game area during exit or when a modal is visible */}
{!(isExiting || showSuccessModal || showGameOverModal) && (
  <>
    <View style={styles.header}>
      <TouchableOpacity onPress={handleClose} style={styles.iconButton}>
        <ArrowLeft size={20} color="#FBBF24" />
      </TouchableOpacity>

      <View style={styles.mistakesWrapper}>
        <View style={styles.livesBadge}>
          <Text style={styles.livesLabel}>LIVES</Text>
          <View style={styles.mistakesContainer}>
            {[0, 1, 2].map((index) => (
              <View
                key={index}
                style={[
                  styles.mistakeCircle,
                  localMistakes > index && styles.mistakeCircleLost,
                ]}
              />
            ))}
          </View>
        </View>
      </View>

      <View style={[styles.levelBadge, { borderColor: '#FBBF24' + '50' }]}>
        <Trophy size={14} color="#FBBF24" />
        <Text style={[styles.levelText, { color: '#FBBF24' }]}>Lv {currentLevel}</Text>
      </View>
    </View>

    <Animated.View
      style={[
        styles.puzzleContainer,
        showShake && {
          transform: [{
            translateX: new Animated.Value(0).interpolate({
              inputRange: [0, 1],
              outputRange: [0, 10],
            })
          }]
        }
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.wordsWrapper, { gap: responsiveSizes.gap }]}>
          {currentPuzzle.words.map((word: any, wordIndex: number) => (
            <View key={wordIndex} style={styles.wordContainer}>
              {word.letters.map((letter: any, letterIndex: number) => {
                const isSelected =
                  selectedCell?.wordIndex === wordIndex &&
                  selectedCell?.letterIndex === letterIndex;
                const key = `${wordIndex}-${letterIndex}`;
                const userInput = userInputs[key];
                const isCorrect = userInput === letter.original;
                const isHintRevealed = revealedHints.has(key);
                const isLetterCompleted = completedLetters.has(letter.original);
                const canReceiveHint = hintMode && !letter.isPreFilled && !userInput;

                return (
                  <TouchableOpacity
                    key={letterIndex}
                    style={styles.letterContainer}
                    onPress={() => handleCellPress(wordIndex, letterIndex)}
                    activeOpacity={0.7}
                  >
                    <Animated.View style={[
                      styles.letterBox,
                      {
                        width: responsiveSizes.boxWidth,
                        height: responsiveSizes.boxHeight
                      },
                      // Hint mode highlighting
                      canReceiveHint && styles.hintModeBox,
                      // Completed letters (all instances filled) - HIGHEST PRIORITY
                      isLetterCompleted && styles.completedBox,
                      // Pre-filled letters (only if not completed)
                      !isLetterCompleted && letter.isPreFilled && styles.preFilledBox,
                      // Hint revealed (only if not completed or pre-filled)
                      !isLetterCompleted && !letter.isPreFilled && isHintRevealed && styles.hintBox,
                      // Correct but not complete (only if not any of above)
                      !isLetterCompleted && !letter.isPreFilled && !isHintRevealed && isCorrect && styles.correctBox,
                      // Selected state - ALWAYS ON TOP
                      isSelected && styles.selectedBox,
                      isSelected && { transform: [{ scale: pulseAnim }] }
                    ]}>
                      <Text style={[
                        styles.userLetter,
                        { fontSize: responsiveSizes.fontSize },
                        // Text colors with same priority
                        isLetterCompleted && styles.completedText,
                        !isLetterCompleted && letter.isPreFilled && styles.preFilledText,
                        !isLetterCompleted && !letter.isPreFilled && isHintRevealed && styles.hintText,
                        !isLetterCompleted && !letter.isPreFilled && !isHintRevealed && isSelected && styles.selectedText,
                      ]}>
                        {userInput || ' '}
                      </Text>
                    </Animated.View>
                    <View style={styles.cipherContainer}>
                      <Text style={[styles.cipherNumber, { fontSize: responsiveSizes.cipherSize }]}>
                        {letter.cipherNumber}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </Animated.View>

    <View style={styles.hintSection}>
      <TouchableOpacity
        style={[
          styles.hintButton,
          hintsRemaining === 0 && styles.hintButtonDisabled,
          hintMode && styles.hintButtonActive
        ]}
        activeOpacity={0.8}
        onPress={handleUseHint}
        disabled={hintsRemaining === 0}
      >
        <Lightbulb size={18} color={hintsRemaining === 0 ? '#9CA3AF' : hintMode ? '#1E1E1E' : '#FBBF24'} />
        <Text style={[
          styles.hintLabelText,
          hintsRemaining === 0 && styles.hintTextDisabled,
          hintMode && styles.hintTextActive
        ]}>
          {hintMode ? 'Select a letter' : 'Hint'}
        </Text>
        <View style={[
          styles.hintBadge,
          hintsRemaining === 0 && styles.hintBadgeDisabled,
          hintMode && styles.hintBadgeActive
        ]}>
          <Text style={[styles.hintCount, hintMode && styles.hintCountActive]}>{hintsRemaining}</Text>
        </View>
      </TouchableOpacity>
    </View>

    <KeyboardInput
      onLetterPress={handleKeyPress}
      onBackspace={handleBackspace}
      selectedLetter={null}
      completedLetters={completedLetters}
      partiallyFilledLetters={partiallyFilledLetters}
    />
  </>
)}


      {/* Game Over Modal */}
      <Modal visible={showGameOverModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalIconContainer}>
              <Frown size={48} color="#FBBF24" strokeWidth={2} />
            </View>

            <Text style={styles.modalTitle}>Out of Lives!</Text>

            <Text style={styles.modalMessage}>
              You have made 3 mistakes. Do not worry, you can resume or start fresh!
            </Text>

            <View style={styles.modalMistakesContainer}>
              {[0, 1, 2].map((index) => (
                <View
                  key={index}
                  style={[styles.modalMistakeCircle, styles.modalMistakeCircleLost]}
                />
              ))}
            </View>

            <TouchableOpacity
              style={styles.modalPrimaryButton}
              onPress={handleResume}
              activeOpacity={0.8}
            >
              <Play size={20} color="#1E1E1E" fill="#1E1E1E" />
              <Text style={styles.modalPrimaryButtonText}>Resume</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalSecondaryButton}
              onPress={handlePlayAgain}
              activeOpacity={0.8}
            >
              <RotateCcw size={18} color="#3FE0D0" />
              <Text style={styles.modalSecondaryButtonText}>Play Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => {
  setShowGameOverModal(false);
  gameStorage.clearGameState();
  setIsExiting(true);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      InteractionManager.runAfterInteractions(() => {
        router.replace('/');
      });
    });
  });
}}

              activeOpacity={0.8}
            >
              <X size={16} color="#6B7280" />
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, styles.successModalContainer]}>
            <View style={styles.successIconContainer}>
              <Trophy size={48} color="#3FE0D0" strokeWidth={2} />
            </View>

            <Text style={styles.modalTitle}>Level Complete!</Text>

            <Text style={styles.successMessage}>
              Great job! You cracked the code!
            </Text>

            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Mistakes</Text>
                <Text style={styles.statValue}>{localMistakes}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Level</Text>
                <Text style={styles.statValue}>{currentLevel}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.nextLevelButton}
              onPress={handleNextLevel}
              activeOpacity={0.8}
            >
              <Text style={styles.nextLevelButtonText}>Next Level</Text>
              <ArrowLeft size={20} color="#1E1E1E" style={{ transform: [{ rotate: '180deg' }] }} />
            </TouchableOpacity>

<TouchableOpacity
  style={styles.modalCloseButton}
  onPress={exitAfterWin}
  activeOpacity={0.8}
>

  <X size={16} color="#6B7280" />
  <Text style={styles.modalCloseButtonText}>Exit</Text>
</TouchableOpacity>

          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  

  flashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    zIndex: 999,
  },
  bgLetter1: {
    position: 'absolute',
    top: 80,
    right: 20,
    opacity: 0.03,
  },
  bgLetter2: {
    position: 'absolute',
    bottom: 150,
    left: 15,
    opacity: 0.03,
  },
  bgLetterText: {
    fontSize: 100,
    fontWeight: '900',
    color: '#F5F5F5',
  },
  loadingText: {
    color: '#F5F5F5',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    zIndex: 10,
    position: 'relative',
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
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    gap: 4,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mistakesWrapper: {
    position: 'absolute',
    left: '57%',
    transform: [{ translateX: -50 }],
  },
  livesBadge: {
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    gap: 6,
  },
  livesLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FBBF24',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  mistakesContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  mistakeCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FBBF24',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.5)',
  },
  mistakeCircleLost: {
    backgroundColor: '#EF4444',
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  puzzleContainer: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
  },
  wordsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: '100%',
    paddingHorizontal: 4,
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
  backgroundColor: '#1E1E1E',
  borderRadius: 7,
  justifyContent: 'center',
  alignItems: 'center',
  borderWidth: 2,
  borderColor: 'rgba(156, 163, 175, 0.2)',
  marginBottom: 2,
  overflow: 'hidden',                    // ✅ Prevents rendering artifacts
},
  selectedBox: {
    borderColor: '#3FE0D0',
    borderWidth: 3,
    backgroundColor: 'rgba(63, 224, 208, 0.1)',
    shadowColor: '#3FE0D0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  correctBox: {
    backgroundColor: 'rgba(63, 224, 208, 0.15)',
    borderColor: '#3FE0D0',
    shadowColor: '#3FE0D0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  preFilledBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    borderColor: 'rgba(251, 191, 36, 0.5)',
  },
  hintBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#EF4444',
  },
  completedBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    borderColor: 'rgba(251, 191, 36, 0.5)',
  },
  userLetter: {
  fontWeight: '700',
  color: '#F5F5F5',
  backgroundColor: 'transparent',        // ✅ Prevents black block
  includeFontPadding: false,             // ✅ Removes Android font padding
  textAlignVertical: 'center',           // ✅ Proper alignment
},
  selectedText: {
    color: '#3FE0D0',
  },
  preFilledText: {
    color: '#FBBF24',
  },
  hintText: {
    color: '#EF4444',
  },
  completedText: {
    color: '#FBBF24',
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
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    gap: 8,
  },
  hintButtonDisabled: {
    opacity: 0.5,
    borderColor: 'rgba(156, 163, 175, 0.2)',
  },
  hintButtonActive: {
    backgroundColor: '#FBBF24',
    borderColor: '#FBBF24',
  },
  hintLabelText: {
    color: '#FBBF24',
    fontSize: 14,
    fontWeight: '700',
  },
  hintTextDisabled: {
    color: '#9CA3AF',
  },
  hintTextActive: {
    color: '#1E1E1E',
  },
  hintBadge: {
    backgroundColor: '#FBBF24',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintBadgeDisabled: {
    backgroundColor: '#9CA3AF',
  },
  hintBadgeActive: {
    backgroundColor: '#1E1E1E',
  },
  hintCount: {
    color: '#1E1E1E',
    fontSize: 11,
    fontWeight: '800',
  },
  hintCountActive: {
    color: '#FBBF24',
  },
  hintModeBox: {
    borderColor: '#FBBF24',
    borderWidth: 3,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(63, 224, 208, 0.3)',
  },
  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#F5F5F5',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  modalMistakesContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  modalMistakeCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  modalMistakeCircleLost: {
    backgroundColor: '#EF4444',
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  modalPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FBBF24',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    width: '100%',
    marginBottom: 12,
    gap: 10,
  },
  modalPrimaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E1E1E',
  },
  modalSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: 'rgba(63, 224, 208, 0.3)',
    width: '100%',
    marginBottom: 12,
  },
  modalSecondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3FE0D0',
  },
  modalCloseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  modalCloseButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  successModalContainer: {
    borderColor: 'rgba(63, 224, 208, 0.3)',
  },
  successIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(63, 224, 208, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(63, 224, 208, 0.3)',
  },
  successIcon: {
    fontSize: 48,
  },
  successMessage: {
    fontSize: 16,
    color: '#3FE0D0',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    backgroundColor: 'rgba(63, 224, 208, 0.05)',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(63, 224, 208, 0.2)',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#3FE0D0',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(63, 224, 208, 0.2)',
    marginHorizontal: 16,
  },
  nextLevelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3FE0D0',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    width: '100%',
    marginBottom: 12,
    gap: 10,
  },
  nextLevelButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E1E1E',
  },
});