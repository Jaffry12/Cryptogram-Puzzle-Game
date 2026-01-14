import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../constants/Colors';

interface LetterCellProps {
  encryptedLetter: string;
  userInput?: string;
  isRevealed?: boolean;
  onPress: () => void;
}

export function LetterCell({
  encryptedLetter,
  userInput,
  isRevealed = false,
  onPress,
}: LetterCellProps) {
  const hasInput = Boolean(userInput);

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.cell, hasInput && styles.filledCell, isRevealed && styles.revealedCell]}>
        <Text style={[styles.userInput, isRevealed && styles.revealedText]}>
          {userInput || ''}
        </Text>
      </View>
      <Text style={styles.encryptedLetter}>{encryptedLetter}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginHorizontal: 2,
    marginVertical: 4,
  },
  cell: {
    width: 40,
    height: 50,
    borderWidth: 2,
    borderColor: Colors.light.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  filledCell: {
    backgroundColor: Colors.light.surface,
    borderColor: Colors.light.primary,
  },
  revealedCell: {
    backgroundColor: Colors.light.highlight,
    borderColor: Colors.light.warning,
  },
  userInput: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.light.text,
  },
  revealedText: {
    color: Colors.light.warning,
  },
  encryptedLetter: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
});