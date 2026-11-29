// @vitest-environment jsdom
import type { ImgHTMLAttributes } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "fs";
import { join } from "path";
import { afterEach, describe, expect, it, vi } from "vitest";
import MomentMaker from "@/components/MomentMaker";

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}));
vi.mock("next/image", () => ({
  default: (_props: ImgHTMLAttributes<HTMLImageElement>) => <div data-testid="cover" />,
}));
vi.mock("@/components/MomentCard", () => ({
  default: () => <div data-testid="moment-preview" />,
}));
vi.mock("@/lib/moment-canvas", () => ({ generateMomentPng: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

const source = readFileSync(
  join(process.cwd(), "src/components/MomentMaker.tsx"),
  "utf8",
).replace(/\r\n/g, "\n");

afterEach(() => cleanup());

describe("Create Moment modal", () => {
  it("never animates a transform on the iframe-style blurred panel", () => {
    expect(source).not.toContain("y: 24");
    expect(source).not.toContain("scale: 0.97");
    expect(source).toContain("initial={false}");
    expect(source).toContain("onClick={onClose}");
    expect(source).toContain("e.stopPropagation()");
  });

  it("portals the fixed overlay out of the animated page wrapper", () => {
    expect(source).toContain("<ModalPortal>");
    expect(source).toContain("z-[120]");
  });

  it("paints the form immediately when opened", () => {
    render(
      <MomentMaker
        isOpen
        onClose={() => undefined}
        animeId={195604}
        animeTitle="Black Clover 2nd Season"
      />,
    );
    expect(screen.getByText("Create Moment")).toBeTruthy();
    expect(screen.getByText(/Quote/)).toBeTruthy();
    expect(screen.getByText(/Character/)).toBeTruthy();
    expect(screen.getByText("Close ✕")).toBeTruthy();
    expect(screen.getByText("Create Moment").closest(".fixed")?.parentElement).toBe(document.body);
  });
});
