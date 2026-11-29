import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ImageBackground,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarMetrics } from '../hooks/useTabBarHeight';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { colors, themed, spacing, fontSize, borderRadius } from '../theme';
import { alpha, neon, radius, space, lift } from '../theme/cinematic';
import { api, getCurrentUser } from '../services/api';
import { checkForUpdate, getReadyUpdate, type UpdateRelease } from '../services/updater';
import { Anime, AnimeOfTheDay, User, WatchlistItem } from '../types';
import { animePoster, animeTitle, LIST_STATUS_LABEL } from '../utils/helpers';
import ShowcaseRail from '../components/ShowcaseRail';
import ErrorView from '../components/ErrorView';
import FadeInView from '../components/FadeInView';
import PressableScale from '../components/PressableScale';
import AdBanner from '../components/AdBanner';
import SafeImage from '../components/SafeImage';
import Snowfall from '../components/Snowfall';
import ChristmasBanner from '../components/ChristmasBanner';
import LaunchGlow from '../components/LaunchGlow';
import AmbientGlow from '../components/cinematic/AmbientGlow';
import NeonSurface from '../components/cinematic/NeonSurface';
import SectionHeading from '../components/cinematic/SectionHeading';
import NeonButton from '../components/cinematic/NeonButton';
import { useTheme } from '../hooks/useTheme';

type Shortcut = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  route: string;
  tint: string;
  params?: Record<string, string>;
};

/** Social moments come first — the app should feel alive on open. */
const SOCIAL_ITEMS: Shortcut[] = [
  { icon: 'sparkles', title: 'Stories', sub: 'Daily moments', route: 'Stories', tint: neon.magenta },
  { icon: 'megaphone', title: 'Broadcast', sub: 'Creator updates', route: 'Channels', tint: neon.amber },
  { icon: 'newspaper', title: 'Feed', sub: 'Hot takes', route: 'Feed', tint: neon.violet },
];

/** Kept reachable, but no longer a row of generic dashboard cards. */
const EXPLORE_ITEMS: Shortcut[] = [
  { icon: 'bookmark', title: 'Tracker', sub: 'Watchlist', route: 'Tracker', tint: neon.cyan },
  { icon: 'apps', title: 'All Features', sub: 'Everything', route: 'AllFeatures', tint: neon.indigo },
  { icon: 'cloud-download', title: 'Import', sub: 'Bring your list', route: 'ImportList', tint: neon.green },
];

type HomeCategory = 'forYou' | 'anime' | 'dub' | 'community' | 'tools';

/** Website-style categories: tap instead of scrolling one endless feed. */
const CATEGORY_ITEMS: {
  key: HomeCategory;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}[] = [
  { key: 'forYou', label: 'For You', icon: 'sparkles', tint: neon.violet },
  { key: 'anime', label: 'Anime', icon: 'film', tint: neon.cyan },
  { key: 'dub', label: 'Dub', icon: 'mic', tint: neon.amber },
  { key: 'community', label: 'Fandom', icon: 'people', tint: neon.magenta },
  { key: 'tools', label: 'Tools', icon: 'apps', tint: neon.indigo },
];

const DUB_SHORTCUTS: Shortcut[] = [
  { icon: 'mic', title: 'Dub Hub', sub: 'Hindi · Tamil · Telugu', route: 'HindiDub', tint: neon.amber },
  { icon: 'calendar', title: 'Dub Schedule', sub: 'Announced drops', route: 'DailyDubSchedule', tint: neon.cyan },
  { icon: 'radio', title: 'Live Dubs', sub: 'Now streaming', route: 'LiveDubs', tint: neon.magenta },
  { icon: 'tv', title: 'TV Guide', sub: 'Verified airings', route: 'TVGuide', tint: neon.blue },
];

