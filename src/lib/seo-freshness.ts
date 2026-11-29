/**
 * Stable freshness + on-page answer markup for the high-value editorial
 * surfaces (filler hub, watch-order guides, city convention guides).
 *
 * Why this exists:
 * - Reporting `now` for every sitemap entry/JSON-LD node made Google re-crawl
 *   the whole site on every refresh and still leave pages "Crawled - currently
 *   not indexed". A deliberately reviewed date is honest and stable.
 * - FAQPage markup must repeat answers that are actually visible on the page;
 *   BreadcrumbList must repeat the visible breadcrumb trail. Keeping the
 *   builders here makes that alignment easy to review in one place.
 *
 * These are hand-maintained review dates. Bump them only when the copy is
 * genuinely re-checked, not on a build or deploy.
 */

export const LAST_REVIEWED_LABEL = "29 Nov 2026";
export const REVIEWED_AT = "2026-11-29T00:00:00.000Z";

export const WATCH_ORDER_LAST_MODIFIED = new Date(REVIEWED_AT);
export const FILLER_LAST_MODIFIED = new Date(REVIEWED_AT);

// City pages carry a visible "source check: 28 Nov 2026" note. The schema date
// must match that note instead of the general 29 Nov editorial review date.
export const CONVENTION_REVIEWED_LABEL = "28 Nov 2026";
export const CONVENTION_LAST_MODIFIED = new Date("2026-11-28T00:00:00.000Z");

export interface BreadcrumbItem {
  name: string;
  /** Omit for the final, non-linked crumb (matches the visible trail). */
  url?: string;
}

/** Escapes `<` so page copy can never terminate the surrounding JSON-LD script tag. */
export function jsonLd(schema: unknown): string {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

/** BreadcrumbList schema mirroring the visible Home / Section / Page trail. */
export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}

/** A WebPage node that carries the same review date shown to the reader. */
export function reviewedWebPageJsonLd(
  url: string,
  name: string,
  description: string,
  dateModified: Date | string,
) {
  const reviewed =
    typeof dateModified === "string" ? dateModified : dateModified.toISOString();
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    dateModified: reviewed,
    lastReviewed: reviewed,
  };
}
