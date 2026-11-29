import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

interface RedirectRule {
  source: string;
  destination: string;
  permanent?: boolean;
  has?: Array<{ type: string; value: string }>;
}

/**
 * Search Console's "Not found (404)" and "Page with redirect" reports are fed
 * by stale URLs that Google fetched before the canonicalisation rules shipped
 * (/hi, /te, /ta, ws.zyverse.in, /$, /&). These tests keep every one of those
 * aliases pointing at the canonical host in a single permanent hop. A deleted
 * profile is intentionally absent: a real 404 is the correct answer there.
 */
async function redirectRules(): Promise<RedirectRule[]> {
  const redirects = nextConfig.redirects;
  if (typeof redirects !== "function") {
    throw new Error("next.config.ts must export async redirects()");
  }
  return (await redirects()) as RedirectRule[];
}

const LEGACY_SOURCES = [
  "/hi",
  "/hi/:path*",
  "/te",
  "/te/:path*",
  "/ta",
  "/ta/:path*",
  "/$",
  "/&",
];

describe("Search Console redirect cleanup", () => {
  it("sends every legacy locale and stray-symbol URL straight to the canonical homepage", async () => {
    const rules = await redirectRules();
    for (const source of LEGACY_SOURCES) {
      const match = rules.find((rule) => rule.source === source);
      expect(match, `missing redirect for ${source}`).toBeDefined();
      expect(match?.permanent).toBe(true);
      expect(match?.destination).toBe("https://zyverse.in/");
    }
  });

  it("consolidates the old comic-con slug into the curated city guide", async () => {
    const rules = await redirectRules();
    expect(rules).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: "/conventions/comic-con-hyderabad",
          destination: "/conventions/hyderabad/2026",
          permanent: true,
        }),
      ])
    );
  });

  it("keeps host-level canonicalisation for ws and www", async () => {
    const rules = await redirectRules();
    const hostValue = (rule: RedirectRule) => rule.has?.map((entry) => entry.value).join(",") ?? "";

    expect(
      rules.some(
        (rule) => hostValue(rule).includes("ws.zyverse.in") &&
          rule.destination === "https://zyverse.in/:path*" &&
          rule.permanent === true
      )
    ).toBe(true);
    expect(
      rules.some(
        (rule) => hostValue(rule).includes("www.zyverse.in") &&
          rule.destination === "https://zyverse.in/:path*" &&
          rule.permanent === true
      )
    ).toBe(true);
  });
});