const COMMUNITY_SHORTCUTS: Shortcut[] = [
  { icon: 'newspaper', title: 'Feed', sub: 'Hot takes', route: 'Feed', tint: neon.violet },
  { icon: 'chatbubbles', title: 'Forum', sub: 'Long discussions', route: 'Forum', tint: neon.cyan },
  { icon: 'megaphone', title: 'Broadcast', sub: 'Creator updates', route: 'Channels', tint: neon.amber },
  { icon: 'sparkles', title: 'Stories', sub: 'Daily moments', route: 'Stories', tint: neon.magenta },
  { icon: 'people', title: 'Communities', sub: 'Find your crew', route: 'CommunityHub', tint: neon.indigo },
  { icon: 'videocam', title: 'Watch Party', sub: 'Together, live', route: 'WatchParty', tint: neon.green },
];

const TOOL_SHORTCUTS: Shortcut[] = [
  { icon: 'bookmark', title: 'My Tracker', sub: 'Episode progress', route: 'Tracker', tint: neon.cyan },
  { icon: 'cloud-download', title: 'Import List', sub: 'AniList / MAL', route: 'ImportList', tint: neon.green },
  { icon: 'apps', title: 'All Features', sub: 'Every tool, grouped', route: 'AllFeatures', tint: neon.indigo },
  { icon: 'search', title: 'Explore', sub: 'Smart search', route: 'Search', tint: neon.blue },
  { icon: 'calendar', title: 'Schedule', sub: 'Airing calendar', route: 'Schedule', tint: neon.amber },
  { icon: 'settings', title: 'Settings', sub: 'Theme & preferences', route: 'Settings', tint: neon.magenta },
];

