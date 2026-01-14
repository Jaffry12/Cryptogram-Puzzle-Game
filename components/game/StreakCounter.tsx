// components/game/StreakCounter.tsx

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { STREAK_REWARDS } from '../../constants/DailyChallengeTypes';

interface StreakCounterProps {
  currentStreak: number;
  longestStreak: number;
}

export function StreakCounter({ currentStreak, longestStreak }: StreakCounterProps) {
  const flameAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentStreak > 0) {
      // Flame animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(flameAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(flameAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [currentStreak]);

  // Find next milestone
  const milestones = Object.keys(STREAK_REWARDS).map(Number).sort((a, b) => a - b);
  const nextMilestone = milestones.find(m => m > currentStreak) || null;
  const daysUntilMilestone = nextMilestone ? nextMilestone - currentStreak : 0;

  if (currentStreak === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.noStreakContainer}>
          <Text style={styles.noStreakIcon}>🔥</Text>
          <Text style={styles.noStreakText}>Start your streak today!</Text>
          <Text style={styles.noStreakSubtext}>Complete daily challenges to build your streak</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.glowCircle,
          {
            opacity: glowAnim,
            transform: [{ scale: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.2],
            })}]
          }
        ]}
      />
      
      <View style={styles.content}>
        <Animated.Text 
          style={[
            styles.flameIcon,
            { transform: [{ scale: flameAnim }] }
          ]}
        >
          🔥
        </Animated.Text>
        
        <View style={styles.textContainer}>
          <View style={styles.streakRow}>
            <Text style={styles.streakNumber}>{currentStreak}</Text>
            <Text style={styles.streakLabel}>DAY STREAK</Text>
          </View>
          
          {nextMilestone && (
            <View style={styles.milestoneContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { 
                      width: `${(currentStreak / nextMilestone) * 100}%` 
                    }
                  ]}
                />
              </View>
              <Text style={styles.milestoneText}>
                {daysUntilMilestone} {daysUntilMilestone === 1 ? 'day' : 'days'} to {nextMilestone} 
                ({STREAK_REWARDS[nextMilestone as keyof typeof STREAK_REWARDS].points} pts!)
              </Text>
            </View>
          )}
          
          {longestStreak > currentStreak && (
            <Text style={styles.longestText}>Best: {longestStreak} days</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginVertical: 12,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    position: 'relative',
    overflow: 'hidden',
  },
  glowCircle: {
    position: 'absolute',
    top: -20,
    left: -20,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flameIcon: {
    fontSize: 48,
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  streakNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FBBF24',
    marginRight: 8,
  },
  streakLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F5F5F5',
    letterSpacing: 1,
  },
  milestoneContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FBBF24',
    borderRadius: 3,
  },
  milestoneText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  longestText: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  noStreakContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  noStreakIcon: {
    fontSize: 40,
    opacity: 0.5,
    marginBottom: 8,
  },
  noStreakText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 4,
  },
  noStreakSubtext: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
});