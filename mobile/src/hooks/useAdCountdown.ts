import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

/**
 * Wall-clock countdown for closable ads.
 *
 * A decrementing `setInterval` drifts when JS is throttled in the background,
 * so both the close gate and the displayed seconds are derived from one
 * timestamp. Android throttling can no longer make them disagree.
 */
export function useAdCountdown(
  closeDelayMs: number,
  autoCloseMs: number,
  onAutoClose: () => void
) {
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [canClose, setCanClose] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(closeDelayMs / 1000));
  const onAutoCloseRef = useRef(onAutoClose);
  const autoClosedRef = useRef(false);

  onAutoCloseRef.current = onAutoClose;

  const startCountdown = useCallback(() => {
    autoClosedRef.current = false;
    setOpenedAt(Date.now());
    setCanClose(false);
    setSecondsLeft(Math.ceil(closeDelayMs / 1000));
  }, [closeDelayMs]);

  useEffect(() => {
    if (openedAt === null) return;

    const refresh = () => {
      const elapsed = Date.now() - openedAt;
      setSecondsLeft(Math.max(0, Math.ceil((closeDelayMs - elapsed) / 1000)));
      setCanClose(elapsed >= closeDelayMs);
      if (elapsed >= autoCloseMs && !autoClosedRef.current) {
        autoClosedRef.current = true;
        onAutoCloseRef.current();
      }
    };

    refresh();
    const ticker = setInterval(refresh, 250);
    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') refresh();
    });

    return () => {
      clearInterval(ticker);
      subscription.remove();
    };
  }, [openedAt, closeDelayMs, autoCloseMs]);

  return { canClose, secondsLeft, startCountdown };
}
