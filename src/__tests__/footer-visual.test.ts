import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const footer = readFileSync(join(process.cwd(), "src/components/Footer.tsx"), "utf8");
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

describe("footer brand visual", () => {
  it("uses the 3D logo instead of the ZY text mark", () => {
    const visual = footer.slice(
      footer.indexOf('<div className="zft-brand-visual"'),
      footer.indexOf("</section>", footer.indexOf('<div className="zft-brand-visual"'))
    );
    expect(visual).toContain('src="/zyniverse-logo-3d.png"');
    expect(visual).not.toContain(">ZY<");
  });

  it("sizes the logo inside the existing decorative frame", () => {
    expect(css).toMatch(/\.zft-visual-logo\s*\{[\s\S]*?object-fit:\s*contain/);
  });
});
