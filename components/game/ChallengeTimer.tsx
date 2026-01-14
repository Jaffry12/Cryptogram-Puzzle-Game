// components/game/ChallengeTimer.tsx

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface ChallengeTimerProps {
  timeRemaining: number; // in seconds
}

export function ChallengeTimer({ timeRemaining }: ChallengeTimerProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const isLowTime = timeRemaining <= 60; // Under 1 minute
  const isCritical = timeRemaining <= 30; // Under 30 seconds

  useEffect(() => {
    if (isLowTime) {
      // Pulse animation when low on time
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }

    if (isCritical) {
      // Shake animation when critical
      Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 100,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isLowTime, isCritical]);

  const getTimerColor = () => {
    if (isCritical) return '#EF4444'; // Red
    if (isLowTime) return '#F59E0B'; // Orange
    return '#3B82F6'; // Blue
  };

  const getBackgroundColor = () => {
    if (isCritical) return 'rgba(239, 68, 68, 0.2)';
    if (isLowTime) return 'rgba(245, 158, 11, 0.2)';
    return 'rgba(59, 130, 246, 0.2)';
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          backgroundColor: getBackgroundColor(),
          transform: [
            { scale: isLowTime ? pulseAnim : 1 },
            { translateX: isCritical ? shakeAnim : 0 },
          ]
        }
      ]}
    >
      <Text style={styles.icon}>⏱️</Text>
      <View style={styles.timeContainer}>
        <Text style={[styles.timeText, { color: getTimerColor() }]}>
          {minutes}:{seconds.toString().padStart(2, '0')}
        </Text>
        <Text style={styles.labelText}>Time Remaining</Text>
      </View>
      
      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <View 
          style={[
            styles.progressBar,
            { 
              width: `${(timeRemaining / 300) * 100}%`, // Assuming 5 min max
              backgroundColor: getTimerColor() 
            }
          ]} 
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  icon: {
    fontSize: 32,
    marginRight: 12,
  },
  timeContainer: {
    flex: 1,
  },
  timeText: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
  },
  labelText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  progressBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderBottomLeftRadius: 16,
  },
});