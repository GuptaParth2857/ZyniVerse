import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Resolve once at module load so the first render already knows the OS setting
// when it is available; decorative animations must not start before this.
let cachedReduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((value) => {
    cachedReduceMotion = !!value;
  })
  .catch(() => {
    cachedReduceMotion = false;
  });

/**
 * Tracks the device "reduce motion" setting so decorative loops and entrances
 * can be skipped for users who asked the OS to minimise animation.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(cachedReduceMotion);

  useEffect(() => {
    let mounted = true;
    const update = (value?: boolean) => {
      cachedReduceMotion = !!value;
      if (mounted) setReduced(!!value);
    };

    AccessibilityInfo.isReduceMotionEnabled?.()
      .then(update)
      .catch(() => update(false));

    let subscription: { remove: () => void } | undefined;
    if (AccessibilityInfo.addEventListener) {
      subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    }

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reduced;
}
