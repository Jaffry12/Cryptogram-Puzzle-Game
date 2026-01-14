// components/game/GameOverModal.tsx

import { AlertCircle, Home, Play, RotateCcw } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface GameOverModalProps {
  visible: boolean;
  mistakes: number;
  maxMistakes: number;
  challengeType: string;
  onPlayAgain: () => void;
  onResume: () => void;
  onClose: () => void;
}

export function GameOverModal({
  visible,
  mistakes,
  maxMistakes,
  challengeType,
  onPlayAgain,
  onResume,
  onClose,
}: GameOverModalProps) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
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

      // Shake animation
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
          toValue: 10,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
      shakeAnim.setValue(0);
    }
  }, [visible]);

  const getTitle = () => {
    if (challengeType === 'perfect') {
      return 'Perfect Game Failed!';
    } else if (challengeType === 'time_attack') {
      return 'Time Attack Failed!';
    } else if (challengeType === 'marathon') {
      return 'Marathon Failed!';
    }
    return 'Too Many Mistakes!';
  };

  const getSubtitle = () => {
    if (challengeType === 'perfect') {
      return 'Perfect mode requires zero mistakes. Try again!';
    } else if (maxMistakes === Infinity) {
      return `You've made ${mistakes} mistakes. Time to reset?`;
    }
    return `You've reached ${mistakes} out of ${maxMistakes} allowed mistakes`;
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
            styles.modal,
            { 
              transform: [
                { scale: scaleAnim },
                { translateX: shakeAnim }
              ] 
            }
          ]}
        >
          {/* Alert Icon */}
          <View style={styles.iconContainer}>
            <AlertCircle size={56} color="#EF4444" strokeWidth={2.5} />
          </View>

          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.subtitle}>
            {getSubtitle()}
          </Text>

          {/* Action Buttons */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity 
              style={[styles.button, styles.playAgainButton]}
              onPress={onPlayAgain}
              activeOpacity={0.8}
            >
              <RotateCcw size={20} color="#1E1E1E" strokeWidth={2.5} />
              <Text style={styles.buttonText}>Play Again</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.button, styles.resumeButton]}
              onPress={onResume}
              activeOpacity={0.8}
            >
              <Play size={20} color="#1E1E1E" strokeWidth={2.5} />
              <Text style={styles.buttonText}>Resume</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.button, styles.closeButton]}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Home size={20} color="#F5F5F5" strokeWidth={2.5} />
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#1E1E1E',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#EF4444',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 24,
  },
  buttonsContainer: {
    width: '100%',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 10,
  },
  playAgainButton: {
    backgroundColor: '#FBBF24',
  },
  resumeButton: {
    backgroundColor: '#22C55E',
  },
  closeButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgba(156, 163, 175, 0.3)',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1E1E',
    letterSpacing: 1,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F5F5F5',
    letterSpacing: 1,
  },
});