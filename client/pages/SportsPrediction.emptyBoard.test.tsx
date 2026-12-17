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
import { fetchEspnOdds } from "@/services/espnDirect";
import type { EspnOddsRow } from "@shared/espnOdds";

vi.mock("@/services/espnDirect", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/espnDirect")>();
  return { ...actual, fetchEspnOdds: vi.fn() };
});

function mockEspnFeed(rows: EspnOddsRow[]) {
  vi.mocked(fetchEspnOdds).mockResolvedValue({
    payload: {
      success: true,
      bookmaker: "demo",
      provider: "demo",
      oddsType: "prematch",
      leagues: [],
      requestedLeagues: [],
      matches: rows,
      warnings: [],
      fetchedAt: "2026-12-17T09:00:00Z",
    },
    source: "api",
  });
}

const PICK: EspnOddsRow = {
  event_id: "44",
  competition_id: null,
  sport: "soccer",
  league: "Eredivisie",
  league_path: "soccer/ned.1",
  home_team: "Feyenoord",
  away_team: "VVV-Venlo",
  home_logo: null,
  away_logo: null,
  kickoff: "2026-10-31T19:00:00Z",
  venue: null,
  home_form: null,
  away_form: null,
  home_record: null,
  away_record: null,
  odds: {
    home: 1.22,
    draw: 6.1,
    away: 12.2,
    spread: null,
    over_under: null,
    over: null,
    under: null,
    provider: "demo",
  },
  is_premium: false,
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
  vi.mocked(fetchEspnOdds).mockReset();
  mockEspnFeed([]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SportsPrediction empty board", () => {
  it("shows the empty panel with a retry when the feed comes back empty", async () => {
    mockEspnFeed([]);

    renderPage();

    await waitFor(() => expect(screen.getByText("No matches found")).toBeTruthy());
    expect(
      within(screen.getByTestId("board-empty")).getByRole("button", { name: "Fetch matches" }),
    ).toBeTruthy();
    // The failure banner is not shown for a healthy-but-empty feed.
    expect(screen.queryByText(/Could not reach live API/)).toBeNull();
  });

  it("explains the failure when the feed is unreachable", async () => {
    vi.mocked(fetchEspnOdds).mockRejectedValue(new Error("Internal Server Error"));

    renderPage();

    await waitFor(() => expect(screen.getByText(/Could not reach live API/)).toBeTruthy());
    expect(screen.getByText("No matches found")).toBeTruthy();
    expect(
      screen.getByText(/The live API is currently unreachable\. Click Fetch matches to retry\./),
    ).toBeTruthy();
  });

  it("renders the cards and hides the empty panel when the feed has picks", async () => {
    mockEspnFeed([PICK]);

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
