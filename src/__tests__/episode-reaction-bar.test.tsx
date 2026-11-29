// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  status: "authenticated" as "authenticated" | "unauthenticated",
}));

vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: mocks.status === "authenticated" ? { user: { id: "u1" } } : null,
    status: mocks.status,
  }),
}));

import EpisodeReactionBar from "@/components/EpisodeReactionBar";

const jsonResponse = (data: unknown, ok = true): Response =>
  ({ ok, json: async () => data }) as Response;

afterEach(() => {
  cleanup();
});

describe("EpisodeReactionBar", () => {
  beforeEach(() => {
    mocks.status = "authenticated";
  });

  it("posts a reaction and shows the returned count immediately", async () => {
    vi.mocked(fetch).mockImplementation(async (_input, init) =>
      init?.method === "POST"
        ? jsonResponse({ counts: { hype: 1 }, mine: "hype", total: 1 })
        : jsonResponse({ counts: {}, mine: null, total: 0 }),
    );

    render(<EpisodeReactionBar mediaId={189123} episode={4} />);
    const hype = await screen.findByRole("button", { name: /🔥/ });
    fireEvent.click(hype);

    await waitFor(() => expect(hype.textContent).toContain("1"));
    expect(fetch).toHaveBeenCalledWith(
      "/api/episodes/189123/4",
      expect.objectContaining({ method: "POST" }),
    );
    expect(hype.className).toContain("border-[var(--color-magenta)]");
  });

  it("shows visible feedback instead of silently ignoring a signed-out click", async () => {
    mocks.status = "unauthenticated";
    vi.mocked(fetch).mockImplementation(async () =>
      jsonResponse({ counts: {}, mine: null, total: 0 }),
    );

    render(<EpisodeReactionBar mediaId={189123} episode={4} />);
    const wow = await screen.findByRole("button", { name: /😮/ });
    fireEvent.click(wow);

    expect(await screen.findByText("Sign in to react first.")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1); // only the initial count fetch
    expect(vi.mocked(fetch).mock.calls[0][1]).toBeUndefined();
  });
});
