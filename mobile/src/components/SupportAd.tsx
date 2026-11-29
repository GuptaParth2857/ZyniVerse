import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  BackHandler,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAdCountdown } from '../hooks/useAdCountdown';
import { useTabBarMetrics } from '../hooks/useTabBarHeight';
import { navigationRef } from '../navigation/navigationRef';
import AdBanner from './AdBanner';

const CLOSE_DELAY_MS = 5000;
const AUTO_CLOSE_MS = 30000;
const PILL_DELAY_MS = 10_000;

/**
 * User-initiated support ad. The pill is dismissed for the current visit only:
 * leaving the app and opening it again brings it back. Tapping it opens a
 * 300x250 Adsterra unit that can be closed after 5 seconds. No timed popups.
 */
export default function SupportAd() {
  const { tabBarHeight } = useTabBarMetrics();
  const [hidden, setHidden] = useState(false);
  const [canShowPill, setCanShowPill] = useState(false);
  const [visible, setVisible] = useState(false);
  // Bumped whenever the app is left, so the settle timer restarts on return.
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'background') return;
      setHidden(false);
      setVisible(false);
      setCanShowPill(false);
      setVisit((value) => value + 1);
    });
    return () => subscription.remove();
  }, []);

  // Never show the pill over the JS splash / update gate. Wait until the app has
  // reached usable UI, then give the user a few seconds to settle in.
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;

    const checkReady = () => {
      if (!alive || !navigationRef.isReady() || timer) return;
      const route = navigationRef.getCurrentRoute();
      if (!route || route.name === 'Splash' || route.name === 'Update') return;
      unsubscribe?.();
      timer = setTimeout(() => {
        if (alive) setCanShowPill(true);
      }, PILL_DELAY_MS);
    };

    checkReady();
    unsubscribe = navigationRef.addListener('state', checkReady);
    return () => {
      alive = false;
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, [visit]);

  const dismissPill = useCallback(() => {
    // Session only — reopening the app shows the pill again.
    setHidden(true);
  }, []);

  const closeAd = useCallback(() => {
    setVisible(false);
  }, []);

  const { canClose, secondsLeft, startCountdown } = useAdCountdown(
    CLOSE_DELAY_MS,
    AUTO_CLOSE_MS,
    closeAd
  );

  const openAd = useCallback(() => {
    startCountdown();
    setVisible(true);
  }, [startCountdown]);

  useEffect(() => {
    if (!visible) return;
    const onBack = () => {
      if (!canClose) return true;
      closeAd();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => subscription.remove();
  }, [visible, canClose, closeAd]);

  return (
    <>
      {!hidden && canShowPill && (
        <View style={[styles.pillWrap, { bottom: tabBarHeight + 12 }]}>
          <TouchableOpacity
            style={styles.pill}
            onPress={openAd}
            activeOpacity={0.9}
            accessibilityLabel="Support ZyniVerse"
          >
            <Text style={styles.pillIcon}>💜</Text>
            <Text style={styles.pillText}>Support</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.pillClose}
            onPress={dismissPill}
            hitSlop={8}
            accessibilityLabel="Dismiss support button"
          >
            <Text style={styles.pillCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal
        transparent
        animationType="fade"
        visible={visible}
        onRequestClose={() => canClose && closeAd()}
      >
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.label}>SUPPORT ZYNIVERSE</Text>
              <TouchableOpacity
                onPress={closeAd}
                disabled={!canClose}
                style={[styles.close, !canClose && styles.closeDisabled]}
                accessibilityLabel="Close advertisement"
              >
                <Text style={styles.closeText}>{canClose ? '✕' : '…'}</Text>
              </TouchableOpacity>
            </View>
            <AdBanner
              placement="support"
              size="medium"
              lazy={false}
              onFailure={closeAd}
            />
            <TouchableOpacity
              onPress={closeAd}
              disabled={!canClose}
              style={[styles.continueButton, !canClose && styles.continueDisabled]}
            >
              <Text style={styles.continueText}>
                {canClose ? 'Thanks for supporting! ✨' : `Please wait ${secondsLeft}s`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pillWrap: {
    position: 'absolute',
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 40,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: '#1b1030',
    borderWidth: 1,
    borderColor: '#a855f766',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  pillIcon: { fontSize: 14 },
  pillText: { color: '#f5d0fe', fontSize: 11, fontWeight: '900', letterSpacing: 0.4 },
  pillClose: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10101acc',
    borderWidth: 1,
    borderColor: '#ffffff22',
  },
  pillCloseText: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 4, 12, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    backgroundColor: '#10101a',
    borderWidth: 1,
    borderColor: '#2a2a3a',
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: '#c084fc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#23233a',
  },
  closeDisabled: { opacity: 0.45 },
  closeText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  continueButton: {
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#a855f7',
  },
  continueDisabled: { backgroundColor: '#2d2d44' },
  continueText: { color: '#fff', fontWeight: '900', fontSize: 13 },
});
