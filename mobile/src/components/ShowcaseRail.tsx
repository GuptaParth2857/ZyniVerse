import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spacing, borderRadius } from '../theme';
import { Anime } from '../types';
import {
  animePoster,
  animeTitle,
  formatScore,
  getScoreColor,
  formatCount,
} from '../utils/helpers';

export type RailVariant = 'trending' | 'popular' | 'seasonal' | 'topRated' | 'upcoming';

interface VariantMeta {
  accent: string;
  accentAlt: string;
  eyebrow: string;
  emoji: string;
  width: number;
}

const TREND_RANK_COLORS = ['#ffd166', '#d8e0ea', '#e6a06a'];
const TREND_GAP = 10;

const VARIANTS: Record<RailVariant, VariantMeta> = {
  trending: { accent: '#ff2d78', accentAlt: '#22d3ee', eyebrow: 'HOT RIGHT NOW', emoji: '🔥', width: 132 },
  popular: { accent: '#c084fc', accentAlt: '#22d3ee', eyebrow: 'FAN FAVOURITES', emoji: '💜', width: 132 },
  seasonal: { accent: '#22d3ee', accentAlt: '#f472b6', eyebrow: 'AIRING THIS COUR', emoji: '🌸', width: 132 },
  topRated: { accent: '#fbbf24', accentAlt: '#f59e0b', eyebrow: 'HALL OF FAME', emoji: '🏆', width: 132 },
  upcoming: { accent: '#818cf8', accentAlt: '#22d3ee', eyebrow: 'COMING SOON', emoji: '🚀', width: 132 },
};

/** Each rail borrows a different motion rhythm from the website decks. */
const MOTION: Record<RailVariant, { stagger: number; beam: number; autoplay: number; framed: boolean }> = {
  trending: { stagger: 55, beam: 11000, autoplay: 4000, framed: true },
  popular: { stagger: 60, beam: 8600, autoplay: 3600, framed: true },
  seasonal: { stagger: 55, beam: 9800, autoplay: 5000, framed: true },
  topRated: { stagger: 70, beam: 12000, autoplay: 4600, framed: true },
  upcoming: { stagger: 50, beam: 10500, autoplay: 4200, framed: true },
};

/** Seasonal tint/emoji that follows the calendar (independent of festival themes). */
function seasonMeta(): { accent: string; emoji: string } {
  const m = new Date().getMonth();
  if (m === 11 || m <= 1) return { accent: '#22d3ee', emoji: '❄️' }; // winter
  if (m <= 4) return { accent: '#e879f9', emoji: '🌸' }; // spring
  if (m <= 7) return { accent: '#fbbf24', emoji: '☀️' }; // summer
  return { accent: '#a78bfa', emoji: '🍁' }; // autumn
}

function daysUntil(date?: { year?: number | null; month?: number | null; day?: number | null } | null) {
  if (!date?.year || !date?.month || !date?.day) return null;
  const target = Date.UTC(date.year, date.month - 1, date.day);
  const now = Date.now();
  const diff = Math.ceil((target - now) / 86400000);
  return Number.isFinite(diff) ? diff : null;
}

function countdownLabel(anime: Anime): string | null {
  const next = anime.nextAiringEpisode;
  if (next?.airingAt) {
    const secs = next.airingAt * 1000 - Date.now();
    if (secs <= 0) return 'AIRING NOW';
    const hours = Math.floor(secs / 3600000);
    if (hours < 24) return `EP ${next.episode} IN ${Math.max(1, hours)}H`;
    return `EP ${next.episode} IN ${Math.floor(hours / 24)}D`;
  }
  const days = daysUntil(anime.startDate);
  if (days === null) return 'DATE TBA';
  if (days <= 0) return 'OUT NOW';
  if (days === 1) return 'TOMORROW';
  if (days < 30) return `IN ${days} DAYS`;
  return `IN ${Math.round(days / 30)} MONTHS`;
}

