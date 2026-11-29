import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * The Fan Art page refresh must stay cosmetic: filters, likes, sign-in gates,
 * reporting and every original label remain intact. The homepage "Why
 * ZyniVerse?" grid now has eight balanced tiles instead of seven.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const why = read("src/components/WhyZyniVerse.tsx");
const gallery = read("src/components/FanArtGallery.tsx");
const card = read("src/components/FanArtCard.tsx");
const galleryCss = read("src/components/FanArtGallery.module.css");
const cardCss = read("src/components/FanArtCard.module.css");

describe("Why ZyniVerse grid", () => {
  it("has eight distinct real links", () => {
    const links = [...why.matchAll(/link: "(\/[^"]+)"/g)].map((m) => m[1]);
    expect(links).toHaveLength(8);
    expect(new Set(links).size).toBe(8);
  });

  it("adds the character polls tile with a real destination", () => {
    expect(why).toContain('title: "Character Polls"');
    expect(why).toContain('link: "/character-tournaments"');
  });
});

describe("Fan Art Gallery redesign", () => {
  it("uses the dedicated animate-able hero and grid styles", () => {
    expect(gallery).toContain('import styles from "./FanArtGallery.module.css"');
    expect(gallery).toContain("className={styles.hero}");
    expect(gallery).toContain("className={styles.grid}");
    expect(galleryCss).toContain("@keyframes brushFloat");
    expect(galleryCss).toContain("prefers-reduced-motion");
  });

  it("keeps the original copy, sort options and search", () => {
    expect(gallery).toContain("Community Art · Fan Creations");
    expect(gallery).toContain("Fan Art Gallery");
    expect(gallery).toContain("Upload Your Art");
    expect(gallery).toContain("Sign In to Share");
    expect(gallery).toContain("Search by anime...");
    expect(gallery).toContain('value: "popular"');
  });

  it("keeps the sign-in gate on likes and the report action on cards", () => {
    expect(gallery).toContain('href="/login"');
    expect(gallery).toContain("Sign in to like fan art");
    expect(card).toContain('contentType="FANART"');
    expect(card).toContain("ReportButton");
    expect(cardCss).toContain("prefers-reduced-motion");
  });
});
