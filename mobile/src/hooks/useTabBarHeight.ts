import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * One source of truth for the bottom tab bar footprint.
 *
 * Screens and floating overlays must reserve this much space or their last
 * row can sit under the tab bar / Android system navigation on devices where
 * the reported inset is small (3-button navigation, some OEM skins).
 */
export function useTabBarMetrics() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width < 360;
  const bottomInset = Math.max(insets.bottom, 8);
  const tabBarHeight = (compact ? 56 : 60) + bottomInset;
  return { compact, bottomInset, tabBarHeight };
}
