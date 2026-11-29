import { describe, expect, it } from "vitest";
import {
  breadcrumbJsonLd,
  CONVENTION_LAST_MODIFIED,
  CONVENTION_REVIEWED_LABEL,
  FILLER_LAST_MODIFIED,
  jsonLd,
  LAST_REVIEWED_LABEL,
  reviewedWebPageJsonLd,
  REVIEWED_AT,
  WATCH_ORDER_LAST_MODIFIED,
} from "@/lib/seo-freshness";

describe("SEO freshness anchors", () => {
  it("uses hand-reviewed dates that match the visible labels", () => {
    expect(REVIEWED_AT).toBe("2026-11-29T00:00:00.000Z");
    expect(LAST_REVIEWED_LABEL).toBe("29 Nov 2026");
    expect(WATCH_ORDER_LAST_MODIFIED.toISOString()).toBe(REVIEWED_AT);
    expect(FILLER_LAST_MODIFIED.toISOString()).toBe(REVIEWED_AT);
    expect(CONVENTION_REVIEWED_LABEL).toBe("28 Nov 2026");
    expect(CONVENTION_LAST_MODIFIED.toISOString()).toBe("2026-11-28T00:00:00.000Z");
  });
});

describe("structured-data builders", () => {
  it("escapes `<` so page copy cannot break out of the JSON-LD script tag", () => {
    const html = jsonLd({ text: "</script><script>alert(1)</script>" });
    expect(html).not.toContain("<");
    expect(html).toContain("\\u003c/script>");
  });

  it("matches the visible breadcrumb trail without linking the final crumb", () => {
    const schema = breadcrumbJsonLd([
      { name: "Home", url: "https://zyverse.in" },
      { name: "Watch Orders", url: "https://zyverse.in/watch-order" },
      { name: "Re:Zero" },
    ]);
    expect(schema).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://zyverse.in" },
        { "@type": "ListItem", position: 2, name: "Watch Orders", item: "https://zyverse.in/watch-order" },
        { "@type": "ListItem", position: 3, name: "Re:Zero" },
      ],
    });
  });

  it("carries one review date for both dateModified and lastReviewed", () => {
    const node = reviewedWebPageJsonLd(
      "https://zyverse.in/filler",
      "Anime Filler List",
      "Filler guides",
      FILLER_LAST_MODIFIED,
    );
    expect(node["@id"]).toBe("https://zyverse.in/filler#webpage");
    expect(node.dateModified).toBe(REVIEWED_AT);
    expect(node.lastReviewed).toBe(node.dateModified);
  });
});
