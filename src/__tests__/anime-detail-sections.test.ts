import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * Guards the eight anime-detail sections reported broken on /anime/195604.
 * These are source contracts because the data comes from four different
 * upstreams (AniList, Jikan, MyAnimeList HTML and the forum database).
 */
const read = (path: string) =>
  readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

const detail = read("src/app/anime/[id]/detail-client.tsx");
const fan = read("src/components/features/FanRecommendations.tsx");
const recApi = read("src/app/api/recommendations/route.ts");
const rating = read("src/components/AnimeRatingInput.tsx");
const watchlist = read("src/components/WatchlistProvider.tsx");
const episodesApi = read("src/app/api/anime/[id]/episode-ratings/route.ts");
const episodesCard = read("src/components/EpisodeRatingsCard.tsx");
const episodeReactionsApi = read("src/app/api/episodes/[mediaId]/[ep]/route.ts");
const episodeReactionsCard = read("src/components/EpisodeReactionBar.tsx");
const metadata = read("src/components/MetadataPanel.tsx");
const metadataApi = read("src/app/api/anime/metadata/[mediaId]/route.ts");
const forumWidget = read("src/components/ForumDiscussionWidget.tsx");
const forumApi = read("src/app/api/forum/threads/route.ts");
const watch = read("src/components/WhereToWatch.tsx");

describe("Fan Recommendations", () => {
  it("recommends the page anime without asking for a title or AniList ID", () => {
    expect(fan).not.toContain("Recommended AniList media ID");
    expect(fan).not.toContain("setToId(");
    expect(fan).toContain("Tell other fans why you recommend");
    expect(fan).toContain("mediaId,\n          mediaTitle,\n          meaning,");
  });

  it("stores self-referential picks and only shows those on the page", () => {
    expect(recApi).toContain("{ fromMediaId: fromId, toMediaId: fromId }");
    expect(recApi).toContain("const toMediaId = mediaId;");
    expect(recApi).toContain("mediaId, mediaTitle and meaning required");
  });
});

describe("Your Rating", () => {
  it("writes only from the explicit Save button", () => {
    expect(rating).toContain('status === "authenticated"');
    expect(rating).toContain("async function handleSave()");
    expect(rating).toContain("await persist(draft, computeOverall(draft))");
    expect(rating).toContain("onClick={handleSave}");
    expect(rating).toContain("Save rating");
    expect(rating).toContain("Saved to your list.");
    expect(rating).not.toContain("await persist(next");
    expect(watchlist).toContain("return postWatchlist({ action: \"rate\"");
  });

  it("gives every click visible green feedback without letting hover clear it", () => {
    expect(rating).toContain("const selected = draft[cat.key]");
    expect(rating).toContain("const isSelected = selected === v");
    expect(rating).toContain("onClick={() => handleSet(cat.key, isSelected ? null : v)}");
    expect(rating).toContain("aria-pressed={isSelected}");
    expect(rating).toContain('backgroundColor: "#10b981"');
    expect(rating).not.toContain("active ? null : v");
  });

  it("keeps edits local until all five scores are picked", () => {
    expect(rating).toContain("const allRated = CATEGORIES.every");
    expect(rating).toContain("const canSave = dirty && (allRated || !hasAny)");
    expect(rating).toContain("disabled={!canSave || saving}");
    expect(rating).toContain("Rate all 5 categories to save.");
    expect(rating).toContain("Unsaved changes");
  });

  it("keeps saving gated while letting signed-out users preview a pick", () => {
    expect(rating).toContain('if (!signedIn) {');
    expect(rating).toContain('Sign in to save your rating.');
    expect(rating).toContain("setFeedback({ type: \"err\", text: \"Sign in to save your rating.\" })");
  });

  it("rehydrates saved sub-scores after the watchlist loads", () => {
    expect(rating).toContain("useEffect(() => {");
    expect(rating).toContain("[savedStory, savedArt, savedSound, savedCharacters, savedEnjoyment]");
  });
});

describe("Episode Ratings", () => {
  it("distinguishes a failed scrape from real zeroes", () => {
    expect(episodesApi).toContain("available,");
    expect(episodesApi).toContain("available ? CACHE_HEADERS : SHORT_CACHE_HEADERS");
    expect(episodesCard).toContain("data?.available !== false");
    expect(episodesCard).toContain("aren&apos;t available for this title right now");
  });

  it("attributes ratings and filler data truthfully", () => {
    expect(episodesCard).toContain("Ratings source: {mal} (1-5 scale). Filler data: {filler}.");
    expect(episodesCard).toContain("animefillerlist.com");
  });

  it("uses a deterministic skeleton and hides stale zero payloads", () => {
    expect(episodesCard).not.toContain("Math.random()");
    expect(episodesCard).toContain("SKELETON_WIDTHS");
    expect(episodesCard).toContain("const hasRealRatings");
    expect(episodesCard).toContain("Number.isFinite(data.ratedCount)");
  });

  it("never publicly caches a personalized reaction response", () => {
    expect(episodeReactionsApi).toContain("withPrivateCache(res)");
    expect(episodeReactionsApi).not.toContain("withPublicCache(res)");
    expect(episodeReactionsCard).toContain('Sign in to react first.');
    expect(episodeReactionsCard).toContain('Couldn\'t save your reaction.');
  });
});

describe("Details and Discussion", () => {
  it("looks up Jikan by MAL ID and never renders an empty shell", () => {
    expect(detail).toContain("<MetadataPanel mediaId={anime.idMal ?? anime.id} internalOnly />");
    expect(metadataApi).toContain('"Cache-Control": "public, s-maxage=300"');
    expect(metadata).toContain("Details are unavailable right now.");
  });

  it("separates loading/error from a genuinely empty thread list", () => {
    expect(forumWidget).toContain('state === "error"');
    expect(forumWidget).toContain("Loading discussions…");
    expect(forumWidget).toContain("if (!r.ok) throw new Error");
    expect(forumWidget).toContain('window.addEventListener("focus", load)');
    expect(forumApi).toContain('"Cache-Control": "public, s-maxage=60, stale-while-revalidate=300"');
  });
});

describe("Streaming, reference IDs and rankings", () => {
  it("labels every card as a listing, not verified availability", () => {
    expect(watch).toContain('listing: { label: "LISTING"');
    expect(watch).toContain("type: \"listing\" as const");
    // Original guidance copy is preserved verbatim; curated SUB/FREE badges
    // are demoted because region/subscription data is not verified live.
    expect(watch).toContain("Availability only — open the internal India watch guide");
  });

  it("passes MAL ID and title aliases into the filler lookup", () => {
    expect(detail).toContain("malId={anime.idMal ?? undefined}");
    expect(detail).toContain("aliases={titleAliases}");
    expect(detail).toContain("const titleAliases = useMemo(");
  });

  it("drops the presentational reference-ID box", () => {
    expect(detail).not.toContain("Reference IDs");
    expect(detail).not.toContain("AniList #{anime.id}");
  });

  it("gives every ranking row a distinct scope label", () => {
    expect(detail).toContain("function rankingLabel(r: RankingRow)");
    expect(detail).toContain("function uniqueRankings(rows: RankingRow[])");
    expect(detail).toContain("{rankingLabel(r)}");
    expect(detail).not.toContain("{r.context}");
    expect(detail).toContain("Community rankings from AniList");
  });
});
