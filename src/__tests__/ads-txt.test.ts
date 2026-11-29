import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

const adsTxt = read("public/ads.txt");
const layout = read("src/app/layout.tsx");

describe("ads.txt authorization", () => {
  it("declares the AdSense publisher ID without the ca- product prefix", () => {
    const googleLines = adsTxt
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("google.com,"));

    expect(googleLines).toContain(
      "google.com, pub-5241033119281791, DIRECT, f08c47fec0942fa0",
    );
    expect(adsTxt).not.toContain("google.com, ca-pub-");
  });

  it("keeps the ad-serving script on the ca-pub client ID", () => {
    expect(layout).toContain(
      "adsbygoogle.js?client=ca-pub-5241033119281791",
    );
  });

  it("preserves the other declared ad networks", () => {
    expect(adsTxt).toContain("adsterra.com, ParthGupta2857, DIRECT");
    expect(adsTxt).toContain("highperformanceformat.com, ParthGupta2857, DIRECT");
    expect(adsTxt).toContain("effectivecpmnetwork.com, ParthGupta2857, DIRECT");
  });
});
