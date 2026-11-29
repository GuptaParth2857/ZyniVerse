"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { cleanAnimeDescription } from "@/lib/text";

interface PersonalizedHeroProps {
  fallbackItems?: MediaItem[];
  className?: string;
}

interface WatchlistEntry {
  mediaId: number;
  status: string;
}

interface MediaItem {
  id: number;
  title: { romaji: string; english: string | null };
  coverImage: { extraLarge: string | null; large: string | null };
  bannerImage: string | null;
  description: string | null;
  averageScore: number | null;
  genres: string[];
  episodes: number | null;
  trending: number | null;
  type?: string;
}

interface AniListPageResponse {
  data: {
    Page: {
      media: MediaItem[];
    };
  };
}

function bestTitle(t: MediaItem["title"]): string {
  return t.english || t.romaji || "Unknown";
}

export default function PersonalizedHero({ fallbackItems = [], className = "" }: PersonalizedHeroProps) {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [items, setItems] = useState<MediaItem[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [genre, setGenre] = useState<string>("");
  const [loaded, setLoaded] = useState(false);

  const fetchPersonalized = useCallback(async () => {
    if (!userId) return;
    try {
      const watchRes = await fetch("/api/watchlist");
      const watchData = await watchRes.json();
      const entries: WatchlistEntry[] = watchData.items || [];

      const completedIds = entries
        .filter((e) => e.status === "COMPLETED" || e.status === "CURRENT")
        .map((e) => e.mediaId);

      if (completedIds.length === 0) return;

      const genreQuery = `query ($ids: [Int]) { Media(id_in: $ids, type: ANIME) { genres } }`;
      const genreRes = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: genreQuery, variables: { ids: completedIds.slice(0, 12) } }),
      });
      const genreData = await genreRes.json();
      const mediaList: MediaItem[] = Array.isArray(genreData.data?.Media)
        ? genreData.data.Media
        : genreData.data?.Media
        ? [genreData.data.Media]
        : [];

      const genreCount: Record<string, number> = {};
      for (const m of mediaList) {
        for (const g of m.genres || []) {
          genreCount[g] = (genreCount[g] || 0) + 1;
        }
      }
      const topGenre = Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!topGenre) return;

      const trendingQuery = `query ($genre: String) { Page(page: 1, perPage: 10) { media(sort: TRENDING_DESC, type: ANIME, genre: $genre, isAdult: false) { id title { romaji english } coverImage { extraLarge large } bannerImage description averageScore genres episodes trending } } }`;
      const trendRes = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trendingQuery, variables: { genre: topGenre } }),
      });
      const trendData: AniListPageResponse = await trendRes.json();
      const trending = trendData.data?.Page?.media || [];

      if (trending.length === 0) return;

      setItems(trending);
      setGenre(topGenre);
      setLoaded(true);
    } catch {
      setLoaded(false);
    }
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPersonalized();
  }, [fetchPersonalized]);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [items.length]);

  const displayItems = loaded && items.length > 0 ? items : fallbackItems;
  const showPersonalized = loaded && items.length > 0;

  if (displayItems.length === 0) return null;

  const active = displayItems[activeIdx % displayItems.length];
  const title = bestTitle(active.title);
  const description = cleanAnimeDescription(active.description);

  const rootClass = className
    ? `w-full overflow-hidden bg-[var(--color-void)] ${className}`
    : "relative h-[60vh] min-h-[400px] max-h-[700px] w-full overflow-hidden";

  return (
    <motion.div
      className={rootClass}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0"
        >
          {active.bannerImage ? (
            <Image
              src={active.bannerImage}
              alt={title}
              fill
              className="object-cover"
              sizes="100vw"
              priority
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--color-magenta)]/20 to-[var(--color-cyan)]/20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-void)] via-[var(--color-void)]/60 to-[var(--color-void)]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-void)]/80 via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Reserve the right side for Hero3D's floating cards, which are
          deliberately lifted above this personalized overlay on desktop. */}
      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 sm:px-6 lg:pr-[28rem]">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-cyan)] backdrop-blur">
              <span aria-hidden>✦</span>
              {showPersonalized ? "Your pick" : "Trending now"}
            </span>
            {showPersonalized && genre && (
              <p className="mt-3 flex items-center gap-2 text-sm text-white/70">
                <span className="h-px w-6 bg-[var(--color-cyan)]" aria-hidden />
                Because you’re into{" "}
                <strong className="font-semibold text-[var(--color-cyan)]">{genre}</strong>
              </p>
            )}
            <h1 className="font-display text-3xl font-bold sm:text-5xl lg:text-6xl drop-shadow-lg max-w-2xl">
              {title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {active.averageScore ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs text-white/80 backdrop-blur">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-[var(--color-magenta)]" aria-hidden>
                    <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z" />
                  </svg>
                  <span className="font-bold text-white">{(active.averageScore / 10).toFixed(1)}</span>
                  <span className="text-white/45">/ 10</span>
                </span>
              ) : null}
              {active.episodes ? (
                <span className="rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs text-white/80 backdrop-blur">
                  {active.episodes} eps
                </span>
              ) : null}
            </div>
            {description ? (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 line-clamp-3 sm:text-base">
                {description}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/anime/${active.id}`}
                className="group inline-flex items-center gap-2 rounded-full bg-[var(--color-magenta)] px-6 py-2.5 text-sm font-bold text-black transition-opacity hover:opacity-90"
              >
                View details
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              {active.genres?.slice(0, 3).map((g) => {
                const isMatch = showPersonalized && g === genre;
                return (
                  <Link
                    key={g}
                    href={`/search?genre=${encodeURIComponent(g)}`}
                    className={`rounded-full border px-4 py-2 text-xs backdrop-blur transition-all ${
                      isMatch
                        ? "border-[var(--color-cyan)] bg-black/40 text-[var(--color-cyan)]"
                        : "border-white/20 bg-white/5 text-white/70 hover:border-[var(--color-magenta)] hover:bg-[var(--color-magenta)] hover:text-black"
                    }`}
                  >
                    {isMatch ? "✦ " : ""}
                    {g}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        {displayItems.length > 1 && (
          <div className="mt-6 flex items-center gap-2">
            {displayItems.map((item, i) => (
              <button
                key={item.id}
                onClick={() => setActiveIdx(i)}
                className="group flex h-6 w-6 items-center justify-center rounded-full"
                aria-label={`Go to ${bestTitle(item.title)}`}
              >
                <span className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIdx
                    ? "w-8 bg-[var(--color-magenta)]"
                    : "w-2 bg-white/30 group-hover:bg-white/50"
                }`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
