// components/game/DailyChallengeCard.tsx

import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DailyChallengeConfig } from '../../constants/DailyChallengeTypes';

interface DailyChallengeCardProps {
  challenge: DailyChallengeConfig;
  isCompleted: boolean;
  completionData?: {
    score: number;
    time: number;
    stars: number;
    rank?: number;
  };
  userLevel: number;
}

export function DailyChallengeCard({
  challenge,
  isCompleted,
  completionData,
  userLevel,
}: DailyChallengeCardProps) {
  const router = useRouter();
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const isLocked = userLevel < 3;

  useEffect(() => {
    if (!isCompleted && !isLocked) {
      // Animated glow effect
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: false,
          }),
        ])
      ).start();

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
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
    }
  }, [isCompleted, isLocked, glowAnim, pulseAnim]);

  const handlePress = () => {
    if (isLocked) {
      // Show tooltip: "Reach level 3 to unlock"
      return;
    }
    if (isCompleted) {
      // Maybe show completion stats
      return;
    }
    router.push('/dailyChallenge');
  };

  const glowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(59, 130, 246, 0)', challenge.color + '40'],
  });

  if (isLocked) {
    return (
      <View style={styles.card}>
        <View style={styles.lockedOverlay}>
          <Text style={styles.lockIcon}>🔒</Text>
          <Text style={styles.lockedText}>Reach Level 3 to Unlock</Text>
          <Text style={styles.lockedSubtext}>Daily Challenges</Text>
        </View>
      </View>
    );
  }

  if (isCompleted && completionData) {
    return (
      <TouchableOpacity style={styles.card} onPress={handlePress} activeOpacity={0.8}>
        <View style={[styles.completedBadge, { backgroundColor: challenge.color + '20' }]}>
          <Text style={styles.completedIcon}>✅</Text>
        </View>
        
        <View style={styles.header}>
          <Text style={styles.challengeIcon}>{challenge.icon}</Text>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{challenge.title}</Text>
            <Text style={styles.subtitle}>COMPLETED</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Time</Text>
            <Text style={styles.statValue}>{formatTime(completionData.time)}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Score</Text>
            <Text style={styles.statValue}>{completionData.score}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Stars</Text>
            <Text style={styles.statValue}>{'\u2B50'.repeat(completionData.stars)}</Text>
          </View>
        </View>

        {completionData.rank && (
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>Rank #{completionData.rank}</Text>
          </View>
        )}

        <Text style={styles.comeBackText}>Come back tomorrow!</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={handlePress} activeOpacity={0.8}>
      <Animated.View 
        style={[
          styles.glowEffect,
          { backgroundColor: glowColor }
        ]}
      />
      
      <View style={styles.todayBadge}>
        <Text style={styles.todayText}>TODAYS CHALLENGE</Text>
      </View>

      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.titleLarge}>{challenge.title}</Text>
            <Text style={styles.description}>{challenge.description}</Text>
          </View>
        </View>
      </Animated.View>

      {/* Challenge Rules - Compact Version */}
      <View style={styles.rulesSection}>
        <Text style={styles.rulesTitle}>⚪ CHALLENGE RULES</Text>
        <View style={styles.rulesList}>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>⚠️</Text>
            <Text style={styles.ruleText}>Maximum 3 mistakes allowed</Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>💡</Text>
            <Text style={styles.ruleText}>6 hints available</Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>🔥</Text>
            <Text style={styles.ruleText}>Complete 3 puzzles in a row</Text>
          </View>
        </View>
      </View>

      <View style={[styles.playButton, { backgroundColor: challenge.color }]}>
        <Text style={styles.playButtonText}>PLAY NOW</Text>
      </View>
    </TouchableOpacity>
  );
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    position: 'relative',
    overflow: 'hidden',
    maxHeight: 520, // ✅ Limit max height to fit in screen
  },
  glowEffect: {
    position: 'absolute',
    top: -50,
    left: -50,
    right: -50,
    bottom: -50,
    borderRadius: 16,
  },
  todayBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  todayText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  challengeIcon: {
    fontSize: 28,
    marginRight: 10,
  },
  challengeIconLarge: {
    fontSize: 36,
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
    marginBottom: 3,
  },
  titleLarge: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F5F5F5',
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 11,
    color: '#22C55E',
    fontWeight: '600',
  },
  description: {
    fontSize: 12,
    color: '#9CA3AF',
    lineHeight: 16,
  },
  rewardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 10,
  },
  reward: {
    alignItems: 'center',
  },
  rewardIcon: {
    fontSize: 18,
    marginBottom: 3,
  },
  rewardText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
  },
  rewardLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  rulesSection: {
    backgroundColor: 'rgba(20, 20, 30, 0.6)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  rulesTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9CA3AF',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  rulesList: {
    gap: 6,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ruleIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  ruleText: {
    fontSize: 12,
    color: '#D1D5DB',
    fontWeight: '500',
  },
  playButton: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  playButtonText: {
    color: '#1E1E1E',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  completedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  completedIcon: {
    fontSize: 18,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderRadius: 10,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 3,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#22C55E',
  },
  rankBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 10,
  },
  rankText: {
    color: '#FBBF24',
    fontSize: 13,
    fontWeight: '700',
  },
  comeBackText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 13,
    fontStyle: 'italic',
  },
  lockedOverlay: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  lockIcon: {
    fontSize: 42,
    marginBottom: 10,
  },
  lockedText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 3,
  },
  lockedSubtext: {
    fontSize: 13,
    color: '#6B7280',
  },
});