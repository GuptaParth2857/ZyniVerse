import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenHeader from '../components/ScreenHeader';
import FadeInView from '../components/FadeInView';
import { useTheme } from '../hooks/useTheme';
import AmbientGlow from '../components/cinematic/AmbientGlow';
import { colors, spacing, fontSize, borderRadius } from '../theme';
import { api } from '../services/api';
import { absoluteAvatarUrl, cleanText, timeAgo } from '../utils/helpers';
import { openSafeWebUrl } from '../utils/safeLinks';
import { SocialAvatar, UserName } from '../components/social/SocialBits';
import { listLocalRecords, putLocalRecord } from '../services/localRepo';
import { maybePromptForReview } from '../services/reviewPrompt';

const HOT_TAKE_COPY =
  "Got a hot take? Drop it. Share thoughts, theories, and opinions with fans who'll agree — or disagree.";

const TYPE_META: Record<string, { emoji: string; accent: string; label: string }> = {
  POST: { emoji: '💬', accent: '#60a5fa', label: 'Post' },
  MOMENT: { emoji: '✨', accent: '#a78bfa', label: 'Moment' },
  REEL: { emoji: '🎬', accent: '#f472b6', label: 'Reel' },
  MEME: { emoji: '😂', accent: '#facc15', label: 'Meme' },
  CLIP: { emoji: '🎞️', accent: '#fb923c', label: 'Clip' },
  FANART: { emoji: '🎨', accent: '#22d3ee', label: 'Fan Art' },
  COSPLAY: { emoji: '📸', accent: '#34d399', label: 'Cosplay' },
  WALLPAPER: { emoji: '🖼️', accent: '#5eead4', label: 'Wallpaper' },
  BLOG: { emoji: '✍️', accent: '#60a5fa', label: 'Blog' },
  NEWS: { emoji: '📰', accent: '#f87171', label: 'News' },
  hot_take: { emoji: '🔥', accent: '#ff2d78', label: 'Hot take' },
};

interface FeedItem {
  id: string;
  type: string;
  title?: string | null;
  body?: string | null;
  image?: string | null;
  href?: string | null;
  author?: { username?: string; avatar?: string | null; id?: string } | null;
  createdAt?: string;
  likes?: number;
  views?: number;
  local?: boolean;
}

type Mode = 'foryou' | 'following';

function metaFor(type?: string | null) {
  const key = (type || '').toUpperCase();
  return (
    TYPE_META[key] ||
    TYPE_META[type || ''] || {
      emoji: '✨',
      accent: colors.primary,
      label: (type || 'Post').replace(/_/g, ' '),
    }
  );
}

