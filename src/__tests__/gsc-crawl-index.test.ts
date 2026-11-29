import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * "Crawled - currently not indexed" is mostly a quality/canonical decision by
 * Google, not a cache bug. These guards keep the intentional parts of that
 * decision stable: campaign variants canonicalise home, thin AniList mirrors
 * stay out of the sitemap, and UGC hubs send one consistent noindex signal.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const homePage = read("src/app/page.tsx");
const sitemap = read("src/app/sitemap.ts");
const communityLayout = read("src/app/community/layout.tsx");
const communityPage = read("src/app/community/page.tsx");

describe("GSC crawled-but-not-indexed guardrails", () => {
  it("canonicalises UTM / ref variants of the homepage", () => {
    expect(homePage).toContain("alternates:");
    expect(homePage).toContain("canonical: SHARE_URL");
  });

  it("keeps the thin anime/manga detail mirrors out of the sitemap", () => {
    expect(sitemap).toContain("Anime/manga detail pages are intentionally NOT submitted");
    expect(sitemap).toContain("AniList/MAL mirrors");
  });

  it("sends a consistent noindex signal for the UGC community hub", () => {
    expect(communityLayout).toContain("robots: { index: false, follow: true }");
    expect(communityPage).toContain("robots: { index: false, follow: true }");
  });
});
