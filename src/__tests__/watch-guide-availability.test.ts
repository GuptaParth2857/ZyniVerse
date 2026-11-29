import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const page = readFileSync(
  join(process.cwd(), "src/app/watch/[slug]/page.tsx"),
  "utf8"
);

describe("watch guide upstream availability", () => {
  it("renders a temporary unavailable state instead of a 500 on AniList rate limits", () => {
    expect(page).toContain('import { connection } from "next/server"');
    expect(page).toContain("err instanceof AniListUnavailableError");
    expect(page).toContain("return <AnimeUnavailableCard href={`/watch/${mediaId}`} />;");
  });

  it("does not cache the temporary state in the permanent ISR entry", () => {
    const component = page.slice(page.indexOf("export default async function WatchGuidePage"));
    const unavailableIndex = component.indexOf("err instanceof AniListUnavailableError");
    const connectionIndex = component.indexOf("await connection()", unavailableIndex);
    expect(unavailableIndex).toBeGreaterThan(-1);
    expect(connectionIndex).toBeGreaterThan(unavailableIndex);
    expect(connectionIndex - unavailableIndex).toBeLessThan(300);
  });

  it("keeps missing anime as a clean 404 and hides metadata while unavailable", () => {
    expect(page).toContain("if (!media) notFound();");
    expect(page).toContain('return { robots: { index: false, follow: false } };');
  });
});
