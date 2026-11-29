import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import {
  DAILY_PUBLIC_CACHE_CONTROL,
  PUBLIC_API_CACHE_CONTROL,
  withDailyPublicCache,
  withPublicCache,
} from "@/lib/api-cache";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("free-tier cache guards", () => {
  it("marks successful public responses for the CDN but never errors", () => {
    const ok = withPublicCache(
      new Response("{}", { headers: { "Content-Type": "application/json" } })
    );
    expect(ok.headers.get("Cache-Control")).toBe(PUBLIC_API_CACHE_CONTROL);

    const unavailable = withPublicCache(new Response("{}", { status: 503 }));
    expect(unavailable.headers.get("Cache-Control")).toBeNull();
  });

  it("bounds daily puzzle staleness to five minutes", () => {
    const res = withDailyPublicCache(new Response("{}"));
    expect(res.headers.get("Cache-Control")).toBe(DAILY_PUBLIC_CACHE_CONTROL);
    expect(DAILY_PUBLIC_CACHE_CONTROL).toContain("s-maxage=300");

    const unavailable = withDailyPublicCache(new Response("{}", { status: 503 }));
    expect(unavailable.headers.get("Cache-Control")).toBeNull();
  });

  it("caches the two previously uncached public config GETs", () => {
    for (const path of [
      "src/app/api/push/key/route.ts",
      "src/app/api/stripe/config/route.ts",
    ]) {
      expect(read(path), path).toContain("withPublicCache(");
    }
  });

  it("uses the short daily TTL for every rotating puzzle GET", () => {
    for (const path of [
      "src/app/api/games/guess-ost/route.ts",
      "src/app/api/games/guess-plot/route.ts",
      "src/app/api/games/silhouette/route.ts",
    ]) {
      expect(read(path), path).toContain("withDailyPublicCache(");
      expect(read(path), path).not.toContain("withPublicCache(");
    }
  });

  it("leaves stateful GETs out of every shared cache", () => {
    for (const path of [
      "src/app/api/verify-human/route.ts",
      "src/app/api/voice-lines/random/route.ts",
      "src/app/api/quiz/generate/route.ts",
    ]) {
      expect(read(path), path).not.toContain("withPublicCache(");
      expect(read(path), path).not.toContain("withDailyPublicCache(");
    }
  });
});
