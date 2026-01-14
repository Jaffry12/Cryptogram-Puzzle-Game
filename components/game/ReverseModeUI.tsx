// components/game/ReverseModeUI.tsx

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ReverseModeUIProps {
  puzzleText: string;
  onComplete: (mapping: { [key: number]: string }) => void;
}

export function ReverseModeUI({ puzzleText, onComplete }: ReverseModeUIProps) {
  const [cipherMapping, setCipherMapping] = useState<{ [key: number]: string }>({});
  
  // Generate cipher numbers (1-26 for unique letters)
  const generateCipherNumbers = () => {
    const uniqueLetters = Array.from(new Set(puzzleText.replace(/ /g, '').split('')));
    const mapping: { [key: string]: number } = {};
    const shuffled = [...Array(26)].map((_, i) => i + 1).sort(() => Math.random() - 0.5);
    
    uniqueLetters.forEach((letter, index) => {
      mapping[letter] = shuffled[index];
    });
    
    return mapping;
  };

  const [letterToNumber] = useState(generateCipherNumbers());
  const numberToLetter = Object.fromEntries(
    Object.entries(letterToNumber).map(([letter, number]) => [number, letter])
  );
  
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const usedNumbers = Object.values(letterToNumber);

  const handleLetterSelect = (number: number, letter: string) => {
    setCipherMapping(prev => ({
      ...prev,
      [number]: letter,
    }));
  };

  const handleVerify = () => {
    // Check if mapping is correct
    const isCorrect = Object.entries(cipherMapping).every(
      ([number, letter]) => numberToLetter[parseInt(number)] === letter
    );
    
    if (isCorrect && Object.keys(cipherMapping).length === usedNumbers.length) {
      onComplete(cipherMapping);
    } else {
      alert('Not quite right! Keep trying.');
    }
  };

  const getCipherSequence = () => {
    const words = puzzleText.split(' ');
    return words.map(word => 
      word.split('').map(letter => letterToNumber[letter]).join('-')
    ).join('  ');
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Instructions */}
        <View style={styles.instructionsBox}>
          <Text style={styles.instructionsTitle}>🔄 Reverse Mode</Text>
          <Text style={styles.instructionsText}>
            You can see the decoded message below. Figure out which NUMBER corresponds to which LETTER!
          </Text>
        </View>

        {/* Decoded Message */}
        <View style={styles.messageBox}>
          <Text style={styles.messageLabel}>Decoded Message:</Text>
          <Text style={styles.messageText}>{puzzleText}</Text>
        </View>

        {/* Cipher Sequence */}
        <View style={styles.cipherBox}>
          <Text style={styles.cipherLabel}>Cipher Numbers:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={styles.cipherText}>{getCipherSequence()}</Text>
          </ScrollView>
        </View>

        {/* Mapping Grid */}
        <View style={styles.mappingSection}>
          <Text style={styles.mappingTitle}>Number → Letter Mapping:</Text>
          
          <View style={styles.mappingGrid}>
            {usedNumbers.sort((a, b) => a - b).map(number => (
              <View key={number} style={styles.mappingRow}>
                <View style={styles.numberBox}>
                  <Text style={styles.numberText}>{number}</Text>
                </View>
                
                <Text style={styles.arrow}>→</Text>
                
                <View style={styles.letterSelector}>
                  {cipherMapping[number] ? (
                    <TouchableOpacity
                      style={styles.selectedLetterBox}
                      onPress={() => handleLetterSelect(number, '')}
                    >
                      <Text style={styles.selectedLetterText}>
                        {cipherMapping[number]}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.letterOptions}>
                      {alphabet.slice(0, 13).map(letter => (
                        <TouchableOpacity
                          key={letter}
                          style={styles.letterOption}
                          onPress={() => handleLetterSelect(number, letter)}
                        >
                          <Text style={styles.letterOptionText}>{letter}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Alphabet Reference */}
        <View style={styles.alphabetBox}>
          <Text style={styles.alphabetLabel}>Available Letters:</Text>
          <View style={styles.alphabetGrid}>
            {alphabet.map(letter => (
              <View key={letter} style={styles.alphabetItem}>
                <Text style={styles.alphabetLetter}>{letter}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Progress */}
        <View style={styles.progressBox}>
          <Text style={styles.progressText}>
            Mapped: {Object.keys(cipherMapping).length} / {usedNumbers.length}
          </Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill,
                { width: `${(Object.keys(cipherMapping).length / usedNumbers.length) * 100}%` }
              ]}
            />
          </View>
        </View>

      </ScrollView>

      {/* Verify Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.verifyButton,
            Object.keys(cipherMapping).length !== usedNumbers.length && styles.verifyButtonDisabled
          ]}
          onPress={handleVerify}
          disabled={Object.keys(cipherMapping).length !== usedNumbers.length}
          activeOpacity={0.8}
        >
          <Text style={styles.verifyButtonText}>VERIFY SOLUTION</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollContainer: {
    flex: 1,
    padding: 20,
  },
  instructionsBox: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  instructionsTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#A855F7',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#F5F5F5',
    lineHeight: 20,
  },
  messageBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  messageLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  messageText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#22C55E',
    lineHeight: 28,
  },
  cipherBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  cipherLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cipherText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FBBF24',
    fontFamily: 'monospace',
  },
  mappingSection: {
    marginBottom: 24,
  },
  mappingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
    marginBottom: 16,
  },
  mappingGrid: {
    gap: 12,
  },
  mappingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    padding: 12,
    borderRadius: 12,
  },
  numberBox: {
    width: 50,
    height: 50,
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.5)',
  },
  numberText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#3B82F6',
  },
  arrow: {
    fontSize: 20,
    color: '#9CA3AF',
    marginHorizontal: 12,
  },
  letterSelector: {
    flex: 1,
  },
  selectedLetterBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.3)',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: 'rgba(34, 197, 94, 0.5)',
    alignItems: 'center',
  },
  selectedLetterText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#22C55E',
  },
  letterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  letterOption: {
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    borderRadius: 6,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(156, 163, 175, 0.3)',
  },
  letterOptionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F5F5F5',
  },
  alphabetBox: {
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  alphabetLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  alphabetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  alphabetItem: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alphabetLetter: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  progressBox: {
    marginBottom: 24,
  },
  progressText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8B5CF6',
    borderRadius: 4,
  },
  buttonContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  verifyButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  verifyButtonDisabled: {
    backgroundColor: 'rgba(156, 163, 175, 0.3)',
    opacity: 0.5,
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1E1E',
    letterSpacing: 1,
  },
});