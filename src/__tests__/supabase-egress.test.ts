import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import {
  isSupabaseStorageUrl,
  proxyImageUrl,
  unproxyImageUrl,
} from "@/lib/avatar-src";
import { decide } from "@/lib/offline-policy";
import { VERSION } from "../../scripts/build-sw";

const read = (path: string) =>
  readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

const SUPABASE_IMAGE =
  "https://buqfwadeirrfgipdshzm.supabase.co/storage/v1/object/public/profiles/avatars/uuid.jpg";

describe("Supabase egress guards", () => {
  it("routes Supabase images through the resizing proxy and restores originals on write", () => {
    expect(isSupabaseStorageUrl(SUPABASE_IMAGE)).toBe(true);
    expect(isSupabaseStorageUrl("https://zyverse.in/logo.png")).toBe(false);

    const proxied = proxyImageUrl(SUPABASE_IMAGE);
    expect(proxied).toBe(`/api/img?url=${encodeURIComponent(SUPABASE_IMAGE)}&w=640`);
    expect(unproxyImageUrl(proxied)).toBe(SUPABASE_IMAGE);

    const avatar = proxyImageUrl("https://lh3.googleusercontent.com/a/avatar");
    expect(avatar?.startsWith("/api/avatar?url=")).toBe(true);
    expect(unproxyImageUrl(avatar)).toBe("https://lh3.googleusercontent.com/a/avatar");
  });

  it("keeps video URLs out of the image proxy", () => {
    const proxied = proxyImageUrl(
      "https://buqfwadeirrfgipdshzm.supabase.co/storage/v1/object/public/reels/video.mp4",
    );
    // The helper only knows the URL; the field-name filter in prisma.ts is what
    // decides whether to call it. Assert that filter exists and is explicit.
    const prisma = read("src/lib/prisma.ts");
    expect(proxied?.startsWith("/api/img?")).toBe(true);
    expect(prisma).toContain("NON_IMAGE_FIELD = /(video|stream|trailer|source|link|affiliate|ticket|external|portfolio)/i");
    expect(prisma).toContain("isImageField(k)");
    expect(prisma).toContain("$allModels");
  });

  it("never redirects a failed Supabase image fetch back to the metered origin", () => {
    const source = read("src/app/api/img/route.ts");
    expect(source).not.toContain("NextResponse.redirect(raw");
    expect(source).toContain('new NextResponse("Upstream image unavailable", { status: 502 })');
  });

  it("caches the local image proxies without caching private APIs", () => {
    const selfOrigin = "https://zyverse.in";
    for (const path of ["/api/img", "/api/avatar"]) {
      const decision = decide({
        url: new URL(`https://zyverse.in${path}?url=${encodeURIComponent(SUPABASE_IMAGE)}`),
        selfOrigin,
      });
      expect(decision).toEqual({
        strategy: "cache-first",
        cache: "images",
        reason: "image proxy",
      });
    }
    expect(
      decide({ url: new URL("https://zyverse.in/api/watchlist"), selfOrigin }),
    ).toEqual({
      strategy: "passthrough",
      cache: null,
      reason: "private api - never cached",
    });
  });

  it("keeps the generated service worker in step with the proxy rules", () => {
    expect(VERSION).toBe("v10");
    const worker = read("public/sw.js");
    expect(worker).toContain('const VERSION = "v10"');
    expect(worker).toContain('const IMAGE_PROXY_PATHS = ["/api/img","/api/avatar"]');
    expect(worker).toContain('reason: "image proxy"');
  });

  it("uses immutable cache-control on every Supabase upload path", () => {
    const files = [
      "scripts/copy-storage.mjs",
      "scripts/import-posters.mjs",
      "scripts/import-reels.mjs",
      "scripts/restore-media.mjs",
      "scripts/seed-reel.ts",
      "src/app/api/cosplay/upload/route.ts",
      "src/app/api/reels/import/route.ts",
      "src/app/api/upload/blog/route.ts",
      "src/app/api/upload/reel/route.ts",
      "src/app/api/upload/reel/verify/route.ts",
      "src/app/api/upload/route.ts",
      "src/app/api/upload/video/route.ts",
      "src/app/api/upload/watch-party/route.ts",
      "src/app/api/webhooks/ingest/route.ts",
    ];
    for (const file of files) {
      const source = read(file);
      expect(source, file).toContain("max-age=31536000, immutable");
      expect(source, file).not.toMatch(/cacheControl:\s*['"]31536000['"]/);
    }
  });

  it("does not point the curator avatar at the retired project", () => {
    expect(read("src/lib/curator.ts")).not.toContain("qpcafkrtnlokzshrmsnf");
    expect(read("src/lib/curator.ts")).toContain('avatar: "/zyniverse-logo-3d.png"');
  });

  it("sends reel uploads straight to R2 when the bucket is configured", () => {
    const source = read("src/components/ClubReels.tsx");
    expect(source).toContain('presign.mode === "r2"');
    expect(source).toContain("method: \"PUT\"");
    expect(source).toContain("if (!put.ok)");
  });
});
