// app/+not-found.tsx
import { Link, Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/Colors';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text style={styles.title}>404</Text>
        <Text style={styles.message}>This screen does not exist.</Text>
        <Link href="/" style={styles.link} asChild>
          <Text style={styles.linkText}>Go to home screen!</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.light?.background || '#121212',
  },
  title: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.light?.primary || '#FBBF24',
  },
  message: {
    fontSize: 18,
    marginTop: 16,
    color: Colors.light?.textSecondary || '#9CA3AF',
  },
  link: {
    marginTop: 32,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: Colors.light?.primary || '#FBBF24',
    borderRadius: 12,
  },
  linkText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});
