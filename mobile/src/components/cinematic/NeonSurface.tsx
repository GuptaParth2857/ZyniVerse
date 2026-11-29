import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { alpha, glass, lift, radius, neon } from '../../theme/cinematic';

interface Props {
  children?: React.ReactNode;
  /** Neon colour for the hairline border and top glow. */
  tint?: string;
  /** Make the border/glow louder (selected / featured cards). */
  active?: boolean;
  /** Show the thin gradient-like top highlight line. */
  highlight?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The basic "premium card" surface used across the redesign. A translucent
 * glass fill, a hairline neon border and a soft shadow replace the old flat
 * `#1a1a2e` rectangles.
 */
export default function NeonSurface({
  children,
  tint = neon.violet,
  active = false,
  highlight = true,
  style,
}: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.surface,
        glass(colors, tint, active ? 0.94 : 0.82),
        active ? styles.active : null,
        lift(tint, active ? 0.32 : 0.22, active ? 14 : 8),
        style,
      ]}
    >
      {highlight ? (
        <View
          pointerEvents="none"
          style={[styles.highlight, { backgroundColor: alpha(tint, active ? 0.85 : 0.5) }]}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  active: {
    borderWidth: 1.4,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: radius.card,
    right: radius.card,
    height: 1,
  },
});
