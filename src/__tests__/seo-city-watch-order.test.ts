import { readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect } from "vitest";
import {
  CONVENTION_CITY_PAGES,
  getConventionCityPage,
} from "@/lib/convention-city-pages";
import robots from "@/app/robots";

/**
 * Search Console showed impressions without clicks for non-brand queries such
 * as "re zero watch order" and "comic con hyderabad 2026". The fix must stay
 * cheap: fixed prerendered URLs, source-backed Event data and on-page FAQs —
 * never an unbounded /conventions/[id] crawl or invented dates.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const watchOrderPage = read("src/app/watch-order/[id]/page.tsx");
const cityPage = read("src/app/conventions/[id]/[year]/page.tsx");
const fillerPage = read("src/app/filler/page.tsx");
const conventionsHub = read("src/app/conventions/page.tsx");
const sitemap = read("src/app/sitemap.ts");
const nextConfig = read("next.config.ts");

describe("watch-order structured answers", () => {
  it("combines HowTo and FAQPage structured data on every guide", () => {
    expect(watchOrderPage).toContain('"@context": "https://schema.org"');
    expect(watchOrderPage).toContain('"@graph"');
    expect(watchOrderPage).toContain('"@type": "HowTo"');
    expect(watchOrderPage).toContain('"@type": "FAQPage"');
    expect(watchOrderPage).toContain('"@type": "HowToStep"');
    expect(watchOrderPage).toContain('"@type": "Question"');
    expect(watchOrderPage).toContain('buildWatchOrderFaqs');
  });

  it("keeps the FAQ answers visible on the page, not only in JSON-LD", () => {
    expect(watchOrderPage).toContain('aria-labelledby="watch-order-faq-heading"');
    expect(watchOrderPage).toContain('{faqs.map((faq) => (');
  });

  it("publishes a stable lastModified instead of a fake 'now'", () => {
    expect(sitemap).toContain("WATCH_ORDER_LAST_MODIFIED");
    expect(sitemap).toContain("lastModified: WATCH_ORDER_LAST_MODIFIED");
  });

  it("mirrors the visible breadcrumb and review date in schema", () => {
    expect(watchOrderPage).toContain("breadcrumbJsonLd([");
    expect(watchOrderPage).toContain('{ name: "Watch Orders", url:');
    expect(watchOrderPage).toContain("reviewedWebPageJsonLd(");
    expect(watchOrderPage).toContain("WATCH_ORDER_LAST_MODIFIED");
    expect(watchOrderPage).toContain("Last reviewed {LAST_REVIEWED_LABEL}");
    expect(watchOrderPage).toContain("jsonLd(watchOrderJsonLd)");
  });
});

describe("filler hub structured answers", () => {
  it("publishes FAQPage, breadcrumb and review data from the visible copy", () => {
    expect(fillerPage).toContain('"@type": "FAQPage"');
    expect(fillerPage).toContain("FILLER_FAQS.map((faq) => ({");
    expect(fillerPage).toContain("{FILLER_FAQS.map((faq) => (");
    expect(fillerPage).toContain("breadcrumbJsonLd([");
    expect(fillerPage).toContain("reviewedWebPageJsonLd(");
    expect(fillerPage).toContain("jsonLd(fillerJsonLd)");
    expect(fillerPage).toContain("Last reviewed {LAST_REVIEWED_LABEL}");
    expect(sitemap).toContain("lastModified: FILLER_LAST_MODIFIED");
  });

  it("keeps the visible answers identical to the schema answers", () => {
    for (const answer of [
      "Are filler episodes always bad?",
      "Where does ZyniVerse get filler data?",
      "Should I skip mixed episodes?",
    ]) {
      expect(fillerPage).toContain(`question: "${answer}"`);
    }
    expect(fillerPage).toContain("acceptedAnswer: { \"@type\": \"Answer\", text: faq.answer }");
  });
});

describe("city + year convention guides", () => {
  it("covers the zero-click city queries with curated slugs", () => {
    const keywords = CONVENTION_CITY_PAGES.flatMap((page) => page.keywords);
    for (const query of [
      "comic con hyderabad 2026",
      "comic con delhi 2026",
      "anime events in bangalore 2026",
      "comic con chennai 2026",
    ]) {
      expect(keywords).toContain(query);
    }
    expect(CONVENTION_CITY_PAGES).toHaveLength(5);
    expect(getConventionCityPage("hyderabad", 2026)?.displayName).toBe("Hyderabad");
    expect(getConventionCityPage("hyderabad", 2025)).toBeUndefined();
  });

  it("prerenders only the fixed city/year combination", () => {
    expect(cityPage).toContain("generateStaticParams");
    expect(cityPage).toContain("id: page.slug");
    expect(cityPage).toContain("year: String(page.year)");
    expect(cityPage).toContain("export const dynamicParams = false;");
    expect(cityPage).toContain('export const dynamic = "force-static";');
    expect(cityPage).toContain("export const revalidate = 604800;");
  });

  it("uses only organiser-verified Event data plus FAQ schema", () => {
    expect(cityPage).toContain('"@type": "FAQPage"');
    expect(cityPage).toContain('"@type": "Event"');
    expect(cityPage).toContain("getConventions(");
    expect(cityPage).toContain("eventJsonLd");
    expect(cityPage).toContain("aria-labelledby=\"city-faq-heading\"");
  });

  it("mirrors the city breadcrumb and the visible 28 Nov source check", () => {
    expect(cityPage).toContain("breadcrumbJsonLd([");
    expect(cityPage).toContain('{ name: "Conventions", url:');
    expect(cityPage).toContain("reviewedWebPageJsonLd(");
    expect(cityPage).toContain("CONVENTION_LAST_MODIFIED");
    expect(cityPage).toContain("source check: 28 Nov 2026");
    expect(sitemap).toContain("lastModified: CONVENTION_LAST_MODIFIED");
  });

  it("is discoverable from the convention hub and the sitemap", () => {
    expect(conventionsHub).toContain("CONVENTION_CITY_PAGES");
    expect(conventionsHub).toContain("/conventions/${page.slug}/${page.year}");
    expect(sitemap).toContain("CONVENTION_CITY_PAGES");
    expect(sitemap).toContain("...conventionCityPages");
  });

  it("consolidates the old comic-con slug into the curated city guide", () => {
    expect(nextConfig).toContain('source: "/conventions/comic-con-hyderabad"');
    expect(nextConfig).toContain('destination: "/conventions/hyderabad/2026"');
  });

  it("stays crawlable for discovery engines", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const wildcard = rules.find((rule) => rule.userAgent === "*");
    const disallow = (
      Array.isArray(wildcard?.disallow) ? wildcard?.disallow : [wildcard?.disallow]
    ) as (string | undefined)[];
    expect(disallow).not.toContain("/conventions/");
  });
});
