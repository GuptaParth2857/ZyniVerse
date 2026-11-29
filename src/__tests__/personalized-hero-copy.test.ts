import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { cleanAnimeDescription } from "@/lib/text";

const hero = readFileSync(
  join(process.cwd(), "src/components/PersonalizedHero.tsx"),
  "utf8"
);
const hero3d = readFileSync(
  join(process.cwd(), "src/components/Hero3D.tsx"),
  "utf8"
);

describe("personalized hero copy", () => {
  it("strips AniList HTML and decodes entities", () => {
    expect(
      cleanAnimeDescription(
        "<p>Amona&#039;s a <i>dark</i> summoner.&nbsp; Roni&apos;s a priest.</p>"
      )
    ).toBe("Amona's a dark summoner. Roni's a priest.");
  });

  it("drops source notes and keeps a complete sentence", () => {
    const input =
      "Amona’s a dark summoner. Roni’s a devout priest. By all rights, they should hate each other. " +
      "Instead, they end up fast falling for each other. (Source: AniList)";
    expect(cleanAnimeDescription(input)).toBe(
      "Amona’s a dark summoner. Roni’s a devout priest. By all rights, they should hate each other. " +
        "Instead, they end up fast falling for each other."
    );
  });

  it("truncates at a word boundary instead of cutting mid-word", () => {
    const input = "Word ".repeat(80).trim();
    const out = cleanAnimeDescription(input, 40);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(41);
    expect(input.startsWith(out.slice(0, -1))).toBe(true);
  });

  it("uses natural recommendation copy and the clean description helper", () => {
    expect(hero).toContain("cleanAnimeDescription(active.description)");
    expect(hero).toContain("Because you’re into");
    expect(hero).not.toContain("Because you watched");
    expect(hero).not.toContain("stripHtml");
  });

  it("presents score and episode count as scannable chips", () => {
    expect(hero).toContain("/ 10");
    expect(hero).toContain("{active.episodes} eps");
    expect(hero).toContain("View details");
  });

  it("keeps the three floating cards above the personalized overlay", () => {
    expect(hero3d).toContain("relative z-30 hidden h-[500px]");
    expect(hero).toContain("lg:pr-[28rem]");
  });
});
