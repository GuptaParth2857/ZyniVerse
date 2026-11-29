import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * `/search` and `/search?sort=TRENDING_DESC` used to render two completely
 * different designs because the default sort value doubled as the landing-page
 * toggle. Sort now changes only the deck order; `view=grid` is the explicit
 * opt-in for the classic results grid.
 */
const source = readFileSync(
  join(process.cwd(), "src/app/search/page.tsx"),
  "utf8",
).replace(/\r\n/g, "\n");

describe("search sort and layout", () => {
  it("does not use the sort value as a layout switch", () => {
    expect(source).not.toContain('sort === "POPULARITY_DESC";');
    expect(source).toContain("!gridView;");
    expect(source).toContain('const gridView = searchParams.get("view") === "grid";');
  });

  it("keeps the landing design but honours the requested order", () => {
    expect(source).toContain('sort === "POPULARITY_DESC"\n        ? getPopular(24)');
    expect(source).toContain('searchMedia({ sort, type: "ANIME", perPage: 24 })');
    expect(source).toContain(
      'text={SORT_OPTIONS.find((s) => s.value === sort)?.label ?? "Most Popular"}',
    );
  });

  it("offers the grid as an explicit view and avoids the duplicate query", () => {
    expect(source).toContain("`/search?view=grid&sort=${encodeURIComponent(sort)}`");
    expect(source).toContain("if (isLanding) return;");
  });
});
