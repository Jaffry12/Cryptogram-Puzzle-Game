import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { Award, Calendar, Flame, Lock, LockKeyhole, Play, RotateCcw, Target, Trophy } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Animated, Modal, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';



import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadingScreen } from '../components/game/LoadingScreen';
import { TutorialModal } from '../components/game/TutorialModal';
import { getTodaysDailyChallenge } from '../services/dailyChallengeService';
import { dailyChallengeStorage } from '../services/dailyChallengeStorage';
import { gameStorage } from '../services/gameStorage';
import { useGame } from '../store/gameContext';

export default function HomeScreen() {
  const router = useRouter();
  const { 
    currentLevel, 
    generatePuzzle, 
    hasSeenTutorial,
    completeTutorial,
    isLoading,
    nextLevel,
  } = useGame();
  
  const [showTutorial, setShowTutorial] = useState(false);
  const [showLoading, setShowLoading] = useState(true);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [savedGameData, setSavedGameData] = useState<any>(null);
  
  // Daily Challenge State
  const [todaysChallenge, setTodaysChallenge] = useState(getTodaysDailyChallenge());
  const [isChallengeCompleted, setIsChallengeCompleted] = useState(false);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [challengeDayOffset, setChallengeDayOffset] = useState(0); // Track day offset for testing
  
  // Hidden press counters
  const [logoPresseCount, setLogoPresseCount] = useState(0);
  const [titlePressCount, setTitlePressCount] = useState(0);
  const pressResetTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const pulseAnim = React.useRef(new Animated.Value(0.8)).current;
  const floatAnim = React.useRef(new Animated.Value(0)).current;

  useFocusEffect(
  React.useCallback(() => {
    let isActive = true;

    (async () => {
      // read the flag that GameScreen sets via gameStorage.setPendingAdvanceNextLevel(true)
      const shouldAdvance = await gameStorage.getPendingAdvanceNextLevel?.();
      if (isActive && shouldAdvance) {
        // clear flag first, then advance level once
        await gameStorage.setPendingAdvanceNextLevel(false);
        nextLevel();
      }
    })();

    return () => { isActive = false; };
  }, [nextLevel])
);


  // Load daily challenge data
  useEffect(() => {
    loadDailyChallengeData();
  }, []);

  const loadDailyChallengeData = async () => {
    // Check if today's challenge is completed
    const completed = await dailyChallengeStorage.isCompletedToday();
    setIsChallengeCompleted(completed);
    
    // Load streak data
    const progress = await dailyChallengeStorage.loadProgress();
    setCurrentStreak(progress.currentStreak);
    setTotalPoints(progress.totalPoints || 0);
  };

  // Show tutorial after loading is complete (if not seen before)
  useEffect(() => {
    if (!hasSeenTutorial && !isLoading && !showLoading) {
      setTimeout(() => setShowTutorial(true), 500);
    }
  }, [hasSeenTutorial, isLoading, showLoading]);

  React.useEffect(() => {
    // Button scale animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Pulse animation for daily challenge
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Float animation for background letters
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
  }, [scaleAnim, pulseAnim, floatAnim]);

  // Hidden press logic for logo (3 presses to replay daily challenge)
  const handleLogoPress = async () => {
    if (currentLevel < 3 || !isChallengeCompleted) return;
    
    const newCount = logoPresseCount + 1;
    setLogoPresseCount(newCount);
    
    // Clear existing timeout
    if (pressResetTimeoutRef.current) {
      clearTimeout(pressResetTimeoutRef.current);
    }
    
    // Reset counter after 2 seconds of no presses
    pressResetTimeoutRef.current = setTimeout(() => {
      setLogoPresseCount(0);
    }, 2000);
    
    // On 3rd press, reset daily challenge and navigate
    if (newCount === 3) {
      console.log('🔄 Unlocking daily challenge replay...');
      
      try {
        // Clear today's completion by removing the completion record
        const progress = await dailyChallengeStorage.loadProgress();
        const today = new Date().toISOString().split('T')[0];
        
        const updatedHistory = progress.completionHistory.filter(
          (c) => c.date !== today
        );
        
        // Update last completed date
        const newLastCompletedDate = updatedHistory.length > 0 
          ? updatedHistory[updatedHistory.length - 1].date 
          : null;
        
        // Recalculate streak
        let newStreak = 0;
        if (newLastCompletedDate) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = yesterday.toISOString().split('T')[0];
          
          if (newLastCompletedDate === yesterdayStr) {
            const sortedHistory = [...updatedHistory].sort((a, b) => 
              new Date(b.date).getTime() - new Date(a.date).getTime()
            );
            
            newStreak = 1;
            for (let i = 1; i < sortedHistory.length; i++) {
              const current = new Date(sortedHistory[i - 1].date);
              const prev = new Date(sortedHistory[i].date);
              const diffDays = Math.floor((current.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
              
              if (diffDays === 1) {
                newStreak++;
              } else {
                break;
              }
            }
          }
        }
        
        await dailyChallengeStorage.saveProgress({
          ...progress,
          completionHistory: updatedHistory,
          lastCompletedDate: newLastCompletedDate,
          currentStreak: newStreak,
          totalCompleted: updatedHistory.length
        });
        
        // Update UI state immediately
        setIsChallengeCompleted(false);
        setLogoPresseCount(0);
        
        // Reload data to confirm change
        await loadDailyChallengeData();
        
        console.log('✅ Challenge unlocked! Navigating...');
        
        // Navigate to daily challenge with challenge data
        router.push({
          pathname: '/dailyChallenge',
          params: { 
            challengeData: JSON.stringify(todaysChallenge),
            dayOffset: challengeDayOffset.toString()
          }
        });
      } catch (error) {
        console.error('❌ Error unlocking challenge:', error);
      }
    }
  };

  
const { skipSplash } = useLocalSearchParams<{ skipSplash?: string }>();

useEffect(() => {
  if (skipSplash === '1') {
    setShowLoading(false); // ⬅️ don't show LoadingScreen when coming back from Game
  }
}, [skipSplash]);

  // Hidden press logic for level badge (3 presses to force next challenge)
  const handleLevelBadgePress = async () => {
    const newCount = titlePressCount + 1;
    setTitlePressCount(newCount);
    
    // Clear existing timeout
    if (pressResetTimeoutRef.current) {
      clearTimeout(pressResetTimeoutRef.current);
    }
    
    // Reset counter after 2 seconds of no presses
    pressResetTimeoutRef.current = setTimeout(() => {
      setTitlePressCount(0);
    }, 2000);
    
    // On 3rd press, force skip to next day's challenge
    if (newCount === 3) {
      console.log('⏭️ Forcing next daily challenge...');
      
      try {
        const progress = await dailyChallengeStorage.loadProgress();
        const today = new Date().toISOString().split('T')[0];
        
        // Mark today as completed if not already
        if (!progress.completionHistory.some((c) => c.date === today)) {
          progress.completionHistory.push({
            date: today,
            challengeId: todaysChallenge.id,
            challengeType: todaysChallenge.type,
            completed: true,
            score: 0,
            time: 0,
            mistakes: 0,
            stars: 0,
            badges: []
          });
          progress.lastCompletedDate = today;
          await dailyChallengeStorage.saveProgress(progress);
        }
        
        // Advance to next day's challenge
        const newOffset = challengeDayOffset + 1;
        setChallengeDayOffset(newOffset);
        
        // Generate tomorrow's challenge
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + newOffset);
        const { generateDailyChallenge } = require('../services/dailyChallengeService');
        const nextChallenge = generateDailyChallenge(tomorrow);
        
        setTodaysChallenge(nextChallenge);
        setIsChallengeCompleted(false);
        setTitlePressCount(0);
        
        console.log('✅ Switched to next day\'s challenge!');
        console.log('📅 Challenge:', nextChallenge.title);
        console.log('🎯 Ready to play!');
        
      } catch (error) {
        console.error('❌ Error forcing next challenge:', error);
      }
    }
  };

  const handleStartLevel = async () => {
    if (!hasSeenTutorial) {
      setShowTutorial(true);
      return;
    }

    // Check if there's a saved game state
    const savedState = await gameStorage.loadGameState();
    
    if (savedState && savedState.level === currentLevel) {
      // Show resume modal instead of auto-navigating
      setSavedGameData(savedState);
      setShowResumeModal(true);
    } else {
      // No saved game, generate fresh puzzle and navigate
      console.log('🆕 No saved game, generating fresh puzzle...');
      generatePuzzle(currentLevel);
      router.push('/game');
    }
  };

  const handleContinueSavedGame = () => {
    console.log('📥 Continuing saved game...');
    setShowResumeModal(false);
    router.push('/game');
  };

  const handleStartFreshGame = async () => {
    console.log('🆕 Starting fresh game...');
    await gameStorage.clearGameState();
    await gameStorage.setPendingAdvanceNextLevel(false); // keep things clean
    generatePuzzle(currentLevel);
    setShowResumeModal(false);
    router.push('/game');
  };

  const handleTutorialComplete = () => {
    setShowTutorial(false);
    completeTutorial();
    generatePuzzle(currentLevel);
    router.push('/game');
  };

  const handleLoadingComplete = () => {
    setShowLoading(false);
  };

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  // Show loading screen first
  if (showLoading || isLoading) {
    return <LoadingScreen onLoadingComplete={handleLoadingComplete} />;
  }

  return (
    <>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <SafeAreaView style={styles.container} edges={['top','left','right','bottom']}>
      <ScrollView 
        style={styles.scrollView}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* Animated Background Letters */}
        <Animated.View style={[styles.bgLetter1, { transform: [{ translateY }] }]}>
          <Text style={styles.bgLetterText}>A</Text>
        </Animated.View>
        <Animated.View style={[styles.bgLetter2, { transform: [{ translateY: Animated.multiply(translateY, -1) }] }]}>
          <Text style={styles.bgLetterText}>Z</Text>
        </Animated.View>

        {/* Header with Streak, Points, and Level */}
        <View style={styles.header}>
          {/* Streak Badge - Left (Always visible) */}
          <View style={styles.streakBadge}>
            <Flame size={10} color="#FF6B35" fill="#FF6B35" />
            <Text style={styles.streakNumber}>{currentStreak}</Text>
          </View>

          {/* Points Badge - Center */}
          <View style={styles.pointsBadge}>
            <Trophy size={10} color="#FBBF24" />
            <Text style={styles.pointsNumber}>{totalPoints}</Text>
          </View>

          {/* Level Badge - Right */}
          <TouchableOpacity 
            style={styles.levelBadge}
            onPress={handleLevelBadgePress}
            activeOpacity={0.9}
          >
            <Target size={10} color="#3FE0D0" />
            <Text style={styles.levelNumber}>{currentLevel}</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <TouchableOpacity 
            style={styles.logoCircle}
            onPress={handleLogoPress}
            activeOpacity={0.9}
          >
            <LockKeyhole size={35} color="#FBBF24" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.mainTitle}>CIPHER</Text>
          <Text style={styles.subTitle}>MIND</Text>
        </View>

        {/* Content Section */}
        <View style={styles.contentSection}>
          {/* Main Game Mode Card */}
          <TouchableOpacity 
            style={styles.mainModeCard} 
            activeOpacity={0.8}
            onPress={handleStartLevel}
          >
            <View style={styles.modeGlow} />
            <View style={styles.modeHeader}>
              <View style={styles.modeBadge}>
                <Text style={styles.modeBadgeText}>LEVEL {currentLevel}</Text>
              </View>
              <Target size={32} color="#3FE0D0" />
            </View>
            <Text style={styles.modeTitle}>
              {!hasSeenTutorial ? 'Start Tutorial' : 'Continue Playing'}
            </Text>
            <Text style={styles.modeDesc}>
              {!hasSeenTutorial 
                ? 'Learn how to crack codes and solve puzzles'
                : 'Crack the code and reveal the message'}
            </Text>
            <Animated.View style={[styles.playButton, { transform: [{ scale: scaleAnim }] }]}>
              <Play size={24} color="#1E1E1E" fill="#1E1E1E" />
            </Animated.View>
          </TouchableOpacity>

          {/* Daily Challenge Card */}
          <TouchableOpacity
            style={styles.dailyCard}
            activeOpacity={0.8}
            onPress={() => {
              if (currentLevel >= 3) {
                // Pass the challenge data and day offset through navigation params
                router.push({
                  pathname: '/dailyChallenge',
                  params: { 
                    challengeData: JSON.stringify(todaysChallenge),
                    dayOffset: challengeDayOffset.toString()
                  }
                });
              }
            }}
            disabled={currentLevel < 3}
          >
            {currentLevel < 3 ? (
              <>
                <View style={styles.dailyIconContainer}>
                  <Lock size={20} color="#9CA3AF" />
                </View>
                <View style={styles.challengeInfo}>
                  <Text style={styles.dailyTitle}>Daily Challenge</Text>
                  <Text style={styles.dailySubtext}>Unlock at level 3</Text>
                </View>
                <View style={styles.lockBadge}>
                  <Text style={styles.lockBadgeText}>Lv 3</Text>
                </View>
              </>
            ) : isChallengeCompleted ? (
              <>
                <View style={styles.dailyIconContainer}>
                  <Calendar size={20} color="#FBBF24" />
                </View>
                <View style={styles.challengeInfo}>
                  <Text style={styles.dailyTitle}>Daily Challenge</Text>
                  <Text style={styles.completedText}>✓ Completed Today</Text>
                </View>
                <View style={styles.completedBadge}>
                  <Text style={styles.completedBadgeText}>Done</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.dailyIconContainer}>
                  <Calendar size={20} color="#FBBF24" />
                </View>
                <View style={styles.challengeInfo}>
                  <Text style={styles.dailyTitle}>Daily Challenge</Text>
                  <Text style={styles.rewardText}>
                    {todaysChallenge.title} • <Award size={10} color="#FBBF24" /> {todaysChallenge.rewards.basePoints} pts
                  </Text>
                </View>
                <Animated.View style={[styles.playIconSmall, { transform: [{ scale: pulseAnim }] }]}>
                  <Play size={16} color="#FBBF24" fill="#FBBF24" />
                </Animated.View>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Tutorial Modal */}
      <TutorialModal
        visible={showTutorial}
        onComplete={handleTutorialComplete}
      />

      {/* Resume Game Modal */}
      <Modal visible={showResumeModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.resumeModalContainer}>
            <View style={styles.resumeIconContainer}>
              <Play size={32} color="#FBBF24" fill="#FBBF24" />
            </View>

            <Text style={styles.resumeTitle}>Continue Game?</Text>
            <Text style={styles.resumeSubtext}>
              You have a game in progress
            </Text>

            {savedGameData && (
              <View style={styles.resumeStats}>
                <View style={styles.resumeStatItem}>
                  <Text style={styles.resumeStatLabel}>Mistakes</Text>
                  <Text style={styles.resumeStatValue}>{savedGameData.mistakes || 0}/3</Text>
                </View>
                <View style={styles.resumeStatDivider} />
                <View style={styles.resumeStatItem}>
                  <Text style={styles.resumeStatLabel}>Hints Left</Text>
                  <Text style={styles.resumeStatValue}>{savedGameData.hintsRemaining || 0}</Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.resumeContinueButton}
              onPress={handleContinueSavedGame}
              activeOpacity={0.8}
            >
              <Play size={18} color="#1E1E1E" fill="#1E1E1E" />
              <Text style={styles.resumeContinueButtonText}>Continue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resumeStartNewButton}
              onPress={handleStartFreshGame}
              activeOpacity={0.8}
            >
              <RotateCcw size={16} color="#9CA3AF" />
              <Text style={styles.resumeStartNewButtonText}>Start New</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
  flex: 1,
  backgroundColor: '#121212',
  
},

  scrollView: {
    flex: 1,
  },
  bgLetter1: {
    position: 'absolute',
    top: 150,
    right: 20,
    opacity: 0.03,
    zIndex: -1,
  },
  bgLetter2: {
    position: 'absolute',
    bottom: 100,
    left: 10,
    opacity: 0.03,
    zIndex: -1,
  },
  bgLetterText: {
    fontSize: 100,
    fontWeight: '900',
    color: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
    zIndex: 10,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 107, 53, 0.3)',
    gap: 4,
  },
  streakNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF6B35',
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    gap: 4,
  },
  pointsNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FBBF24',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(63, 224, 208, 0.3)',
    gap: 4,
  },
  levelNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3FE0D0',
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#1E1E1E',
    borderWidth: 3,
    borderColor: '#FBBF24',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  mainTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#F5F5F5',
    letterSpacing: 8,
  },
  subTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#3FE0D0',
    letterSpacing: 6,
    marginTop: -5,
  },
  contentSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  mainModeCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 24,
    padding: 30,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#3FE0D0',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  modeGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: '#3FE0D0',
    opacity: 0.05,
  },
  modeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  modeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(63, 224, 208, 0.15)',
    borderWidth: 1,
    borderColor: '#3FE0D0',
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3FE0D0',
    letterSpacing: 1,
  },
  modeTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F5F5F5',
    marginBottom: 8,
  },
  modeDesc: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 25,
  },
  playButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FBBF24',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dailyCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FBBF24',
    marginBottom: 12,
  },
  dailyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  challengeInfo: {
    flex: 1,
  },
  dailyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
    marginBottom: 2,
  },
  dailySubtext: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  completedText: {
    fontSize: 12,
    color: '#FBBF24',
    fontWeight: '600',
  },
  rewardText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  playIconSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockBadge: {
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lockBadgeText: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '700',
  },
  completedBadge: {
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  completedBadgeText: {
    fontSize: 11,
    color: '#FBBF24',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  resumeModalContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 320,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  resumeIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  resumeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F5F5F5',
    marginBottom: 6,
  },
  resumeSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 20,
  },
  resumeStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 20,
    width: '100%',
  },
  resumeStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  resumeStatLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resumeStatValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FBBF24',
  },
  resumeStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(251, 191, 36, 0.3)',
    marginHorizontal: 12,
  },
  resumeContinueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FBBF24',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    width: '100%',
    marginBottom: 10,
    gap: 8,
  },
  resumeContinueButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E1E1E',
  },
  resumeStartNewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 6,
  },
  resumeStartNewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
});