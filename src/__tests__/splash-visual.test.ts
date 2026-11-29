import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * The splash used to fade the overlay in while its brand mark was still at
 * opacity 0. On a slow first paint (or when CSS arrived late) the user saw the
 * tagline and status text with an empty space where the logo should be. These
 * assertions keep the logo opaque from the very first frame.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const splash = read("src/components/SplashScreen.tsx");
const css = read("src/app/globals.css");
const offlinePage = read("src/app/offline/page.tsx");
const worker = read("public/sw.js");

function keyframe(name: string): string {
  const match = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
  if (!match) throw new Error(`missing @keyframes ${name}`);
  return match[1];
}

describe("splash brand mark stays visible", () => {
  it("is explicitly opaque in the server-rendered markup", () => {
    expect(splash).toContain('className="zv-splash__logo" style={{ opacity: 1 }}');
  });

  it("does not hide the logo behind an opacity entrance animation", () => {
    expect(keyframe("zvSplashLogoIn")).not.toContain("opacity");
    expect(keyframe("zvSplashLogoInMobile")).not.toContain("opacity");
    expect(css).toMatch(/\.zv-splash__logo\s*\{[\s\S]*?opacity:\s*1/);
  });
});

describe("offline branding survives with no connection", () => {
  it("renders the logo on the offline page", () => {
    expect(offlinePage).toContain('src="/zyniverse-logo-3d.png"');
  });

  it("pre-caches the exact logo URL the worker serves", () => {
    expect(worker).toContain('"/zyniverse-logo-3d.png"');
    expect(worker).toContain('"/zyniverse-logo-3d.png", "/favicon.ico"');
  });
});
