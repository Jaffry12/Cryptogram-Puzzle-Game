import { Delete } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface KeyboardInputProps {
  onLetterPress: (letter: string) => void;
  onBackspace: () => void;
  selectedLetter: string | null;
  completedLetters?: Set<string>;
  partiallyFilledLetters?: Set<string>;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

function KeyButton({ letter, onPress, isCompleted, isPartial, puzzleId }: { 
  letter: string; 
  onPress: () => void; 
  isCompleted?: boolean;
  isPartial?: boolean;
  puzzleId?: string;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const [currentPuzzleId, setCurrentPuzzleId] = React.useState(puzzleId);

  // Reset animation when puzzle changes
  React.useEffect(() => {
    if (puzzleId !== currentPuzzleId) {
      setCurrentPuzzleId(puzzleId);
      scaleAnim.setValue(1);
      opacityAnim.setValue(1);
      glowAnim.setValue(0);
    }
  }, [puzzleId, currentPuzzleId]);

  const handlePressIn = () => {
    if (isCompleted) return;
    
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.92,
        useNativeDriver: true,
        speed: 60,
        bounciness: 0,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.7,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (isCompleted) return;
    
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 60,
        bounciness: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isCompleted}
    >
      <Animated.View
        style={[
          styles.key,
          isCompleted && styles.keyCompleted,
          !isCompleted && {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
        ]}
      >
        {!isCompleted && <Animated.View style={[styles.keyGlow, { opacity: glowAnim }]} />}
        <View style={styles.keyInner}>
          <Text style={[
            styles.keyText, 
            isCompleted && styles.keyTextCompleted,
            isPartial && !isCompleted && styles.keyTextPartial
          ]}>
            {letter}
          </Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

function BackspaceButton({ onPress }: { onPress: () => void }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.92,
        useNativeDriver: true,
        speed: 60,
        bounciness: 0,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.7,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 60,
        bounciness: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.key,
          styles.backspaceKey,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
        ]}
      >
        <Animated.View style={[styles.backspaceGlow, { opacity: glowAnim }]} />
        <View style={styles.keyInner}>
          <Delete size={19} color="#FBBF24" strokeWidth={2.8} />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

export function KeyboardInput({
  onLetterPress,
  onBackspace,
  completedLetters = new Set(),
  partiallyFilledLetters = new Set(),
}: KeyboardInputProps) {
  // Generate a unique key from completedLetters to track puzzle changes
  const puzzleId = Array.from(completedLetters).sort().join(',') + '|' + Array.from(partiallyFilledLetters).sort().join(',');

  return (
    <View style={styles.container}>
      <View style={styles.topGlow} />
      <View style={styles.topGradient} />
      {KEYBOARD_ROWS.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {rowIndex === 2 && <BackspaceButton onPress={onBackspace} />}
          {row.map((letter) => (
            <KeyButton
              key={letter}
              letter={letter}
              onPress={() => onLetterPress(letter)}
              isCompleted={completedLetters.has(letter)}
              isPartial={partiallyFilledLetters.has(letter)}
              puzzleId={puzzleId}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E1E1E',
    paddingVertical: 14,
    paddingHorizontal: 8,
    paddingBottom: 50,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 15,
    borderTopWidth: 3,
    borderTopColor: 'rgba(251, 191, 36, 0.5)',
    position: 'relative',
    overflow: 'hidden',
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#FBBF24',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'transparent',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
    gap: 5,
  },
  key: {
    backgroundColor: '#121212',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
    minWidth: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  keyInner: {
    zIndex: 2,
  },
  keyGlow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    backgroundColor: '#FBBF24',
    borderRadius: 12,
    opacity: 0.3,
  },
  backspaceKey: {
  backgroundColor: '#1E1E1E',            // match keyboard surface
  minWidth: 43,
  paddingHorizontal: 12,
  borderColor: 'rgba(251, 191, 36, 0.6)',
  borderWidth: 2.5,
  shadowColor: '#FBBF24',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
  elevation: 3,
  overflow: 'hidden',                     // ✅ prevents black overlay on Android
},

  backspaceGlow: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(251, 191, 36, 0.18)',  // ✅ soft translucent glow
  borderRadius: 12,
},

  keyText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#F5F5F5',
    letterSpacing: 0.8,
    textShadowColor: 'rgba(251, 191, 36, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    backgroundColor: 'transparent',
  },
  keyTextPartial: {
    color: '#FBBF24',
  },
  keyCompleted: {
    backgroundColor: '#0A0A0A',
    borderColor: 'rgba(75, 85, 99, 0.2)',
    opacity: 0.35,
    shadowOpacity: 0,
    elevation: 0,
  },
  keyTextCompleted: {
    color: '#4B5563',
    textShadowColor: 'transparent',
    opacity: 0.5,
  },
});