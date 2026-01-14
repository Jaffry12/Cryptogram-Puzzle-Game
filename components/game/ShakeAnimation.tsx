import React, { useEffect, useRef } from 'react';
import { Animated, Vibration } from 'react-native';

interface ShakeAnimationProps {
  children: React.ReactNode;
  trigger: boolean;
  onComplete?: () => void;
}

export function ShakeAnimation({ children, trigger, onComplete }: ShakeAnimationProps) {
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger) {
      // Vibrate on wrong answer
      Vibration.vibrate(100);

      // Shake animation sequence
      Animated.sequence([
        Animated.timing(shakeAnimation, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (onComplete) {
          onComplete();
        }
      });
    }
  }, [trigger, shakeAnimation, onComplete]);

  return (
    <Animated.View
      style={{
        transform: [{ translateX: shakeAnimation }],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Flash overlay component for wrong answers
export function FlashOverlay({ visible }: { visible: boolean }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, fadeAnim]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#EF4444',
        opacity: fadeAnim,
        pointerEvents: 'none',
      }}
    />
  );
}