import { readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect } from "vitest";

/**
 * The server proxy now requires the signed human cookie for every analytics
 * write. The browser tracker must therefore wait for the same verification
 * event the quote/recommendation/friend widgets use, otherwise a spoofed-Chrome
 * headless fleet would still burn one Proxy invocation per page view.
 *
 * These source-level assertions keep the two halves of that gate in sync.
 */
const tracker = readFileSync(join(process.cwd(), "src/components/AnalyticsTracker.tsx"), "utf8");
const safeJson = readFileSync(join(process.cwd(), "src/lib/safe-json.ts"), "utf8");

describe("AnalyticsTracker human gate", () => {
  it("waits for the shared successful-verification event", () => {
    expect(safeJson).toContain('export const HUMAN_VERIFIED_EVENT = "zyni:human-verified"');
    expect(tracker).toContain("HUMAN_VERIFIED_EVENT");
    expect(tracker).toContain("addEventListener(HUMAN_VERIFIED_EVENT");
  });

  it("checks the client verification flag before creating a session", () => {
    expect(tracker).toContain("HUMAN_VERIFICATION_KEY");
    expect(tracker).toContain("isHumanVerified()");

    const automationIndex = tracker.indexOf("if (isAutomatedBrowser()) return;");
    const humanIndex = tracker.indexOf("if (!fromVerifiedEvent && !isHumanVerified()) return;");
    expect(automationIndex).toBeGreaterThan(-1);
    expect(humanIndex).toBeGreaterThan(automationIndex);
  });
});
