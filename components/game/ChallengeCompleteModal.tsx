// components/game/ChallengeCompleteModal.tsx

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DailyChallengeConfig } from '../../constants/DailyChallengeTypes';
import { dailyChallengeStorage } from '../../services/dailyChallengeStorage';

const { height } = Dimensions.get('window');

interface ChallengeCompleteModalProps {
  visible: boolean;
  challenge: DailyChallengeConfig;
  completionData: {
    score: number;
    stars: number;
    time: number;
    mistakes: number;
    badges: string[];
    rank?: number;
    bonusPoints: number;
  } | null;
  onClose: () => void;
}

export function ChallengeCompleteModal({
  visible,
  challenge,
  completionData,
  onClose,
}: ChallengeCompleteModalProps) {
  const [currentStreak, setCurrentStreak] = useState(0);
  const [streakMilestone, setStreakMilestone] = useState<number | null>(null);
  
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      loadStreakData();
      
      // Entrance animation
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
      ]).start();

      // Confetti animation
      Animated.loop(
        Animated.timing(confettiAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
      confettiAnim.setValue(0);
    }
  }, [visible]);

  const loadStreakData = async () => {
    const progress = await dailyChallengeStorage.loadProgress();
    setCurrentStreak(progress.currentStreak);
    
    // Check if hit a milestone
    const milestones = [3, 7, 14, 30, 60, 100];
    const milestone = milestones.find(m => m === progress.currentStreak);
    if (milestone) {
      setStreakMilestone(milestone);
    }
  };

  if (!completionData) return null;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal visible={visible} transparent animationType="none">
      <Animated.View 
        style={[
          styles.overlay,
          { opacity: fadeAnim }
        ]}
      >
        <Animated.View 
          style={[
            styles.modalContainer,
            { transform: [{ scale: scaleAnim }] }
          ]}
        >
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Success Icon */}
            <View style={[styles.iconContainer, { backgroundColor: challenge.color + '20' }]}>
              <Text style={styles.successIcon}>✨</Text>
            </View>

            <Text style={styles.title}>Challenge Complete!</Text>
            <Text style={styles.subtitle}>{challenge.title}</Text>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Score</Text>
                <Text style={[styles.statValue, { color: challenge.color }]}>
                  {completionData.score}
                </Text>
                {completionData.bonusPoints > 0 && (
                  <Text style={styles.bonusText}>+{completionData.bonusPoints} bonus!</Text>
                )}
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Time</Text>
                <Text style={styles.statValue}>{formatTime(completionData.time)}</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Mistakes</Text>
                <Text style={[
                  styles.statValue,
                  completionData.mistakes === 0 && { color: '#22C55E' }
                ]}>
                  {completionData.mistakes}
                </Text>
                {completionData.mistakes === 0 && (
                  <Text style={styles.perfectText}>Perfect!</Text>
                )}
              </View>
            </View>

            {/* Streak Info */}
            {currentStreak > 0 && (
              <View style={styles.streakContainer}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakText}>
                  {currentStreak} Day Streak!
                </Text>
              </View>
            )}

            {/* Milestone Achievement */}
            {streakMilestone && (
              <View style={styles.milestoneContainer}>
                <Text style={styles.milestoneIcon}>🎊</Text>
                <Text style={styles.milestoneText}>
                  {streakMilestone} Day Milestone Reached!
                </Text>
              </View>
            )}

            {/* Badges Earned */}
            {completionData.badges.length > 0 && (
              <View style={styles.badgesContainer}>
                <Text style={styles.badgesLabel}>Badges Earned:</Text>
                <View style={styles.badgesList}>
                  {completionData.badges.map((badge, index) => (
                    <View key={index} style={styles.badge}>
                      <Text style={styles.badgeText}>🏅 {formatBadgeName(badge)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Close Button */}
            <TouchableOpacity 
              style={[styles.closeButton, { backgroundColor: challenge.color }]}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.closeButtonText}>AWESOME!</Text>
            </TouchableOpacity>

            <Text style={styles.comeBackText}>Come back tomorrow for a new challenge!</Text>
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function formatBadgeName(badge: string): string {
  return badge
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: height * 0.9,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    overflow: 'hidden',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 32,
    alignItems: 'center',
  },
  confettiContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  confetti: {
    position: 'absolute',
    fontSize: 24,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  successIcon: {
    fontSize: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#F5F5F5',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    marginBottom: 24,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
    width: '100%',
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#F5F5F5',
  },
  bonusText: {
    fontSize: 11,
    color: '#22C55E',
    fontWeight: '600',
    marginTop: 4,
  },
  perfectText: {
    fontSize: 11,
    color: '#22C55E',
    fontWeight: '600',
    marginTop: 4,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  rankIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  rankText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FBBF24',
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  streakIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  streakText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FBBF24',
  },
  milestoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  milestoneIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  milestoneText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  badgesContainer: {
    width: '100%',
    marginBottom: 24,
  },
  badgesLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 12,
    fontWeight: '600',
  },
  badgesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  badgeText: {
    fontSize: 13,
    color: '#22C55E',
    fontWeight: '600',
  },
  closeButton: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1E1E',
    letterSpacing: 1,
  },
  comeBackText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});