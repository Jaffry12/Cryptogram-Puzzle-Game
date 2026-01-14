import { ArrowRight, Lightbulb, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface TutorialModalProps {
  visible: boolean;
  onComplete: () => void;
}

const TUTORIAL_STEPS = [
  {
    title: 'Welcome to Cipher Mind! 🔐',
    description: 'Learn how to crack secret codes and reveal hidden messages.',
    icon: '🎯',
  },
  {
    title: 'Understanding Cipher Numbers',
    description: 'Each letter is replaced with a number. The same number always means the same letter throughout the puzzle.',
    example: 'If 5 = A, then every 5 in the puzzle is also A',
    icon: '🔢',
  },
  {
    title: 'How to Play',
    description: 'Tap any empty box, then use the keyboard to enter a letter. Pre-filled green letters are clues to help you start!',
    icon: '⌨️',
  },
  {
    title: 'Use Hints Wisely',
    description: 'Stuck? Use hints to reveal letters. You have limited hints per level, so use them strategically!',
    icon: '💡',
  },
  {
    title: 'Watch Your Mistakes',
    description: 'Too many wrong guesses will cost you a heart. Plan your moves carefully and think before you guess!',
    icon: '❤️',
  },
  {
    title: "You're Ready!",
    description: "Now you know the basics. Start with easy puzzles and work your way up. Good luck, code breaker!",
    icon: '🎉',
  },
];

export function TutorialModal({ visible, onComplete }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
      setCurrentStep(0); // Reset for next time
    }
  };

  const handleSkip = () => {
    onComplete();
    setCurrentStep(0); // Reset for next time
  };

  const step = TUTORIAL_STEPS[currentStep];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={handleSkip}>
            <X size={24} color="#9CA3AF" />
          </TouchableOpacity>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {TUTORIAL_STEPS.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.progressDot,
                  index === currentStep && styles.progressDotActive,
                  index < currentStep && styles.progressDotComplete,
                ]}
              />
            ))}
          </View>

          <ScrollView 
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>{step.icon}</Text>
            </View>

            {/* Title */}
            <Text style={styles.title}>{step.title}</Text>

            {/* Description */}
            <Text style={styles.description}>{step.description}</Text>

            {/* Example */}
            {step.example && (
              <View style={styles.exampleBox}>
                <Lightbulb size={20} color="#FBBF24" />
                <Text style={styles.exampleText}>{step.example}</Text>
              </View>
            )}

            {/* Visual Examples for specific steps */}
            {currentStep === 1 && (
              <View style={styles.visualExample}>
                <View style={styles.exampleRow}>
                  <View style={styles.letterBox}>
                    <Text style={styles.letterText}>A</Text>
                  </View>
                  <Text style={styles.equalsText}>=</Text>
                  <View style={styles.numberBox}>
                    <Text style={styles.numberText}>5</Text>
                  </View>
                </View>
                <Text style={styles.visualHint}>Same number = Same letter</Text>
              </View>
            )}

            {currentStep === 2 && (
              <View style={styles.visualExample}>
                <View style={styles.exampleRow}>
                  <View style={[styles.letterBox, styles.preFilledBox]}>
                    <Text style={styles.preFilledText}>H</Text>
                  </View>
                  <View style={styles.letterBox}>
                    <Text style={styles.emptyText}>?</Text>
                  </View>
                  <View style={[styles.letterBox, styles.preFilledBox]}>
                    <Text style={styles.preFilledText}>L</Text>
                  </View>
                </View>
                <Text style={styles.visualHint}>Green = Pre-filled clue</Text>
              </View>
            )}
          </ScrollView>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {currentStep > 0 && (
              <TouchableOpacity 
                style={styles.skipButton} 
                onPress={handleSkip}
              >
                <Text style={styles.skipText}>Skip Tutorial</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity 
              style={styles.nextButton} 
              onPress={handleNext}
            >
              <Text style={styles.nextText}>
                {currentStep === TUTORIAL_STEPS.length - 1 ? "Let's Play!" : 'Next'}
              </Text>
              <ArrowRight size={20} color="#F5F5F5" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#1E1E1E',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
    padding: 24,
    borderWidth: 2,
    borderColor: 'rgba(91, 75, 138, 0.5)',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(156, 163, 175, 0.3)',
  },
  progressDotActive: {
    backgroundColor: '#5B4B8A',
    width: 24,
  },
  progressDotComplete: {
    backgroundColor: '#22C55E',
  },
  content: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(91, 75, 138, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F5F5F5',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  exampleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 8,
  },
  exampleText: {
    flex: 1,
    fontSize: 14,
    color: '#FBBF24',
    fontWeight: '600',
  },
  visualExample: {
    marginTop: 20,
    alignItems: 'center',
  },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  letterBox: {
    width: 50,
    height: 50,
    backgroundColor: '#121212',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(156, 163, 175, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  preFilledBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderColor: 'rgba(34, 197, 94, 0.5)',
  },
  numberBox: {
    width: 50,
    height: 50,
    backgroundColor: 'rgba(91, 75, 138, 0.3)',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(91, 75, 138, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  letterText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#F5F5F5',
  },
  preFilledText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#22C55E',
  },
  emptyText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  numberText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#5B4B8A',
  },
  equalsText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  visualHint: {
    marginTop: 12,
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  skipButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(156, 163, 175, 0.3)',
    alignItems: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#5B4B8A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
  },
});