import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface Props {
  children: React.ReactNode;
  /** Milliseconds to wait before the animation starts. */
  delay?: number;
  duration?: number;
  /** Vertical travel distance in pixels. */
  offset?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Small entrance animation used across the app so content fades and lifts
 * into place instead of popping in. Uses the native driver, so it stays
 * smooth even while lists are loading images.
 */
export default function FadeInView({
  children,
  delay = 0,
  duration = 500,
  offset = 14,
  style,
}: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();
  }, [progress, delay, duration, reducedMotion]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [offset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
