import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * The anime trailer modal used to animate a transform on the cross-origin
 * YouTube iframe's ancestor and stacked a heavy backdrop blur on top. That
 * combination made the video surface paint blank while audio kept playing.
 */
const read = (path: string) =>
  readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

const css = read("src/app/anime/[id]/anime-detail.module.css");
const client = read("src/app/anime/[id]/detail-client.tsx");

describe("anime trailer modal", () => {
  it("opens the modal with an opacity-only entrance", () => {
    const keyframe = css.match(/@keyframes modalIn\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(keyframe).toContain("opacity: 0;");
    expect(keyframe).toContain("opacity: 1;");
    expect(keyframe).not.toContain("transform:");
    expect(keyframe).not.toContain("scale(");
    expect(keyframe).not.toContain("translateY(");
  });

  it("keeps the backdrop blur light enough for the iframe to composite", () => {
    const backdrop = css.match(/\.modalBackdrop\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(backdrop).toMatch(/backdrop-filter:\s*blur\(4px\)/);
  });

  it("portals the modal out of the animated page wrapper", () => {
    expect(client).toContain("<ModalPortal>");
    expect(client).toContain("z-[120]");
  });

  it("keeps the privacy-friendly, fullscreen-capable embed", () => {
    expect(client).toContain("youtube-nocookie.com/embed/");
    expect(client).toContain("autoplay=1");
    expect(client).toContain("allowFullScreen");
    expect(client).toContain('title="Trailer"');
  });
});
