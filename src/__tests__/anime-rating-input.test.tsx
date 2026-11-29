// @vitest-environment jsdom
import type { AnchorHTMLAttributes } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SubScores } from "@/components/WatchlistProvider";

const mocks = vi.hoisted(() => ({
  rate: vi.fn(async () => true),
  getScore: vi.fn(() => null as number | null),
  getSubScores: vi.fn((): SubScores => ({
    story: null,
    art: null,
    sound: null,
    characters: null,
    enjoyment: null,
  })),
  status: "authenticated" as "authenticated" | "unauthenticated",
}));

vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: mocks.status === "authenticated" ? { user: {} } : null,
    status: mocks.status,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("@/components/WatchlistProvider", () => ({
  useWatchlist: () => ({
    getScore: mocks.getScore,
    getSubScores: mocks.getSubScores,
    rate: mocks.rate,
  }),
}));

import AnimeRatingInput from "@/components/AnimeRatingInput";

const emptySubs = () => ({
  story: null,
  art: null,
  sound: null,
  characters: null,
  enjoyment: null,
});

const pick = (label: string, value: number) =>
  fireEvent.click(screen.getByRole("button", { name: `${label} ${value} out of 10` }));

const saveButton = () => screen.getByRole("button", { name: "Save rating" }) as HTMLButtonElement;

beforeEach(() => {
  mocks.status = "authenticated";
  mocks.rate.mockClear();
  mocks.getScore.mockReturnValue(null);
  mocks.getSubScores.mockReturnValue(emptySubs());
});

afterEach(() => cleanup());

describe("Your Rating score buttons", () => {
  it("selects visually but waits for the Save button before writing", async () => {
    render(<AnimeRatingInput mediaId={195604} />);
    const nine = screen.getByRole("button", { name: "Story 9 out of 10" });

    // Touch browsers can fire mouseenter right before click. That preview must
    // not be mistaken for an already-selected value.
    fireEvent.mouseEnter(nine);
    fireEvent.click(nine);

    await waitFor(() => expect(nine.getAttribute("aria-pressed")).toBe("true"));
    expect(nine.style.backgroundColor).toBe("rgb(16, 185, 129)");
    fireEvent.mouseLeave(nine);
    expect(nine.getAttribute("aria-pressed")).toBe("true");

    expect(mocks.rate).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(true);

    pick("Art", 8);
    pick("Sound", 7);
    pick("Characters", 6);
    pick("Enjoyment", 5);

    expect(saveButton().disabled).toBe(false);
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
    expect(mocks.rate).not.toHaveBeenCalled();

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.rate).toHaveBeenCalledWith(
        195604,
        7,
        "ANIME",
        expect.objectContaining({
          story: 9,
          art: 8,
          sound: 7,
          characters: 6,
          enjoyment: 5,
        }),
      ),
    );
    expect(await screen.findByText("Saved to your list.")).toBeTruthy();
  });

  it("keeps edits local until Save, including clearing a score", async () => {
    mocks.getSubScores.mockReturnValue({
      story: 10,
      art: 9,
      sound: 8,
      characters: 7,
      enjoyment: 6,
    });
    mocks.getScore.mockReturnValue(8);
    render(<AnimeRatingInput mediaId={195604} />);
    pick("Story", 9);
    pick("Art", 8);
    pick("Sound", 7);
    pick("Characters", 6);
    pick("Enjoyment", 5);
    expect(saveButton().disabled).toBe(false);

    const nine = screen.getByRole("button", { name: "Story 9 out of 10" });
    fireEvent.click(nine);
    await waitFor(() => expect(nine.getAttribute("aria-pressed")).toBe("false"));
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByText("Rate all 5 categories to save.")).toBeTruthy();
    expect(mocks.rate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Clear rating" }));
    expect(screen.getByRole("button", { name: "Story 10 out of 10" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
    expect(saveButton().disabled).toBe(false);

    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(mocks.rate).toHaveBeenCalledWith(
        195604,
        null,
        "ANIME",
        expect.objectContaining({ story: null, art: null, sound: null, characters: null, enjoyment: null }),
      ),
    );
  });

  it("asks a signed-out user to sign in only when they press Save", async () => {
    mocks.status = "unauthenticated";
    render(<AnimeRatingInput mediaId={195604} />);
    pick("Story", 8);
    pick("Art", 8);
    pick("Sound", 8);
    pick("Characters", 8);
    pick("Enjoyment", 8);

    expect(screen.getByRole("button", { name: "Art 8 out of 10" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(mocks.rate).not.toHaveBeenCalled();

    fireEvent.click(saveButton());
    expect(await screen.findByText("Sign in to save your rating.")).toBeTruthy();
    expect(mocks.rate).not.toHaveBeenCalled();
  });
});
