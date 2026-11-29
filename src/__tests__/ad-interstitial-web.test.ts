import { readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect } from "vitest";

/**
 * The web interstitial is the browser counterpart of the APK's frequency-capped
 * ad modal. It must stay prod-only, verified-human-only, and dismissible after
 * 5 seconds — otherwise extra inventory turns into invalid traffic or a UX bug.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const interstitial = read("src/components/AdInterstitial.tsx");
const ads = read("src/lib/ads.ts");
const banner = read("src/components/AdBanner.tsx");
const deferred = read("src/components/DeferredWidgets.tsx");

describe("web interstitial", () => {
  it("matches the APK timing and frequency caps", () => {
    expect(interstitial).toContain("const CLOSE_DELAY_MS = 5000;");
    expect(interstitial).toContain("const AUTO_CLOSE_MS = 30000;");
    expect(interstitial).toContain("const COOLDOWN_MS = 10 * 60 * 1000;");
    expect(interstitial).toContain("const NAVIGATIONS_BETWEEN_ADS = 5;");
    expect(interstitial).toContain("const MAX_PER_DAY = 3;");
  });

  it("never runs for dev, bots, headless browsers, premium users or unverified visitors", () => {
    expect(interstitial).toContain("adsEnabled()");
    expect(interstitial).toContain("shouldShowAds(user)");
    expect(interstitial).toContain("verified");
    expect(interstitial).toContain("HUMAN_VERIFIED_EVENT");
    expect(interstitial).toContain("hasBotCookie()");
    expect(interstitial).toContain("isAutomatedBrowser()");
  });

  it("skips verification, auth, video and editor routes", () => {
    for (const route of ["/verify-human", "/login", "/watch", "/embed", "/forum/create"]) {
      expect(interstitial).toContain(`"${route}"`);
    }
  });

  it("renders the dedicated interstitial ad slot", () => {
    expect(interstitial).toContain('placement="interstitial"');
    expect(ads).toContain('type: "interstitial"');
    expect(ads).toContain('location: "interstitial"');
    // Live DB configs created before this slot must not leave an empty modal.
    expect(banner).toContain('placement === "interstitial"');
  });

  it("stays out of the critical bundle", () => {
    expect(deferred).toContain('import("./AdInterstitial")');
    expect(deferred).toContain("{ ssr: false }");
  });
});