function compactNumber(value?: number | null): string {
  const n = value || 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { colors: themeColors } = useTheme();

  const [mode, setMode] = useState<Mode>('foryou');
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  const load = useCallback(async (nextMode: Mode = mode) => {
    try {
      setError(null);
      const [localRecords, data] = await Promise.all([
        listLocalRecords<FeedItem>('feed:hot-takes'),
        api.feed.get(nextMode, 24),
      ]);
      const localItems: FeedItem[] = localRecords.map((record) => ({
        ...record.data,
        id: record.id,
        type: 'hot_take',
        local: true,
        createdAt: record.data.createdAt || new Date(record.updatedAt).toISOString(),
      }));
      setItems([...localItems, ...(data?.items || [])]);
    } catch (e: any) {
      setError(e?.message || 'Could not load your feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode]);

  useFocusEffect(
    useCallback(() => {
      load(mode);
    }, [load, mode])
  );

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setLoading(true);
    load(next);
  };

  const onRefresh = () => {
    setRefreshing(true);
    load(mode);
  };

  const postHotTake = useCallback(async () => {
    const body = draft.trim();
    if (!body || posting) return;
    setPosting(true);
    try {
      await putLocalRecord<FeedItem>('feed:hot-takes', {
        id: `hot-${Date.now()}`,
        type: 'hot_take',
        body,
        author: null,
        createdAt: new Date().toISOString(),
        likes: 0,
        views: 0,
      });
      setDraft('');
      await load(mode);
      void maybePromptForReview('hot-take');
    } catch (e: any) {
      setError(e?.message || 'Could not save your hot take');
    } finally {
      setPosting(false);
    }
  }, [draft, posting, load, mode]);

  const openItem = (item: FeedItem) => {
    if (item.local) return;
    if (item.author?.username) {
      navigation.navigate('UserProfile', { username: item.author.username });
      return;
    }
    if (item.href) {
      openSafeWebUrl(item.href, '/feed');
    }
  };

  const renderItem = ({ item, index }: { item: FeedItem; index: number }) => {
    const author = item.author;
    const authorName = item.local ? 'You' : author?.username || 'ZyniVerse';
    const meta = metaFor(item.type);

    return (
      <FadeInView
        delay={Math.min(index % 8, 5) * 55}
        duration={420}
        offset={18}
        style={styles.cardWrap}
      >
        <TouchableOpacity
          style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          onPress={() => openItem(item)}
          activeOpacity={0.88}
        >
          <View style={[styles.accentStrip, { backgroundColor: meta.accent }]} />
          <View
            style={[
              styles.typeBadge,
              { borderColor: `${meta.accent}66`, backgroundColor: `${meta.accent}22` },
            ]}
          >
            <Text style={[styles.typeBadgeText, { color: meta.accent }]}>
              {meta.emoji} {meta.label}
            </Text>
          </View>

          <View style={styles.authorRow}>
            <SocialAvatar uri={item.local ? undefined : author?.avatar} name={authorName} size={36} />
            <View style={{ flex: 1 }}>
              <UserName name={authorName} style={[styles.author, { color: themeColors.text }]} />
              <Text style={[styles.time, { color: themeColors.textDim }]}>
                {item.type?.replace(/_/g, ' ')}
                {item.createdAt ? ` · ${timeAgo(item.createdAt)}` : ''}
                {item.local ? ' · Saved on this device' : ''}
              </Text>
            </View>
          </View>

          {!!item.title && (
            <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={3}>
              {cleanText(item.title)}
            </Text>
          )}
          {!!item.body && (
            <Text style={[styles.body, { color: themeColors.textMuted }]} numberOfLines={4}>
              {cleanText(item.body)}
            </Text>
          )}

          {!!item.image && (
            <View style={styles.mediaWrap}>
              <Image
                source={{ uri: absoluteAvatarUrl(item.image) }}
                style={styles.image}
                resizeMode="cover"
              />
              <View style={styles.mediaSheen} pointerEvents="none" />
            </View>
          )}

          <View style={[styles.metaRow, { borderTopColor: themeColors.border }]}>
            <Text style={[styles.meta, { color: themeColors.textDim }]}>
              ❤️ {compactNumber(item.likes)}
            </Text>
            <Text style={[styles.meta, { color: themeColors.textDim }]}>
              👁️ {compactNumber(item.views)}
            </Text>
            <Text style={[styles.meta, { color: themeColors.primary }]}>Open →</Text>
          </View>
        </TouchableOpacity>
      </FadeInView>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <AmbientGlow tint={themeColors.primary || '#a855f7'} tintAlt="#22d3ee" intensity={0.8} />
      <FadeInView delay={0} duration={460} offset={10}>
        <ScreenHeader title="Social Feed" emoji="📰" subtitle="What the community is posting" />

        <View
          style={[styles.composer, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
        >
          <Text style={[styles.hotTakeCopy, { color: themeColors.text }]}>{HOT_TAKE_COPY}</Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Drop your hot take…"
            placeholderTextColor={themeColors.textDim}
            style={[styles.composerInput, { color: themeColors.text }]}
            multiline
            maxLength={500}
          />
          <View style={styles.composerFooter}>
            <Text style={[styles.localNote, { color: themeColors.textDim }]}>Saved on this device</Text>
            <TouchableOpacity
              onPress={() => void postHotTake()}
              disabled={!draft.trim() || posting}
              style={[
                styles.postBtn,
                { backgroundColor: draft.trim() ? themeColors.primary : themeColors.surfaceLight },
              ]}
            >
              <Text style={styles.postBtnText}>{posting ? 'Saving…' : 'Post'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.tabs}>
          {([
            { key: 'foryou' as Mode, label: 'For you', emoji: '✨' },
            { key: 'following' as Mode, label: 'Following', emoji: '🤝' },
          ]).map((t) => {
            const active = mode === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[
                  styles.tab,
                  { borderColor: themeColors.border },
                  active && {
                    backgroundColor: `${themeColors.primary}22`,
                    borderColor: themeColors.primary,
                  },
                ]}
                onPress={() => switchMode(t.key)}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? themeColors.primary : themeColors.textMuted },
                  ]}
                >
                  {t.emoji} {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.rankedRow}>
          <View style={[styles.rankedDot, { backgroundColor: themeColors.accent }]} />
          <Text style={[styles.rankedText, { color: themeColors.textDim }]}>Ranked feed</Text>
        </View>
      </FadeInView>

      {loading ? (
        <ActivityIndicator color={themeColors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.xxl,
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeColors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>📰</Text>
              <Text style={[styles.empty, { color: themeColors.text }]}>Nothing here yet</Text>
              <Text style={[styles.emptySub, { color: themeColors.textMuted }]}>
                Write the first hot take above. Your posts stay saved on this device.
              </Text>
            </View>
          }
          renderItem={renderItem}
        />
      )}

      {!!error && <Text style={[styles.error, { color: '#f87171' }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  composer: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  hotTakeCopy: { fontSize: fontSize.xs, lineHeight: 17, fontWeight: '700' },
  composerInput: {
    minHeight: 48,
    maxHeight: 110,
    marginTop: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: '#00000022',
    fontSize: fontSize.sm,
    textAlignVertical: 'top',
  },
  composerFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  localNote: { fontSize: 10 },
  postBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: borderRadius.full },
  postBtnText: { color: '#08090f', fontSize: 11, fontWeight: '900' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 14, borderWidth: 1 },
  tabText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  rankedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md + 2, marginTop: 8 },
  rankedDot: { width: 6, height: 6, borderRadius: 3 },
  rankedText: { fontSize: 9, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  cardWrap: { marginBottom: spacing.sm },
  card: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.md,
  },
  accentStrip: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginBottom: spacing.sm,
  },
  typeBadgeText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6, textTransform: 'uppercase' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  author: { fontSize: fontSize.sm, fontWeight: '800' },
  time: { fontSize: 10, marginTop: 1, textTransform: 'capitalize' },
  title: { fontSize: fontSize.md, fontWeight: '800', marginTop: spacing.sm, lineHeight: 22 },
  body: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 4 },
  mediaWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: spacing.sm,
    backgroundColor: '#00000044',
  },
  image: { width: '100%', height: '100%' },
  mediaSheen: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '35%',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    alignItems: 'center',
    borderTopWidth: 1,
  },
  meta: { fontSize: 11, fontWeight: '700' },
  emptyBox: { alignItems: 'center', marginTop: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.sm },
  empty: { fontSize: fontSize.sm, fontWeight: '700', textAlign: 'center' },
  emptySub: { fontSize: fontSize.xs, textAlign: 'center', marginTop: 4 },
  error: { fontSize: fontSize.xs, textAlign: 'center', paddingBottom: spacing.sm },
});
