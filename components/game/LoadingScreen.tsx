import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const { width, height } = Dimensions.get('window');

interface LoadingScreenProps {
  onLoadingComplete: () => void;
  /** How long the splash should show, default 5000ms */
  durationMs?: number;
}

export function LoadingScreen({ onLoadingComplete, durationMs = 5000 }: LoadingScreenProps) {
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Animation values
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const float1 = useRef(new Animated.Value(0)).current;
  const float2 = useRef(new Animated.Value(0)).current;
  const float3 = useRef(new Animated.Value(0)).current;
  const float4 = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  const progressAnim = useRef(new Animated.Value(0)).current; // 0..100 (width)
  const fadeAnim = useRef(new Animated.Value(1)).current;     // opacity 1 -> 0

  // Progress + fade-out, total = durationMs
  useEffect(() => {
    // 1) Run progress to 100 over durationMs
    Animated.timing(progressAnim, {
      toValue: 100,
      duration: durationMs,
      useNativeDriver: false, // width cannot use native driver
      easing: (t) => {
        // same “nice” easing you had
        if (t < 0.5) return 2 * t * t;
        return -1 + (4 - 2 * t) * t;
      },
    }).start(() => {
      // 2) Fade out, then notify parent
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        onLoadingComplete();
      });
    });

    // Keep number text in sync
    const listener = progressAnim.addListener(({ value }) => {
      setLoadingProgress(Math.floor(value));
    });
    return () => progressAnim.removeListener(listener);
  }, [progressAnim, fadeAnim, durationMs, onLoadingComplete]);

  // Floating + shimmer + bounce loops
  useEffect(() => {
    const createFloatAnimation = (animValue: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animValue, { toValue: 1, duration: 3000, useNativeDriver: true }),
          Animated.timing(animValue, { toValue: 0, duration: 3000, useNativeDriver: true }),
        ])
      ).start();
    };

    createFloatAnimation(float1, 0);
    createFloatAnimation(float2, 500);
    createFloatAnimation(float3, 1000);
    createFloatAnimation(float4, 1500);

    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.timing(shimmerAnim, { toValue: 1, duration: 1500, useNativeDriver: true })
    ).start();
  }, [bounceAnim, float1, float2, float3, float4, shimmerAnim]);

  const translateY = (animValue: Animated.Value) =>
    animValue.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });

  const logoTranslateY = bounceAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -15] });
  const shimmerTranslateX = shimmerAnim.interpolate({ inputRange: [0, 1], outputRange: [-256, 256] });

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Background gradient effect (simulated with circles) */}
      <View style={styles.gradientBg}>
        <View style={[styles.gradientCircle, styles.gradient1]} />
        <View style={[styles.gradientCircle, styles.gradient2]} />
        <View style={[styles.gradientCircle, styles.gradient3]} />
      </View>

      {/* Floating numbers */}
      <Animated.View style={[styles.floatingNumber, styles.float1, { transform: [{ translateY: translateY(float1) }] }]}>
        <Text style={styles.floatingNumberText}>1</Text>
      </Animated.View>
      <Animated.View style={[styles.floatingNumber, styles.float2, { transform: [{ translateY: translateY(float2) }] }]}>
        <Text style={styles.floatingNumberText}>5</Text>
      </Animated.View>
      <Animated.View style={[styles.floatingNumber, styles.float3, { transform: [{ translateY: translateY(float3) }] }]}>
        <Text style={styles.floatingNumberText}>9</Text>
      </Animated.View>
      <Animated.View style={[styles.floatingNumber, styles.float4, { transform: [{ translateY: translateY(float4) }] }]}>
        <Text style={styles.floatingNumberText}>3</Text>
      </Animated.View>

      {/* Logo and loading */}
      <View style={styles.loadingContent}>
        <Animated.View style={[styles.logoContainer, { transform: [{ translateY: logoTranslateY }] }]}>
          <Text style={styles.logoIcon}>🔐</Text>
        </Animated.View>

        <Text style={styles.loadingTitle}>CIPHER</Text>
        <Text style={styles.loadingSubtitle}>MIND</Text>

        {/* Loading bar */}
        <View style={styles.loadingBarContainer}>
          <Animated.View
            style={[
              styles.loadingBar,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          >
            {/* Shimmer effect */}
            <Animated.View style={[styles.shimmer, { transform: [{ translateX: shimmerTranslateX }] }]} />
          </Animated.View>
        </View>

        <Text style={styles.loadingPercentage}>{loadingProgress}%</Text>
        <Text style={styles.loadingText}>Preparing your puzzles...</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  gradientBg: { position: 'absolute', width, height },
  gradientCircle: { position: 'absolute', width: 250, height: 250, borderRadius: 125, opacity: 0.15 },
  gradient1: { backgroundColor: '#8B5CF6', top: height * 0.2, left: width * 0.1 },
  gradient2: { backgroundColor: '#3FE0D0', top: height * 0.3, right: width * 0.1 },
  gradient3: { backgroundColor: '#EC4899', bottom: height * 0.2, left: width * 0.2 },
  floatingNumber: { position: 'absolute' },
  floatingNumberText: { fontSize: 80, fontWeight: '900', color: '#F5F5F5', opacity: 0.05 },
  float1: { top: 80, left: 40 },
  float2: { top: 150, right: 60 },
  float3: { bottom: 120, left: 80 },
  float4: { bottom: 80, right: 40 },
  loadingContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  logoContainer: {
    width: 112, height: 112, backgroundColor: '#1E1E1E', borderRadius: 28, borderWidth: 3, borderColor: '#5B4B8A',
    justifyContent: 'center', alignItems: 'center', shadowColor: '#5B4B8A', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6, shadowRadius: 20, elevation: 10, marginBottom: 32,
  },
  logoIcon: { fontSize: 56 },
  loadingTitle: {
    fontSize: 56, fontWeight: '900', color: '#F5F5F5', letterSpacing: 8,
    textShadowColor: 'rgba(91, 75, 138, 0.8)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20,
  },
  loadingSubtitle: {
    fontSize: 36, fontWeight: '800', color: '#3FE0D0', letterSpacing: 6, marginTop: -8, marginBottom: 48,
    textShadowColor: 'rgba(63, 224, 208, 0.6)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 15,
  },
  loadingBarContainer: { width: 256, height: 8, backgroundColor: '#1E1E1E', borderRadius: 4, overflow: 'hidden', marginBottom: 16 },
  loadingBar: {
    height: '100%', backgroundColor: '#5B4B8A', borderRadius: 4, position: 'relative', overflow: 'hidden',
    shadowColor: '#5B4B8A', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 8, elevation: 5,
  },
  shimmer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.3)', width: 50 },
  loadingPercentage: { fontSize: 20, fontWeight: '700', color: '#3FE0D0', marginBottom: 8 },
  loadingText: { fontSize: 14, color: '#9CA3AF' },
});