/** Category shortcuts — a short grid of tiles instead of one endless feed. */
function ShortcutGrid({
  eyebrow,
  title,
  items,
  accent,
  onPress,
}: {
  eyebrow: string;
  title: string;
  items: Shortcut[];
  accent: string;
  onPress: (item: Shortcut) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <SectionHeading eyebrow={eyebrow} title={title} tint={accent} />
      <View style={styles.shortcutGrid}>
        {items.map((item) => (
          <PressableScale
            key={item.title}
            onPress={() => onPress(item)}
            accessibilityLabel={`Open ${item.title}`}
            style={styles.shortcutTile}
          >
            <NeonSurface tint={item.tint} style={styles.shortcutSurface}>
              <View style={[styles.shortcutIcon, { backgroundColor: alpha(item.tint, 0.16) }]}>
                <Ionicons name={item.icon} size={18} color={item.tint} />
              </View>
              <Text style={[styles.shortcutTitle, { color: colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.shortcutSub, { color: colors.textDim }]} numberOfLines={2}>
                {item.sub}
              </Text>
            </NeonSurface>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { tabBarHeight } = useTabBarMetrics();
  const navigation = useNavigation<any>();
  const { width: screenWidth } = useWindowDimensions();
  const compactHeader = screenWidth < 380;
  const { colors, isLaunch, isChristmas, isLaunchSeason } = useTheme();
  const primaryColor = isLaunch ? neon.cyan : isChristmas ? neon.blue : colors.primary || neon.violet;

  const [trending, setTrending] = useState<Anime[]>([]);
  const [popular, setPopular] = useState<Anime[]>([]);
  const [seasonal, setSeasonal] = useState<Anime[]>([]);
  const [topRated, setTopRated] = useState<Anime[]>([]);
  const [upcoming, setUpcoming] = useState<Anime[]>([]);
  const [continueWatching, setContinueWatching] = useState<{ entry: WatchlistItem; anime: Anime }[]>([]);
  const [aotd, setAotd] = useState<AnimeOfTheDay | null>(null);

  const [category, setCategory] = useState<HomeCategory>('forYou');
  const [user, setUser] = useState<User | null>(null);
  const [unread, setUnread] = useState(0);
  const [updateRelease, setUpdateRelease] = useState<UpdateRelease | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      setError(null);
      if (!isRefresh) setLoading(true);

      const [trendingRes, popularRes, seasonalRes, topRes, upcomingRes, aotdRes] = await Promise.all([
        api.trending.get(12).catch(() => [] as Anime[]),
        api.popular.get(12).catch(() => [] as Anime[]),
        api.seasonal.get(12).catch(() => [] as Anime[]),
        api.topRated.get(12).catch(() => [] as Anime[]),
        api.upcoming.get(1, 12).then((p) => p.media).catch(() => [] as Anime[]),
        api.fun.animeOfTheDay().catch(() => null),
      ]);
      setTrending(trendingRes);
      setPopular(popularRes);
      setSeasonal(seasonalRes);
      setTopRated(topRes);
      setUpcoming(upcomingRes);
      setAotd(aotdRes);

      const current = await getCurrentUser();
      setUser(current);

      if (current) {
        const [watchlist, count] = await Promise.all([
          api.watchlist.get().catch(() => [] as WatchlistItem[]),
          api.notifications.unreadCount().catch(() => 0),
        ]);
        setUnread(count);

        const active = watchlist
          .filter((w) => w.status === 'CURRENT' || w.status === 'REWATCHING')
          .slice(0, 10);
        if (active.length > 0) {
          const media = await api.batch(active.map((w) => w.mediaId)).catch(() => [] as Anime[]);
          const byId = new Map(media.map((m) => [m.id, m]));
          setContinueWatching(
            active
              .filter((w) => byId.has(w.mediaId))
              .map((w) => ({ entry: w, anime: byId.get(w.mediaId)! }))
          );
        } else {
          setContinueWatching([]);
        }
      } else {
        setContinueWatching([]);
        setUnread(0);
      }
    } catch (e: any) {
      setError(e?.message || 'Could not load home feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      if (!loading) fetchData(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading])
  );

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const release = await checkForUpdate();
          if (!alive) return;
          setUpdateRelease(release);
          if (release?.updateAvailable) {
            const ready = await getReadyUpdate(release).catch(() => null);
            if (alive) setUpdateReady(!!ready);
          } else if (release?.rollback) {
            const ready = await getReadyUpdate(release).catch(() => null);
            if (alive) setUpdateReady(!!ready);
          } else {
            setUpdateReady(false);
          }
        } catch {
          // ignore update check failures on home
        }
      })();
      return () => { alive = false; };
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const openBrowse = (mode: string, title: string) =>
    navigation.navigate('Browse', { mode, title });

  const openShortcut = (item: Shortcut) => navigation.navigate(item.route, item.params);

  const featured = trending[0];
  const heroAccent = featured?.coverImage?.color || primaryColor;

  if (error && trending.length === 0) {
    return <ErrorView message={error} onRetry={() => fetchData()} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientGlow tint={heroAccent} tintAlt={primaryColor} intensity={1.1} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {/* Cinematic masthead */}
        <FadeInView delay={0} duration={520} offset={12}>
          <View style={[styles.header, { paddingTop: insets.top + space.cozy }]}>
            <View style={styles.brandCopy}>
              <Text style={[styles.eyebrow, { color: primaryColor }]}>YOUR ANIME UNIVERSE</Text>
              <Text style={[styles.brand, { fontSize: compactHeader ? fontSize.xl : fontSize.xxl }]}>
                ZyniVerse
              </Text>
              <Text style={[styles.greeting, { color: colors.textMuted }]}>
                {user ? `Hey, ${user.username}` : 'Track karo. Dub dhundo. Fandom se judo.'}
              </Text>
              {isChristmas && (
                <View style={styles.xmasLights} accessibilityLabel="Christmas lights">
                  {['#f472b6', '#7dd3fc', '#f8fafc', '#facc15', '#34d399'].map((light) => (
                    <View key={light} style={[styles.xmasBulb, { backgroundColor: light }]} />
                  ))}
                </View>
              )}
            </View>
            <View style={[styles.headerActions, { gap: compactHeader ? 4 : 6 }]}>
              <HeaderAction icon="chatbubbles" tint={primaryColor} label="Messages" onPress={() => navigation.navigate('Messages')} compact={compactHeader} />
              <HeaderAction icon="people" tint={neon.magenta} label="Watch Party" onPress={() => navigation.navigate('WatchParty')} compact={compactHeader} />
              <HeaderAction icon="search" tint={neon.blue} label="Search" onPress={() => navigation.navigate('Search')} compact={compactHeader} />
              <HeaderAction
                icon="notifications"
                tint={neon.amber}
                label="Notifications"
                onPress={() => navigation.navigate('Notifications')}
                compact={compactHeader}
                badge={unread}
              />
            </View>
          </View>
        </FadeInView>

        {/* Social pulse — top row, always visible */}
        <FadeInView delay={40} duration={480}>
          <View style={styles.pulseSection}>
            <View style={styles.pulseHead}>
              <Text style={[styles.pulseEyebrow, { color: neon.magenta }]}>LIVE FANDOM</Text>
              <Text style={[styles.pulseCaption, { color: colors.textDim }]}>Tap a story to step in</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pulseRail}
            >
              {SOCIAL_ITEMS.map((item) => (
                <PressableScale
                  key={item.title}
                  onPress={() => navigation.navigate(item.route)}
                  accessibilityLabel={`Open ${item.title}`}
                  style={styles.pulseItem}
                >
                  <View style={[styles.pulseRing, { borderColor: alpha(item.tint, 0.75) }]}>
                    <View style={[styles.pulseCore, { backgroundColor: alpha(item.tint, 0.2) }]}>
                      <Ionicons name={item.icon} size={20} color={item.tint} />
                    </View>
                  </View>
                  <Text style={[styles.pulseTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.pulseSub, { color: colors.textDim }]} numberOfLines={1}>
                    {item.sub}
                  </Text>
                </PressableScale>
              ))}
            </ScrollView>
          </View>
        </FadeInView>

        {/* Category switch keeps the home feed short and purposeful. */}
        <FadeInView delay={60} duration={460}>
          <View style={styles.section}>
            <SectionHeading eyebrow="PICK A LANE" title="What are you in the mood for?" tint={primaryColor} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {CATEGORY_ITEMS.map((item) => {
                const active = category === item.key;
                return (
                  <PressableScale
                    key={item.key}
                    onPress={() => setCategory(item.key)}
                    accessibilityLabel={`Show ${item.label}`}
                    style={[
                      styles.categoryChip,
                      {
                        borderColor: active ? alpha(item.tint, 0.65) : alpha(colors.border, 0.9),
                        backgroundColor: active ? alpha(item.tint, 0.18) : alpha(colors.surface, 0.72),
                      },
                    ]}
                  >
                    <Ionicons name={item.icon} size={15} color={item.tint} />
                    <Text
                      style={[
                        styles.categoryText,
                        { color: active ? colors.text : colors.textMuted },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
        </FadeInView>

        {(updateRelease?.updateAvailable || updateRelease?.rollback || updateReady) && (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate('Update')}
            style={styles.updateCard}
          >
            <View style={[styles.updateIcon, { backgroundColor: alpha(primaryColor, 0.18) }]}>
              <Ionicons name="arrow-down-circle" size={20} color={primaryColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.updateTitle, { color: colors.text }]}>
                {updateReady
                  ? `Update ${updateRelease?.latestVersionName || ''} ready to install`
                  : updateRelease?.rollback
                    ? `Stable build ${updateRelease?.latestVersionName || ''} available`
                    : `Update ${updateRelease?.latestVersionName || ''} available`}
              </Text>
              <Text style={[styles.updateSub, { color: colors.textMuted }]}>
                Tap to open the updater. Your data stays safe.
              </Text>
            </View>
            <Text style={{ color: primaryColor, fontSize: fontSize.sm, fontWeight: '700' }}>View</Text>
          </TouchableOpacity>
        )}

        {/* Poster-led hero */}
        {(category === 'forYou' || category === 'anime') && featured && (
          <FadeInView delay={90} duration={560}>
            <PressableScale
              onPress={() =>
                navigation.navigate('AnimeDetail', {
                  id: featured.id,
                  title: animeTitle(featured),
                })
              }
              style={styles.heroWrap}
            >
              <ImageBackground
                source={{ uri: featured.bannerImage || animePoster(featured) }}
                style={[styles.hero, { height: screenWidth < 380 ? 224 : 250 }]}
                imageStyle={styles.heroImageRadius}
              >
                <View style={styles.heroScrim} />
                <View style={[styles.heroGlow, { backgroundColor: alpha(heroAccent, 0.22) }]} />
                <View style={styles.heroContent}>
                  <View style={[styles.heroBadge, { backgroundColor: alpha(heroAccent, 0.22), borderColor: alpha(heroAccent, 0.6) }]}>
                    <Text style={[styles.heroBadgeText, { color: '#fff' }]}>#1 TRENDING TODAY</Text>
                  </View>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {animeTitle(featured)}
                  </Text>
                  <Text style={styles.heroMeta} numberOfLines={1}>
                    {[
                      featured.format,
                      featured.episodes ? `${featured.episodes} eps` : null,
                      featured.averageScore ? `${featured.averageScore}%` : null,
                      featured.seasonYear,
                    ]
                      .filter(Boolean)
                      .join('  ')}
                  </Text>
                  <NeonButton label="View Details" tint={heroAccent} compact />
                </View>
              </ImageBackground>
            </PressableScale>
          </FadeInView>
        )}

        {/* Dub Hub — near the top, one strong banner */}
        {(category === 'forYou' || category === 'dub') && (
        <FadeInView delay={130} duration={520}>
          <PressableScale
            onPress={() => navigation.navigate('HindiDub', { tab: 'all' })}
            style={styles.dubWrap}
          >
            <NeonSurface tint={neon.amber} active style={styles.dubCard}>
              <View pointerEvents="none" style={[styles.dubOrb, { backgroundColor: alpha(neon.magenta, 0.18) }]} />
              <View style={[styles.dubIcon, { backgroundColor: alpha(neon.amber, 0.2) }]}>
                <Ionicons name="mic" size={22} color={neon.amber} />
              </View>
              <View style={styles.dubCopy}>
                <Text style={styles.dubKicker}>DUB HUB</Text>
                <Text style={[styles.dubTitle, { color: colors.text }]}>Dubs, without the hunt</Text>
                <Text style={[styles.dubSub, { color: colors.textMuted }]}>
                  Hindi · Tamil · Telugu · English — verified, all in one place.
                </Text>
              </View>
              <View style={[styles.dubCta, { backgroundColor: alpha(neon.amber, 0.18) }]}>
                <Text style={{ color: neon.amber, fontSize: 11, fontWeight: '800' }}>Open</Text>
                <Ionicons name="arrow-forward" size={14} color={neon.amber} />
              </View>
            </NeonSurface>
          </PressableScale>
        </FadeInView>
        )}

        {(category === 'forYou' || category === 'anime') && continueWatching.length > 0 && (
          <FadeInView delay={160} duration={500}>
            <View style={styles.section}>
              <SectionHeading eyebrow="PICK UP WHERE YOU LEFT" title="Continue Watching" tint={primaryColor} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {continueWatching.map(({ entry, anime }) => (
                  <PressableScale
                    key={entry.mediaId}
                    onPress={() =>
                      navigation.navigate('AnimeDetail', {
                        id: anime.id,
                        title: animeTitle(anime),
                      })
                    }
                    style={styles.continueCard}
                  >
                    <NeonSurface tint={primaryColor} style={styles.continueImageWrap}>
                      <SafeImage
                        uri={animePoster(anime)}
                        style={styles.continueImage}
                        fallbackLabel={animeTitle(anime)}
                      />
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${
                                entry.total > 0
                                  ? Math.min(100, (entry.progress / entry.total) * 100)
                                  : 0
                              }%`,
                              backgroundColor: primaryColor,
                            },
                          ]}
                        />
                      </View>
                    </NeonSurface>
                    <Text style={[styles.continueTitle, { color: colors.text }]} numberOfLines={2}>
                      {animeTitle(anime)}
                    </Text>
                    <Text style={[styles.continueMeta, { color: colors.textDim }]}>
                      Ep {entry.progress}
                      {entry.total ? ` / ${entry.total}` : ''}  {LIST_STATUS_LABEL[entry.status]}
                    </Text>
                  </PressableScale>
                ))}
              </ScrollView>
            </View>
          </FadeInView>
        )}

        {(category === 'forYou' || category === 'anime') && isChristmas && (
          <ChristmasBanner
            onPress={() =>
              navigation.navigate('Browse', { mode: 'trending', title: 'Christmas Specials' })
            }
          />
        )}

        {/* Anime of the Day */}
        {(category === 'forYou' || category === 'anime') && aotd?.anime && (
          <FadeInView delay={190} duration={500}>
            <View style={styles.section}>
              <SectionHeading eyebrow="CURATED FOR YOU" title="Anime of the Day" tint={neon.amber} />
              <PressableScale
                onPress={() =>
                  navigation.navigate('AnimeDetail', {
                    id: aotd.anime.id,
                    title: aotd.anime.title,
                  })
                }
                style={styles.aotdWrap}
              >
                <NeonSurface tint={neon.amber} style={styles.aotdCard}>
                  <SafeImage uri={aotd.anime.image} style={styles.aotdImage} fallbackLabel={aotd.anime.title} />
                  <View style={styles.aotdBody}>
                    <Text style={[styles.aotdTitle, { color: colors.text }]} numberOfLines={2}>
                      {aotd.anime.title}
                    </Text>
                    <Text style={[styles.aotdMeta, { color: colors.textMuted }]} numberOfLines={1}>
                      {[
                        aotd.anime.format,
                        aotd.anime.episodes ? `${aotd.anime.episodes} eps` : null,
                        aotd.anime.score ? `${(aotd.anime.score / 10).toFixed(1)} ★` : null,
                      ]
                        .filter(Boolean)
                        .join('  ')}
                    </Text>
                    <Text style={[styles.aotdWhy, { color: colors.textDim }]} numberOfLines={2}>
                      {aotd.why}
                    </Text>
                    <View style={styles.aotdGenres}>
                      {(aotd.anime.genres || []).slice(0, 2).map((g) => (
                        <View key={g} style={[styles.aotdChip, { backgroundColor: alpha(neon.amber, 0.14) }]}>
                          <Text style={[styles.aotdChipText, { color: neon.amber }]}>{g}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </NeonSurface>
              </PressableScale>
            </View>
          </FadeInView>
        )}

        {(category === 'forYou' || category === 'community') && !user && (
          <FadeInView delay={210} duration={500}>
            <PressableScale onPress={() => navigation.navigate('Login')} style={styles.loginWrap}>
              <NeonSurface tint={primaryColor} style={styles.loginCard}>
                <View style={[styles.loginIcon, { backgroundColor: alpha(primaryColor, 0.18) }]}>
                  <Ionicons name="person-add" size={20} color={primaryColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.loginTitle, { color: colors.text }]}>Sync your anime list</Text>
                  <Text style={[styles.loginSubtitle, { color: colors.textMuted }]}>
                    Save progress, rate shows and join the fandom.
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={18} color={primaryColor} />
              </NeonSurface>
            </PressableScale>
          </FadeInView>
        )}

        {(category === 'forYou' || category === 'anime') && (
          <>
            <FadeInView delay={250} duration={520} offset={18}>
              <ShowcaseRail
                title="Trending Now"
                subtitle="What everyone is bingeing today"
                anime={trending}
                variant="trending"
                accent={isLaunch ? neon.cyan : isChristmas ? neon.blue : undefined}
                onSeeAll={() => openBrowse('trending', 'Trending Now')}
              />
            </FadeInView>
            <FadeInView delay={290} duration={520} offset={18}>
              <ShowcaseRail
                title="Popular This Season"
                subtitle="Ranked by fandom heat"
                anime={popular}
                variant="popular"
                onSeeAll={() => openBrowse('popular', 'Popular')}
              />
            </FadeInView>
          </>
        )}

        {category === 'anime' && (
          <>
            <FadeInView delay={330} duration={520} offset={18}>
              <ShowcaseRail
                title="This Season"
                subtitle="Fresh episodes, week by week"
                anime={seasonal}
                variant="seasonal"
                accent={isChristmas ? neon.blue : undefined}
                onSeeAll={() => openBrowse('seasonal', 'This Season')}
              />
            </FadeInView>
            <FadeInView delay={370} duration={520} offset={18}>
              <ShowcaseRail
                title="Top Rated"
                subtitle="The all-time greats"
                anime={topRated}
                variant="topRated"
                onSeeAll={() => openBrowse('top-rated', 'Top Rated')}
              />
            </FadeInView>
            <FadeInView delay={410} duration={520} offset={18}>
              <ShowcaseRail
                title="Upcoming"
                subtitle="Set your reminders now"
                anime={upcoming}
                variant="upcoming"
                onSeeAll={() => openBrowse('upcoming', 'Upcoming')}
              />
            </FadeInView>
          </>
        )}

        {category === 'dub' && (
          <FadeInView delay={250} duration={500}>
            <ShortcutGrid
              eyebrow="DUB INDEX"
              title="Every dub tool, one tap away"
              items={DUB_SHORTCUTS}
              accent={neon.amber}
              onPress={openShortcut}
            />
          </FadeInView>
        )}

        {category === 'community' && (
          <FadeInView delay={250} duration={500}>
            <ShortcutGrid
              eyebrow="LIVE FANDOM"
              title="Meet the community"
              items={COMMUNITY_SHORTCUTS}
              accent={neon.magenta}
              onPress={openShortcut}
            />
          </FadeInView>
        )}

        {category === 'tools' && (
          <FadeInView delay={250} duration={500}>
            <ShortcutGrid
              eyebrow="YOUR TOOLKIT"
              title="Everything, neatly grouped"
              items={TOOL_SHORTCUTS}
              accent={neon.indigo}
              onPress={openShortcut}
            />
          </FadeInView>
        )}

        {category === 'forYou' && (
          <FadeInView delay={450} duration={500}>
            <ShortcutGrid
              eyebrow="MORE TO EXPLORE"
              title="Quick tools"
              items={[EXPLORE_ITEMS[1], EXPLORE_ITEMS[0], EXPLORE_ITEMS[2]]}
              accent={neon.indigo}
              onPress={openShortcut}
            />
          </FadeInView>
        )}

        <AdBanner placement="home-bottom" />
      </ScrollView>

      {isChristmas && <Snowfall />}
      {isLaunchSeason && <LaunchGlow />}
    </View>
  );
}

function HeaderAction({
  icon,
  tint,
  label,
  onPress,
  compact,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  label: string;
  onPress: () => void;
  compact: boolean;
  badge?: number;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        styles.iconButton,
        compact && styles.iconButtonCompact,
        { backgroundColor: alpha(colors.surface, 0.9), borderColor: alpha(tint, 0.3) },
      ]}
    >
      <Ionicons name={icon} size={compact ? 16 : 18} color={tint} />
      {!!badge && badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = themed(() => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: space.comfortable,
    paddingBottom: space.cozy,
    gap: space.cozy,
  },
  brandCopy: { flex: 1 },
  eyebrow: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  brand: {
    color: colors.text,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  greeting: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  xmasLights: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 6,
  },
  xmasBulb: {
    width: 5,
    height: 5,
    borderRadius: 3,
    opacity: 0.9,
  },
  headerActions: {
    flexDirection: 'row',
    paddingTop: 4,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonCompact: { width: 32, height: 32 },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  pulseSection: { marginBottom: space.section },
  pulseHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.comfortable,
    marginBottom: space.cozy,
  },
  pulseEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  pulseCaption: { fontSize: 10 },
  pulseRail: {
    paddingHorizontal: space.comfortable,
    gap: space.comfortable,
  },
  pulseItem: { alignItems: 'center', width: 76 },
  pulseRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...lift('#000000', 0.3, 8),
  },
  pulseCore: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseTitle: { fontSize: 11.5, fontWeight: '800', marginTop: 6 },
  pulseSub: { fontSize: 9.5, marginTop: 1 },
  updateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: space.comfortable,
    marginBottom: space.comfortable,
    paddingHorizontal: space.cozy,
    paddingVertical: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.34),
    backgroundColor: alpha(colors.surface, 0.82),
  },
  updateIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  updateTitle: { fontSize: fontSize.sm, fontWeight: '800' },
  updateSub: { fontSize: fontSize.xs, marginTop: 2 },
  heroWrap: {
    marginHorizontal: space.comfortable,
    marginBottom: space.comfortable,
    borderRadius: radius.stage,
    overflow: 'hidden',
    ...lift('#000000', 0.5, 16),
  },
  hero: {
    justifyContent: 'flex-end',
  },
  heroImageRadius: { borderRadius: radius.stage },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4,5,12,0.42)',
  },
  heroGlow: {
    position: 'absolute',
    left: -40,
    bottom: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  heroContent: { padding: space.comfortable, gap: 6 },
  heroBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 2,
  },
  heroBadgeText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.7 },
  heroTitle: { color: '#ffffff', fontSize: fontSize.xxl, fontWeight: '800', lineHeight: 30 },
  heroMeta: { color: 'rgba(255,255,255,0.8)', fontSize: fontSize.xs, fontWeight: '600' },
  dubWrap: { marginHorizontal: space.comfortable, marginBottom: space.section },
  dubCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: space.comfortable,
  },
  dubOrb: { position: 'absolute', top: -50, right: -30, width: 150, height: 150, borderRadius: 75 },
  dubIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dubCopy: { flex: 1 },
  dubKicker: { color: neon.amber, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  dubTitle: { fontSize: fontSize.md, fontWeight: '800', marginTop: 2 },
  dubSub: { fontSize: 10.5, marginTop: 2 },
  dubCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  section: { marginBottom: space.section },
  hScroll: { paddingHorizontal: space.comfortable, gap: spacing.sm },
  continueCard: { width: 128 },
  continueImageWrap: { width: 128, height: 180 },
  continueImage: { width: '100%', height: '100%' },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: { height: '100%' },
  continueTitle: { fontSize: fontSize.sm, fontWeight: '700', marginTop: spacing.xs, lineHeight: 17 },
  continueMeta: { fontSize: 10, marginTop: 2 },
  aotdWrap: { marginHorizontal: space.comfortable },
  aotdCard: { flexDirection: 'row', overflow: 'hidden' },
  aotdImage: { width: 104, height: 148 },
  aotdBody: { flex: 1, padding: space.cozy, justifyContent: 'center' },
  aotdTitle: { fontSize: fontSize.md, fontWeight: '800', lineHeight: 21 },
  aotdMeta: { fontSize: 10, marginTop: 3 },
  aotdWhy: { fontSize: 10, lineHeight: 15, marginTop: 6, fontStyle: 'italic' },
  aotdGenres: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 5 },
  aotdChip: { borderRadius: borderRadius.full, paddingHorizontal: 8, paddingVertical: 3 },
  aotdChipText: { fontSize: 9, fontWeight: '700' },
  loginWrap: { marginHorizontal: space.comfortable, marginBottom: space.section },
  loginCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.comfortable },
  loginIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  loginTitle: { fontSize: fontSize.md, fontWeight: '800' },
  loginSubtitle: { fontSize: 10.5, marginTop: 2 },
  exploreRail: { paddingHorizontal: space.comfortable, gap: spacing.sm },
  exploreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: alpha(colors.border, 0.8),
    backgroundColor: alpha(colors.surface, 0.72),
  },
  exploreIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  exploreTitle: { fontSize: 12, fontWeight: '800' },
  exploreSub: { fontSize: 9.5, marginTop: 1 },
  categoryRow: {
    paddingHorizontal: space.comfortable,
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: fontSize.xs,
    fontWeight: '800',
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: space.comfortable,
    gap: spacing.sm,
  },
  shortcutTile: {
    width: '47%',
    flexGrow: 0,
  },
  shortcutSurface: {
    padding: space.cozy,
    borderRadius: radius.card,
    minHeight: 88,
  },
  shortcutIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  shortcutTitle: {
    fontSize: fontSize.sm,
    fontWeight: '800',
  },
  shortcutSub: {
    fontSize: fontSize.xs,
    marginTop: 2,
    lineHeight: 14,
  },
}));
