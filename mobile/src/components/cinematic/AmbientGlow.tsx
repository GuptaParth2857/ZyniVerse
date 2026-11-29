import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { alpha, motion } from '../../theme/cinematic';

interface Props {
  /** First orb colour. Defaults to violet. */
  tint?: string;
  /** Second orb colour. Defaults to cyan. */
  tintAlt?: string;
  /** Opacity multiplier for the two ambient orbs. */
  intensity?: number;
  /** Disable motion even when the OS allows it (e.g. behind a modal). */
  still?: boolean;
}

/**
 * Ambient light behind a screen's content: two slow-breathing colour orbs and
 * a gentle top sheen. It is purely decorative, pointer-transparent and fully
 * skipped when the user has "reduce motion" enabled.
 */
export default function AmbientGlow({
  tint = '#a855f7',
  tintAlt = '#22d3ee',
  intensity = 1,
  still = false,
}: Props) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const animate = !reducedMotion && !still;
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animate) {
      a.setValue(0);
      b.setValue(0);
      return;
    }
    const drift = (value: Animated.Value, duration: number, reverse = false) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: reverse ? -1 : 1,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            useNativeDriver: true,
          }),
        ])
      );
    const loops = [drift(a, motion.ambient), drift(b, motion.ambient * 1.35, true)];
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [a, b, animate]);

  const ax = a.interpolate({ inputRange: [-1, 0, 1], outputRange: [-26, 0, 26] });
  const ay = a.interpolate({ inputRange: [-1, 0, 1], outputRange: [18, 0, -18] });
  const bx = b.interpolate({ inputRange: [-1, 0, 1], outputRange: [22, 0, -22] });
  const by = b.interpolate({ inputRange: [-1, 0, 1], outputRange: [-16, 0, 16] });
  const orb = Math.max(260, Math.round(width * 0.9));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
      <Animated.View
        style={[
          styles.orb,
          {
            width: orb,
            height: orb,
            top: -orb * 0.42,
            right: -orb * 0.28,
            backgroundColor: alpha(tint, 0.14 * intensity),
            transform: [{ translateX: ax }, { translateY: ay }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          {
            width: orb * 0.82,
            height: orb * 0.82,
            bottom: -orb * 0.38,
            left: -orb * 0.3,
            backgroundColor: alpha(tintAlt, 0.11 * intensity),
            transform: [{ translateX: bx }, { translateY: by }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 9999,
  },
});
