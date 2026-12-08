/**
 * The board's empty slot on /sports-prediction.
 *
 * Ported from the uploaded `PredictionsList.emptyBoard.test.tsx`, re-targeted
 * at this site. The source pinned a three-way decision that involved the other
 * codebase's Sure Bets feed (a Supabase-backed second source this site does
 * not have). The honest-empty contract that carries over is:
 *
 *   1. empty feed → the empty panel appears with a retry action, never a
 *      blank slot;
 *   2. feed unreachable → the failure banner and the panel's unreachable
 *      wording appear together, so the reader knows *why* it is empty;
 *   3. feed has picks → cards render and the empty panel stays gone.
 */
// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const fetchMock = vi.fn();

const PICK = {
  id: 44,
  home_team: "Feyenoord",
  away_team: "VVV-Venlo",
  start_date: "2026-10-31T19:00:00Z",
  competition_name: "Eredivisie",
  competition_cluster: "Netherlands",
  federation: "Worldwide",
  season: "2026/2027",
  prediction: "1",
  odds: { "1": 1.22, X: 6.1, "2": 12.2 },
  market: "classic",
  status: "upcoming",
  is_expired: false,
  result: "",
  last_update_at: "2026-10-31T10:00:00Z",
};

const { default: SportsPrediction } = await import("./SportsPrediction");

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/sports-prediction"]}>
      <SportsPrediction />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SportsPrediction empty board", () => {
  it("shows the empty panel with a retry when the feed comes back empty", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });

    renderPage();

    await waitFor(() => expect(screen.getByText("No matches found")).toBeTruthy());
    expect(
      within(screen.getByTestId("board-empty")).getByRole("button", { name: "Fetch matches" }),
    ).toBeTruthy();
    // The failure banner is not shown for a healthy-but-empty feed.
    expect(screen.queryByText(/Could not reach live API/)).toBeNull();
  });

  it("explains the failure when the feed is unreachable", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, statusText: "Internal Server Error" });

    renderPage();

    await waitFor(() => expect(screen.getByText(/Could not reach live API/)).toBeTruthy());
    expect(screen.getByText("No matches found")).toBeTruthy();
    expect(
      screen.getByText(/The live API is currently unreachable\. Click Fetch matches to retry\./),
    ).toBeTruthy();
  });

  it("renders the cards and hides the empty panel when the feed has picks", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [PICK] }) });

    const { container } = renderPage();

    await waitFor(() =>
      expect(container.querySelectorAll("[data-prediction-id]").length).toBe(1),
    );
    expect(container.querySelector("[data-prediction-id]")?.getAttribute("data-prediction-id")).toBe(
      "api-44",
    );
    expect(screen.queryByText("No matches found")).toBeNull();
    expect(screen.getByText(/1 matches loaded for/)).toBeTruthy();
  });
});
