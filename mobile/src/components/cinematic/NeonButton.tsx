import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PressableScale from '../PressableScale';
import { alpha, lift, neon, radius } from '../../theme/cinematic';

interface Props {
  label: string;
  onPress?: () => void;
  tint?: string;
  variant?: 'solid' | 'ghost';
  compact?: boolean;
  accessibilityLabel?: string;
}

/** Gradient-feeling pill CTA built from layered translucent light. */
export default function NeonButton({
  label,
  onPress,
  tint = neon.cyan,
  variant = 'solid',
  compact = false,
  accessibilityLabel,
}: Props) {
  const solid = variant === 'solid';
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={accessibilityLabel || label}
      style={[
        styles.wrap,
        compact && styles.compact,
        solid
          ? { backgroundColor: alpha(tint, 0.2), borderColor: alpha(tint, 0.55) }
          : { backgroundColor: alpha('#ffffff', 0.05), borderColor: alpha('#ffffff', 0.2) },
        solid && lift(tint, 0.28, 8),
      ]}
    >
      <View pointerEvents="none" style={[styles.sheen, { backgroundColor: alpha(tint, solid ? 0.4 : 0.14) }]} />
      <Text style={[styles.label, { color: solid ? '#ffffff' : tint }]}>{label}</Text>
      <Text style={[styles.arrow, { color: solid ? '#ffffff' : tint }]}>→</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  compact: { paddingHorizontal: 13, paddingVertical: 7 },
  sheen: {
    position: 'absolute',
    top: 0,
    left: '18%',
    right: '18%',
    height: 1,
  },
  label: { fontSize: 12.5, fontWeight: '800', letterSpacing: 0.2 },
  arrow: { fontSize: 13, fontWeight: '900' },
});
