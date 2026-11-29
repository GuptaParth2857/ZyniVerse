import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

/**
 * The prompt must stay a PWA "Add ZyniVerse to your screen" action. A later
 * uncommitted edit replaced it with an always-visible "Open in ZyniVerse /
 * Get app" bar that deep-linked into the APK and pushed people to the Play
 * Store. These guards keep that native-app upsell out.
 */
const source = readFileSync(
  join(process.cwd(), "src/components/InstallPrompt.tsx"),
  "utf8",
);

describe("PWA install prompt", () => {
  it("uses the browser install event and shows the original label", () => {
    expect(source).toContain('"beforeinstallprompt"');
    expect(source).toContain("Add ZyniVerse to your screen");
    expect(source).toContain("await prompt.prompt();");
  });

  it("does not deep-link into the APK or send users to the Play Store", () => {
    expect(source).not.toContain("Open in ZyniVerse");
    expect(source).not.toContain("Get app");
    expect(source).not.toContain("play.google.com");
    expect(source).not.toContain("zyniverse://");
  });

  it("stays hidden until a real install prompt is available", () => {
    expect(source).toContain("if (!prompt || dismissed) return null;");
  });
});
