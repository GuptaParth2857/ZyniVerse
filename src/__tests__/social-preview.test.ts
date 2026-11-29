import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * WhatsApp/Instagram cache whatever og:image/twitter:image they can fetch. A
 * localhost URL or a flat square logo on white produced a broken-looking card,
 * so the public social origin and the dark branded image are locked here.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const layout = read("src/app/layout.tsx");
const home = read("src/app/page.tsx");
const card = read("src/app/opengraph-image.tsx");
const dubPage = read("src/app/indian-dubs/[slug]/page.tsx");

function metadataFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return metadataFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("social preview uses the public origin", () => {
  it("sets metadataBase from the social URL, not the local dev URL", () => {
    expect(layout).toContain('process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in"');
    expect(layout).toMatch(/metadataBase:\s*new URL\(SOCIAL_BASE_URL\)/);
    expect(layout).not.toMatch(/metadataBase:\s*new URL\(BASE_URL\)/);
  });

  it("keeps the homepage canonical and OG URL on zyverse.in", () => {
    expect(home).toContain('process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in"');
    expect(home).toMatch(/canonical:\s*SHARE_URL/);
    expect(home).toMatch(/url:\s*SHARE_URL/);
  });

  it("never writes a localhost origin into metadata exports", () => {
    const offenders = metadataFiles(join(process.cwd(), "src", "app")).filter((path) => {
      const source = readFileSync(path, "utf8");
      const hasMetadata = /export const metadata|export (async )?function generateMetadata/.test(source);
      return hasMetadata && source.includes("process.env.NEXT_PUBLIC_BASE_URL");
    });
    expect(offenders).toEqual([]);
  });
});

describe("social preview card", () => {
  it("uses the 3D mark on a dark card, not the flat logo on white", () => {
    expect(card).toContain('"zyniverse-logo-3d.png"');
    expect(card).toContain("linear-gradient(135deg, #08080f 0%, #150a26 52%, #280b3c 100%)");
    expect(card).not.toContain('"/logo.png"');
  });

  it("keeps the 1200x630 card size crawlers expect", () => {
    expect(card).toMatch(/size\s*=\s*\{\s*width:\s*1200,\s*height:\s*630\s*\}/);
  });

  it("gives the dub detail pages the branded card instead of a square logo", () => {
    expect(dubPage).toContain('images: [{ url: "/opengraph-image", width: 1200, height: 630');
    expect(dubPage).not.toContain('images: [{ url: `${BASE_URL}/logo.png`');
  });
});
