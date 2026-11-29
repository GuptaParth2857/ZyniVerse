import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { alpha, neon, radius, space } from '../theme/cinematic';

interface Props {
  title: string;
  subtitle?: string;
  emoji?: string;
  right?: React.ReactNode;
  accent?: string;
}

/**
 * Shared cinematic header. Every screen that uses it gets the same glass
 * surface, neon back affordance and ambient top light, so 37+ screens upgrade
 * together instead of drifting into individual "generated card" looks.
 */
export default function ScreenHeader({ title, subtitle, emoji, right, accent }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { colors, isLaunch } = useTheme();
  const tint = accent || (isLaunch ? neon.cyan : colors.primary || neon.violet);

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingTop: insets.top + space.cozy,
          backgroundColor: alpha(colors.background, 0.96),
          borderBottomColor: alpha(tint, 0.16),
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.ambient, { backgroundColor: alpha(tint, 0.1) }]}
      />
      <View style={styles.row}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              borderColor: alpha(tint, 0.34),
              backgroundColor: alpha(colors.surface, 0.92),
            },
          ]}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={19} color={tint} />
        </TouchableOpacity>

        <View style={styles.titleWrap}>
          {!!emoji && (
            <View style={[styles.emojiBadge, { backgroundColor: alpha(tint, 0.16) }]}>
              <Text style={styles.emoji}>{emoji}</Text>
            </View>
          )}
          <View style={styles.copy}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {!!subtitle && (
              <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.rightSlot}>{right}</View>
      </View>
      <View style={styles.accentTrack}>
        <View style={[styles.accentLine, { backgroundColor: tint }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: space.comfortable,
    paddingBottom: space.cozy,
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  ambient: {
    position: 'absolute',
    top: -54,
    left: -40,
    width: 180,
    height: 130,
    borderRadius: 90,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.cozy,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emojiBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 17 },
  copy: { flex: 1 },
  title: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  rightSlot: {
    minWidth: 34,
    alignItems: 'flex-end',
  },
  accentTrack: {
    height: 2,
    marginTop: space.cozy,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  accentLine: {
    height: 2,
    width: 64,
    borderRadius: 1,
  },
});
