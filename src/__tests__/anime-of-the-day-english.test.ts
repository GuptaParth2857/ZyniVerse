import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { bestTitle, englishTitle } from "@/lib/anilist";

/**
 * AniList returns `userPreferred` in romaji for anonymous requests, so the
 * official English name was being hidden even when it existed. The Anime of
 * the Day card must use the English-first helper without changing the title
 * behaviour of the rest of the site.
 */
const route = readFileSync(
  join(process.cwd(), "src/app/api/anime-of-the-day/route.ts"),
  "utf8",
);
const component = readFileSync(
  join(process.cwd(), "src/components/AnimeOfTheDay.tsx"),
  "utf8",
);

describe("Anime of the Day English titles", () => {
  it("prefers the official English name over romaji userPreferred", () => {
    expect(
      englishTitle({
        english: "Blue Box Season 2",
        romaji: "Ao no Hako Season 2",
        userPreferred: "Ao no Hako Season 2",
      }),
    ).toBe("Blue Box Season 2");
  });

  it("falls back safely when no English name was published", () => {
    expect(
      englishTitle({ english: null, romaji: "Fool Night", userPreferred: "Fool Night" }),
    ).toBe("Fool Night");
    expect(englishTitle(null)).toBe("Untitled");
  });

  it("leaves bestTitle unchanged for the rest of the site", () => {
    expect(
      bestTitle({
        english: "Blue Box Season 2",
        romaji: "Ao no Hako Season 2",
        userPreferred: "Ao no Hako Season 2",
      }),
    ).toBe("Ao no Hako Season 2");
  });

  it("uses englishTitle in the API payload and both companion card labels", () => {
    expect(route).toContain("import { getTrending, englishTitle }");
    expect(route).toContain("const title = englishTitle(anime.title);");
    expect(component).toContain("import { englishTitle, type Media }");
    expect(component).toContain("alt={englishTitle(companion.title)}");
    expect(component).toContain("{englishTitle(companion.title)}");
    expect(component).not.toContain("bestTitle(");
  });
});
