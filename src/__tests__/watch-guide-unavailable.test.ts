import { describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  class AniListUnavailableError extends Error {}
  return {
    AniListUnavailableError,
    getAnimeDetailFull: vi.fn(),
    connection: vi.fn(async () => {}),
  };
});

vi.mock("next/server", () => ({ connection: h.connection }));
vi.mock("@/lib/anilist", () => ({
  AniListUnavailableError: h.AniListUnavailableError,
  getAnimeDetailFull: h.getAnimeDetailFull,
  bestTitle: (title: { english?: string | null; romaji?: string | null }) =>
    title.english || title.romaji || "Unknown",
}));

describe("watch guide AniList outage", () => {
  it("renders the unavailable card and opts out of ISR caching", async () => {
    h.connection.mockClear();
    h.getAnimeDetailFull.mockRejectedValueOnce(
      new h.AniListUnavailableError("Rate limited by AniList"),
    );

    const { default: WatchGuidePage } = await import("@/app/watch/[slug]/page");
    const element = await WatchGuidePage({
      params: Promise.resolve({ slug: "21827" }),
    });

    expect(h.connection).toHaveBeenCalledTimes(1);
    expect(element.props.href).toBe("/watch/21827");
  });

  it("still rethrows unexpected errors", async () => {
    h.getAnimeDetailFull.mockRejectedValueOnce(new Error("unexpected"));
    const { default: WatchGuidePage } = await import("@/app/watch/[slug]/page");

    await expect(
      WatchGuidePage({ params: Promise.resolve({ slug: "21827" }) }),
    ).rejects.toThrow("unexpected");
  });
});
