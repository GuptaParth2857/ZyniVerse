import { colors, spacing, borderRadius } from './index';

/**
 * Cinematic neon design language.
 *
 * These tokens are the single source of truth for the app-wide redesign. They
 * are deliberately framework-free (plain numbers/strings) so every screen and
 * primitive can read the same rhythm, depth and palette without inventing its
 * own "one-off card" style.
 */

/** Signature neon palette. Kept static so it stays consistent across skins. */
export const neon = {
  cyan: '#22d3ee',
  blue: '#60a5fa',
  violet: '#a855f7',
  indigo: '#818cf8',
  magenta: '#f472b6',
  rose: '#fb7185',
  amber: '#fbbf24',
  green: '#34d399',
} as const;

/** Motion rhythm. All entrances stay under half a second; ambient loops are slow. */
export const motion = {
  instant: 0,
  quick: 200,
  base: 340,
  slow: 520,
  ambient: 7200,
  stagger: 55,
} as const;

/** Convert a hex colour to 8-digit hex with the given alpha. */
export function alpha(hex: string, opacity: number): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const a = Math.max(0, Math.min(1, opacity));
  return `#${full}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
}

/** Spacing scale used by cinematic layouts (a touch roomier than the legacy one). */
export const space = {
  hair: 2,
  tight: 6,
  cozy: 12,
  comfortable: 20,
  section: 28,
  stage: 40,
} as const;

/** Elevated radii — softer corners read as more premium than the old 10px cards. */
export const radius = {
  chip: borderRadius.full,
  card: 18,
  panel: 22,
  stage: 28,
} as const;

/** Theme-aware glass surface helper. Call at render time so seasonal skins apply. */
export function glass(
  themeColors: { surface: string; border: string },
  tint: string = neon.violet,
  strength = 0.86
) {
  return {
    backgroundColor: alpha(themeColors.surface, strength),
    borderColor: alpha(tint, 0.34),
    borderWidth: 1,
    borderRadius: radius.card,
  };
}

/** Soft neon halo used behind hero art and active selectors. */
export function halo(tint: string, opacity = 0.18) {
  return {
    backgroundColor: alpha(tint, opacity),
    borderRadius: 9999,
  };
}

/** Shadow that reads as "floating above the page" rather than a hard border. */
export function lift(tint = '#000000', opacity = 0.45, height = 12) {
  return {
    shadowColor: tint,
    shadowOffset: { width: 0, height },
    shadowOpacity: opacity,
    shadowRadius: height + 4,
    elevation: Math.min(24, height),
  };
}

/** The three accent colours used by the theme, in priority order. */
export function themeAccents(themeColors: { primary: string; secondary: string; accent: string }) {
  return [themeColors.primary, themeColors.accent, themeColors.secondary].filter(Boolean) as string[];
}

export { colors, spacing, borderRadius };