function airingProgress(anime: Anime): number {
  if (!anime.episodes) return 0;
  const next = anime.nextAiringEpisode?.episode;
  const aired = next ? next - 1 : anime.status === 'FINISHED' ? anime.episodes : 0;
  return Math.min(1, Math.max(0, aired / anime.episodes));
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

function RailCard({
  anime,
  index,
  variant,
  accent,
  accentAlt,
  width,
}: {
  anime: Anime;
  index: number;
  variant: RailVariant;
  accent: string;
  accentAlt: string;
  width: number;
}) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const isTrending = variant === 'trending';
  const cardAccent = isTrending ? anime.coverImage?.color || accent : accent;
  const title = animeTitle(anime);
  const image = animePoster(anime);
  const score = anime.averageScore;

  const [imgError, setImgError] = useState(false);
  const reducedMotion = useReducedMotion();
  const enter = useRef(new Animated.Value(0)).current;
  const imgOpacity = useRef(new Animated.Value(0)).current;
  // Trending cards idle un-pressed; touch plays the website's hover fan-out.
  const press = useRef(new Animated.Value(isTrending ? 0 : 1)).current;
  const sheen = useRef(new Animated.Value(0)).current;
  const meter = useRef(new Animated.Value(0)).current;
  const badge = useRef(new Animated.Value(0)).current;

  const meterTarget =
    variant === 'seasonal'
      ? airingProgress(anime)
      : variant === 'topRated'
        ? Math.min(1, (score || 0) / 100)
        : variant === 'trending'
          ? Math.min(1, Math.max(0.08, 1 - index * 0.08))
          : 0;
  const sheenX = sheen.interpolate({ inputRange: [0, 1], outputRange: [-width, width] });
  const sheenOpacity = sheen.interpolate({
    inputRange: [0, 0.12, 0.55, 0.88, 1],
    outputRange: [0, 0.7, 0.7, 0, 0],
  });
  const meterWidth = meter.interpolate({ inputRange: [0, 1], outputRange: [0, width - 14] });
  const badgeOpacity = badge.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.78, 1, 0.78] });

  useEffect(() => {
    if (reducedMotion) {
      enter.setValue(1);
      meter.setValue(meterTarget);
      sheen.setValue(0);
      badge.setValue(0);
      return;
    }
    Animated.timing(enter, {
      toValue: 1,
      duration: isTrending ? 600 : 500,
      delay: Math.min(index, 7) * MOTION[variant].stagger,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();

    const loops: Animated.CompositeAnimation[] = [];
    if (meterTarget > 0 && !isTrending) {
      Animated.timing(meter, {
        toValue: meterTarget,
        duration: 720,
        delay: 180 + Math.min(index, 7) * MOTION[variant].stagger,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        // meterWidth animates `width`, which the native driver cannot handle.
        useNativeDriver: false,
      }).start();
    }
    if (variant === 'popular' || variant === 'topRated') {
      loops.push(
        Animated.loop(
          Animated.timing(sheen, {
            toValue: 1,
            duration: variant === 'topRated' ? 7600 : 5200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          })
        )
      );
    }
    if (variant === 'popular' || variant === 'seasonal' || variant === 'upcoming') {
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(badge, { toValue: 1, duration: variant === 'seasonal' ? 1400 : 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            Animated.timing(badge, { toValue: 0, duration: variant === 'seasonal' ? 1400 : 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          ])
        )
      );
    }
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [badge, enter, index, isTrending, meter, meterTarget, reducedMotion, sheen, variant]);

  const pressScale = press.interpolate({ inputRange: [0, 1], outputRange: [isTrending ? 1 : 0.955, 1] });
  const trendLift = press.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const trendZoom = press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  // Website card::before/after: translate(-5px, 5px) rotate(-3deg) -> (-9, 9) rotate(-5deg).
  const frameShiftAX = press.interpolate({ inputRange: [0, 1], outputRange: [-5, -9] });
  const frameShiftAY = press.interpolate({ inputRange: [0, 1], outputRange: [5, 9] });
  const frameShiftBX = press.interpolate({ inputRange: [0, 1], outputRange: [5, 9] });
  const frameShiftBY = press.interpolate({ inputRange: [0, 1], outputRange: [5, 9] });
  const frameRotateA = press.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '-5deg'] });
  const frameRotateB = press.interpolate({ inputRange: [0, 1], outputRange: ['3deg', '5deg'] });
  const frameOpacityA = press.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.7] });
  const frameOpacityB = press.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.55] });

  return (
    <Animated.View
      style={{
        width,
        opacity: enter,
        transform: [
          { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [isTrending ? 16 : 26, 0] }) },
          { scale: Animated.multiply(enter.interpolate({ inputRange: [0, 1], outputRange: [isTrending ? 0.96 : 0.94, 1] }), pressScale) },
        ],
      }}
    >
      <TouchableOpacity
          activeOpacity={1}
          onPressIn={() =>
            Animated.spring(press, {
              toValue: isTrending ? 1 : 0,
              speed: 40,
              bounciness: 0,
              useNativeDriver: true,
            }).start()
          }
          onPressOut={() =>
            Animated.spring(press, {
              toValue: isTrending ? 0 : 1,
              speed: 24,
              bounciness: isTrending ? 0 : 6,
              useNativeDriver: true,
            }).start()
          }
          onPress={() => navigation.navigate('AnimeDetail', { id: anime.id, title })}
        >
          <View style={styles.cardStage}>
            {/* Website-style stacked accent frames behind the poster. */}
            {isTrending && !reducedMotion ? (
              <>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stackFrame,
                    {
                      borderColor: `${cardAccent}55`,
                      backgroundColor: `${cardAccent}30`,
                      opacity: frameOpacityA,
                      transform: [
                        { translateX: frameShiftAX },
                        { translateY: frameShiftAY },
                        { rotate: frameRotateA },
                      ],
                    },
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stackFrame,
                    {
                      borderColor: `${cardAccent}44`,
                      backgroundColor: `${cardAccent}24`,
                      opacity: frameOpacityB,
                      transform: [
                        { translateX: frameShiftBX },
                        { translateY: frameShiftBY },
                        { rotate: frameRotateB },
                      ],
                    },
                  ]}
                />
              </>
            ) : null}

            <Animated.View
              style={[
                styles.poster,
                {
                  height: width * 1.46,
                  backgroundColor: colors.surface,
                  borderColor: `${cardAccent}${isTrending ? '66' : '44'}`,
                  transform: isTrending && !reducedMotion ? [{ translateY: trendLift }] : undefined,
                },
              ]}
            >
              {image && !imgError ? (
                <Animated.Image
                  source={{ uri: image }}
                  style={[
                    styles.posterImage,
                    { opacity: imgOpacity },
                    isTrending && !reducedMotion ? { transform: [{ scale: trendZoom }] } : null,
                  ]}
                  resizeMode="cover"
                  onLoad={() => {
                    if (reducedMotion) {
                      imgOpacity.setValue(1);
                      return;
                    }
                    Animated.timing(imgOpacity, {
                      toValue: 1,
                      duration: 300,
                      easing: Easing.out(Easing.quad),
                      useNativeDriver: true,
                    }).start();
                  }}
                  onError={() => setImgError(true)}
                />
              ) : (
                <View style={[styles.posterFallback, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={{ fontSize: 22, color: colors.textDim }}>?</Text>
                </View>
              )}

              {/* Soft accent wash only — no black hover strip at the bottom. */}
              <View
                pointerEvents="none"
                style={[
                  styles.scrim,
                  {
                    height: isTrending ? '32%' : '28%',
                    backgroundColor: cardAccent,
                    opacity: 0.08,
                  },
                ]}
              />

              {/* Moving light sweep for the ranked decks. */}
              {(variant === 'popular' || variant === 'topRated') && !reducedMotion ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.sheen,
                    {
                      backgroundColor: variant === 'topRated' ? '#fde68a' : '#e9d5ff',
                      opacity: sheenOpacity,
                      transform: [{ translateX: sheenX }, { skewX: '18deg' }],
                    },
                  ]}
                />
              ) : null}

              {isTrending ? (
                <>
                  <View style={[styles.flameBadge, { borderColor: `${cardAccent}88` }]}>
                    <Text style={styles.flameText}>🔥</Text>
                  </View>
                  <View
                    style={[
                      styles.trendRankBadge,
                      {
                        borderColor: `${TREND_RANK_COLORS[index] || cardAccent}88`,
                        backgroundColor: index < 3 ? `${TREND_RANK_COLORS[index]}2e` : 'rgba(5,5,10,0.86)',
                      },
                    ]}
                  >
                    <Text style={[styles.rankText, { color: TREND_RANK_COLORS[index] || cardAccent }]}>
                      {index < 3 ? '★ ' : ''}#{String(index + 1).padStart(2, '0')}
                    </Text>
                  </View>
                </>
              ) : null}
              {variant === 'popular' && (
                <Animated.View
                  style={[
                    styles.rankBadge,
                    { backgroundColor: accent, opacity: badgeOpacity, borderColor: `${accent}88` },
                  ]}
                >
                  <Text style={styles.rankText}>#{String(index + 1).padStart(2, '0')}</Text>
                </Animated.View>
              )}
              {variant === 'topRated' && (
                <View style={[styles.rankBadge, { backgroundColor: 'rgba(10,10,15,0.72)', borderColor: `${accent}88` }]}>
                  <Text style={[styles.rankText, { color: accent }]}>🏅 #{String(index + 1).padStart(2, '0')}</Text>
                </View>
              )}
              {variant === 'seasonal' && anime.status === 'RELEASING' && (
                <View style={[styles.livePill, { backgroundColor: '#ef4444' }]}>
                  <Animated.View style={[styles.liveDot, { opacity: badgeOpacity }]} />
                  <Text style={styles.livePillText}>NOW</Text>
                </View>
              )}
              {variant === 'upcoming' && (
                <View style={[styles.rankBadge, { backgroundColor: 'rgba(10,10,15,0.75)', borderColor: `${accent}88` }]}>
                  <Text style={[styles.rankText, { color: accent }]}>SOON</Text>
                </View>
              )}

              {/* Top-right score is replaced by a bottom meta pill in trending cards. */}
              {score && !isTrending ? (
                <View style={[styles.scorePill, { backgroundColor: getScoreColor(score) }]}>
                  <Text style={styles.scoreText}>{formatScore(score)}</Text>
                </View>
              ) : null}

              {/* Bottom overlay, per variant */}
              <View style={[styles.bottomOverlay, isTrending ? styles.trendingOverlay : null]}>
                {variant === 'popular' && (
                  <View style={styles.heatRow}>
                    {[0, 1, 2, 3, 4].map((i) => {
                      const pop = anime.popularity || 0;
                      const filled = pop > 0 && i <= Math.min(4, Math.floor(Math.log10(pop + 1) * 1.15) - 1);
                      return (
                        <View
                          key={i}
                          style={[
                            styles.heatBar,
                            {
                              height: 5 + i * 2,
                              backgroundColor: filled ? accent : `${accent}33`,
                            },
                          ]}
                        />
                      );
                    })}
                    <Text style={[styles.heatText, { color: accent }]}>
                      {formatCount(anime.popularity)} fans
                    </Text>
                  </View>
                )}

                {variant === 'topRated' && (
                  <View>
                    <View style={[styles.meterTrack, { backgroundColor: `${accent}33` }]}>
                      <Animated.View style={[styles.meterFill, { width: meterWidth, backgroundColor: accent }]} />
                    </View>
                    <Text style={[styles.overlayCaption, { color: accent }]}>
                      {score ? `${(score / 10).toFixed(2)} / 10` : 'NO SCORE'}
                    </Text>
                  </View>
                )}

                {variant === 'seasonal' && (
                  <View>
                    <View style={[styles.meterTrack, { backgroundColor: `${accent}33` }]}>
                      <Animated.View style={[styles.meterFill, { width: meterWidth, backgroundColor: accent }]} />
                    </View>
                    <Text style={[styles.overlayCaption, { color: accent }]} numberOfLines={1}>
                      {anime.episodes
                        ? `EP ${Math.max(0, (anime.nextAiringEpisode?.episode || anime.episodes + 1) - 1)} / ${anime.episodes}`
                        : 'AIRING'}
                    </Text>
                  </View>
                )}

                {variant === 'upcoming' && (
                  <Animated.View
                    style={[
                      styles.countdownPill,
                      {
                        borderColor: `${accent}66`,
                        backgroundColor: 'rgba(10,10,15,0.6)',
                        opacity: badgeOpacity,
                      },
                    ]}
                  >
                    <Text style={[styles.countdownText, { color: accent }]} numberOfLines={1}>
                      ⏳ {countdownLabel(anime)}
                    </Text>
                  </Animated.View>
                )}

                {isTrending && (
                  <View style={styles.trendingCopy}>
                    <Text style={styles.overlayTitle} numberOfLines={2}>
                      {title}
                    </Text>
                    <View style={styles.metaPillRow}>
                      {score ? (
                        <View
                          style={[
                            styles.metaPill,
                            { borderColor: `${accentAlt}66`, backgroundColor: `${accentAlt}22` },
                          ]}
                        >
                          <Text style={[styles.metaPillText, { color: accentAlt }]}>★ {formatScore(score)}</Text>
                        </View>
                      ) : null}
                      {anime.episodes ? (
                        <View
                          style={[
                            styles.metaPill,
                            { borderColor: `${cardAccent}55`, backgroundColor: `${cardAccent}20` },
                          ]}
                        >
                          <Text style={[styles.metaPillText, { color: colors.textDim }]}>{anime.episodes} ep</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                )}
              </View>
            </Animated.View>
          </View>

          {variant !== 'trending' ? (
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {title}
            </Text>
          ) : null}
          {variant !== 'trending' ? (
            <Text style={[styles.meta, { color: colors.textDim }]} numberOfLines={1}>
              {[
                anime.format,
                anime.episodes ? `${anime.episodes} eps` : null,
                anime.seasonYear,
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          ) : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Rail                                                                */
/* ------------------------------------------------------------------ */

interface Props {
  title: string;
  anime: Anime[];
  variant: RailVariant;
  subtitle?: string;
  onSeeAll?: () => void;
  /** Override the automatic accent (used by seasonal festival skins). */
  accent?: string;
}

export default function ShowcaseRail({ title, anime, variant, subtitle, onSeeAll, accent }: Props) {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const meta = VARIANTS[variant];
  const isTrending = variant === 'trending';
  const seasonal = seasonMeta();
  const tint = accent || (variant === 'seasonal' ? seasonal.accent : meta.accent);
  const tintAlt = meta.accentAlt;
  const cardWidth = Math.max(118, Math.min(148, Math.round((windowWidth - 56) / 2.2)));
  const railGap = isTrending ? TREND_GAP : 10;
  const step = cardWidth + railGap;
  const header = useRef(new Animated.Value(0)).current;
  const headEyebrow = useRef(new Animated.Value(0)).current;
  const headTitle = useRef(new Animated.Value(0)).current;
  const headSubtitle = useRef(new Animated.Value(0)).current;
  const headSeeAll = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;
  const beam = useRef(new Animated.Value(0)).current;
  const dot = useRef(new Animated.Value(0)).current;
  const blobA = useRef(new Animated.Value(0)).current;
  const blobB = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);
  const autoPage = useRef(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [paused, setPaused] = useState(false);

  const beamWidth = Math.max(80, windowWidth * 0.26);
  const beamX = beam.interpolate({ inputRange: [0, 1], outputRange: [-beamWidth, windowWidth * 1.2] });
  const beamOpacity = beam.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 1, 1, 0],
  });
  const dotScale = dot.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1.2, 0.8] });
  const blobAX = blobA.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -20, 0] });
  const blobAY = blobA.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 16, 0] });
  const blobBX = blobB.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 20, 0] });
  const blobBY = blobB.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -16, 0] });
  const headStyle = (value: Animated.Value) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  });

  useEffect(() => {
    const headValues = [headEyebrow, headTitle, headSubtitle, headSeeAll];
    if (reducedMotion) {
      header.setValue(1);
      headValues.forEach((value) => value.setValue(1));
      shimmer.setValue(0);
      beam.setValue(0);
      dot.setValue(0);
      blobA.setValue(0);
      blobB.setValue(0);
      return;
    }

    if (isTrending) {
      // Website "Trending Now" header staggers eyebrow/title/subtitle/link.
      header.setValue(1);
      headValues.forEach((value, i) =>
        Animated.timing(value, {
          toValue: 1,
          duration: i === 1 || i === 2 ? 650 : 600,
          delay: i * 60,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }).start()
      );
    } else {
      headValues.forEach((value) => value.setValue(1));
      Animated.timing(header, {
        toValue: 1,
        duration: 500,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }).start();
    }

    const loops: Animated.CompositeAnimation[] = [];
    loops.push(
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmer, { toValue: 1, duration: 5500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(shimmer, { toValue: 0, duration: 5500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      )
    );
    loops.push(
      Animated.loop(
        Animated.timing(beam, {
          toValue: 1,
          duration: MOTION[variant].beam,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        })
      )
    );
    const dotHalf = variant === 'seasonal' ? 1400 : variant === 'popular' ? 900 : 1000;
    loops.push(
      Animated.loop(
        Animated.sequence([
          Animated.timing(dot, { toValue: 1, duration: dotHalf, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: dotHalf, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      )
    );
    if (isTrending) {
      [blobA, blobB].forEach((value, i) =>
        loops.push(
          Animated.loop(
            Animated.sequence([
              Animated.timing(value, { toValue: 1, duration: i === 0 ? 7000 : 8000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
              Animated.timing(value, { toValue: 0, duration: i === 0 ? 7000 : 8000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            ])
          )
        )
      );
    }
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [beam, blobA, blobB, dot, headEyebrow, headSeeAll, headSubtitle, headTitle, header, isTrending, reducedMotion, shimmer, variant]);

  useEffect(() => {
    if (reducedMotion || paused || !anime || anime.length < 2) return;
    const timer = setInterval(() => {
      if (isTrending && autoPage.current >= anime.length - 1) {
        autoPage.current = 0;
      } else {
        autoPage.current = (autoPage.current + 1) % anime.length;
      }
      scrollRef.current?.scrollTo({ x: autoPage.current * step, animated: true });
    }, MOTION[variant].autoplay);
    return () => clearInterval(timer);
  }, [anime, isTrending, paused, reducedMotion, step, variant]);

  useEffect(
    () => () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    },
    []
  );

  const pauseForTouch = () => {
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), 8000);
  };

  if (!anime || anime.length === 0) return null;

  return (
    <Animated.View
      style={[
        styles.rail,
        MOTION[variant].framed ? styles.framedRail : null,
        {
          opacity: header,
          backgroundColor: MOTION[variant].framed ? colors.surface : 'transparent',
          borderColor: `${tint}33`,
          transform: [{ translateY: header.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
        },
      ]}
    >
      {MOTION[variant].framed ? (
        <View
          pointerEvents="none"
          style={[styles.railHalo, { backgroundColor: `${tint}12`, top: -90 }]}
        />
      ) : null}
      {isTrending && !reducedMotion ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glowBlob,
              {
                backgroundColor: tint,
                opacity: 0.08,
                transform: [{ translateX: blobAX }, { translateY: blobAY }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glowBlobAlt,
              {
                backgroundColor: '#ff6b35',
                opacity: 0.09,
                transform: [{ translateX: blobBX }, { translateY: blobBY }],
              },
            ]}
          />
        </>
      ) : null}
      {reducedMotion ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.railBeam,
            {
              width: beamWidth,
              backgroundColor: tint,
              opacity: beamOpacity,
              transform: [{ translateX: beamX }],
            },
          ]}
        >
          {isTrending ? <View style={[styles.beamCore, { backgroundColor: tintAlt }]} /> : null}
        </Animated.View>
      )}

      <View style={styles.header}>
        <View style={[styles.accentBar, { backgroundColor: tint }]}>
          <Animated.View
            style={[
              styles.accentBarGlow,
              {
                backgroundColor: tintAlt,
                opacity: shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.65] }),
              },
            ]}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Animated.View style={isTrending ? headStyle(headEyebrow) : undefined}>
            <View
              style={[
                styles.eyebrowRow,
                isTrending ? styles.eyebrowPill : null,
                isTrending ? { borderColor: `${tint}55`, backgroundColor: `${tint}14` } : null,
              ]}
            >
              {reducedMotion ? null : (
                <Animated.View
                  style={[
                    styles.eyebrowDot,
                    { backgroundColor: tint, opacity: dot, transform: [{ scale: dotScale }] },
                  ]}
                />
              )}
              <Text style={[styles.eyebrow, { color: tint }]}>
                {variant === 'seasonal' ? seasonal.emoji : meta.emoji} {meta.eyebrow}
              </Text>
            </View>
          </Animated.View>
          <Animated.View style={isTrending ? headStyle(headTitle) : undefined}>
            <Text style={[styles.railTitle, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {isTrending ? (
              <View style={styles.titleRule}>
                <View style={[styles.titleRuleHalf, { backgroundColor: tint }]} />
                <View style={[styles.titleRuleHalf, { backgroundColor: tintAlt }]} />
              </View>
            ) : null}
          </Animated.View>
          {!!subtitle && (
            <Animated.View style={isTrending ? headStyle(headSubtitle) : undefined}>
              <Text style={[styles.railSubtitle, { color: colors.textDim }]} numberOfLines={1}>
                {subtitle}
              </Text>
            </Animated.View>
          )}
        </View>

        {onSeeAll && (
          <Animated.View style={isTrending ? headStyle(headSeeAll) : undefined}>
            <TouchableOpacity
              onPress={onSeeAll}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.seeAll,
                isTrending
                  ? { borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(10,10,15,0.45)' }
                  : { borderColor: `${tint}55`, backgroundColor: `${tint}14` },
              ]}
            >
              <Text style={[styles.seeAllText, { color: isTrending ? colors.textDim : tint }]}>See all</Text>
              <Text style={[styles.seeAllArrow, { color: tint }]}>→</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { gap: railGap }]}
        decelerationRate="fast"
        snapToInterval={step}
        snapToAlignment="start"
        onTouchStart={pauseForTouch}
        onTouchEnd={isTrending ? undefined : () => setPaused(false)}
        onTouchCancel={isTrending ? undefined : () => setPaused(false)}
        onMomentumScrollEnd={(event) => {
          autoPage.current = Math.round(event.nativeEvent.contentOffset.x / step);
        }}
      >
        {anime.map((item, i) => (
          <RailCard
            key={item.id}
            anime={item}
            index={i}
            variant={variant}
            accent={tint}
            accentAlt={tintAlt}
            width={cardWidth}
          />
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rail: {
    marginBottom: spacing.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  framedRail: {
    borderWidth: 1,
    borderRadius: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  railHalo: {
    position: 'absolute',
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  railBeam: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 1,
    borderRadius: 1,
  },
  beamCore: {
    height: 1,
    width: '50%',
    marginLeft: '30%',
  },
  glowBlob: {
    position: 'absolute',
    top: -110,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  glowBlobAlt: {
    position: 'absolute',
    bottom: -130,
    left: -95,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  accentBar: {
    width: 4,
    height: 34,
    borderRadius: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  accentBarGlow: {
    width: '100%',
    height: '55%',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  railTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginTop: 1,
  },
  titleRule: {
    flexDirection: 'row',
    width: 64,
    height: 2,
    borderRadius: 1,
    marginTop: 6,
    overflow: 'hidden',
  },
  titleRuleHalf: {
    flex: 1,
    height: 2,
  },
  railSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  seeAllText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  seeAllArrow: {
    fontSize: 11,
    fontWeight: '900',
  },
  scrollContent: {
    paddingHorizontal: spacing.md + 6,
    gap: 10,
    paddingTop: 4,
    paddingBottom: 12,
  },
  cardStage: {
    width: '100%',
    position: 'relative',
  },
  stackFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    borderWidth: 1,
  },
  poster: {
    width: '100%',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  posterFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheen: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    width: 34,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  rankBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rankBadgePlain: {
    backgroundColor: 'rgba(8,8,14,0.45)',
  },
  trendRankBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  flameBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(5,5,10,0.86)',
  },
  flameText: {
    fontSize: 12,
  },
  rankText: {
    color: '#0a0a0f',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  trendingOverlay: {
    left: 12,
    right: 12,
    bottom: 12,
  },
  trendingCopy: {
    gap: 8,
  },
  overlayTitle: {
    color: '#fff',
    fontSize: 12.5,
    fontWeight: '800',
    lineHeight: 16,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  metaPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  metaPill: {
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  metaPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  overlayMeta: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#e5e7eb',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  livePill: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  livePillText: {
    color: '#fff',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  scorePill: {
    position: 'absolute',
    top: 6,
    right: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  scoreText: {
    color: '#0a0a0f',
    fontSize: 10,
    fontWeight: '900',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 7,
    right: 7,
    bottom: 7,
  },
  heatRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  heatBar: {
    width: 6,
    borderRadius: 2,
  },
  heatText: {
    fontSize: 8.5,
    fontWeight: '800',
    marginLeft: 4,
    marginBottom: 1,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  meterTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  meterFill: {
    height: 3,
    borderRadius: 2,
  },
  overlayCaption: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  countdownPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  countdownText: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  title: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 7,
    lineHeight: 17,
  },
  meta: {
    fontSize: 10,
    marginTop: 2,
  },
});
