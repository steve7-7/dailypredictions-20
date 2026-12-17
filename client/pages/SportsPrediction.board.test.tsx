/**
 * The league board strip on /sports-prediction.
 *
 * Ported from the uploaded `PredictionsList.board.test.tsx`, re-targeted at
 * this site's page: the source mocked `../services/footballApi` from another
 * codebase — here the board reads ESPN pre-match odds, so `fetchEspnOdds`
 * (the page's single feed) is the seam. The behavioural contract is unchanged:
 *
 *   1. every league on the feed is listed with its own honest count,
 *   2. picking a chip narrows the grid and a second click clears it while the
 *      strip keeps showing the unfiltered counts,
 *   3. a single-league feed hides the strip entirely.
 */
// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { fetchEspnOdds } from "@/services/espnDirect";
import type { EspnOddsRow } from "@shared/espnOdds";

vi.mock("@/services/espnDirect", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/espnDirect")>();
  return { ...actual, fetchEspnOdds: vi.fn() };
});

function oddsRow(
  row: Partial<EspnOddsRow> &
    Pick<EspnOddsRow, "event_id" | "league" | "home_team" | "away_team">,
): EspnOddsRow {
  return {
    competition_id: null,
    sport: "soccer",
    league_path: "soccer/ned.1",
    home_logo: null,
    away_logo: null,
    kickoff: "2026-08-30T19:00:00Z",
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
    ...row,
  };
}

const LIVEDEV = oddsRow({
  event_id: "11",
  league: "Eredivisie",
  home_team: "Feyenoord",
  away_team: "VVV-Venlo",
});

const PREMIER = oddsRow({
  event_id: "12",
  league: "Premier League",
  league_path: "soccer/eng.1",
  home_team: "Arsenal",
  away_team: "Chelsea",
  odds: {
    home: 2.4,
    draw: 3.3,
    away: 2.9,
    spread: null,
    over_under: null,
    over: null,
    under: null,
    provider: "demo",
  },
});

const SERIE_A = oddsRow({
  event_id: "13",
  league: "Serie A",
  league_path: "soccer/ita.1",
  home_team: "Inter",
  away_team: "Milan",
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

async function renderPage() {
  const utils = render(
    <MemoryRouter initialEntries={["/sports-prediction"]}>
      <SportsPrediction />
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(utils.container.querySelectorAll("[data-prediction-id]").length).toBe(3),
  );
  return utils;
}

const { default: SportsPrediction } = await import("./SportsPrediction");

describe("SportsPrediction league board", () => {
  beforeEach(() => {
    vi.mocked(fetchEspnOdds).mockReset();
    mockEspnFeed([LIVEDEV, PREMIER, SERIE_A]);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("lists every league on the feed with its own count", async () => {
    await renderPage();

    const board = screen.getByRole("group", { name: "Leagues on the board" });
    expect(board.textContent).toContain("3 picks across 3 leagues");
    expect(within(board).getByRole("button", { name: "Eredivisie — 1 pick" })).toBeTruthy();
    expect(within(board).getByRole("button", { name: "Premier League — 1 pick" })).toBeTruthy();
    expect(within(board).getByRole("button", { name: "Serie A — 1 pick" })).toBeTruthy();
    expect(
      within(board).getByRole("button", { name: "All leagues — 3 picks" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("narrows the grid to the picked league and clears on a second click", async () => {
    const { container } = await renderPage();
    const board = screen.getByRole("group", { name: "Leagues on the board" });
    const chip = within(board).getByRole("button", { name: "Premier League — 1 pick" });

    fireEvent.click(chip);
    await waitFor(() => expect(container.querySelectorAll("[data-prediction-id]")).toHaveLength(1));
    expect(container.querySelector("[data-prediction-id]")?.getAttribute("data-prediction-id")).toBe(
      "api-12",
    );
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    // The counts stay honest while the filter is applied.
    expect(board.textContent).toContain("3 picks across 3 leagues");

    fireEvent.click(chip);
    await waitFor(() => expect(container.querySelectorAll("[data-prediction-id]")).toHaveLength(3));
    expect(chip.getAttribute("aria-pressed")).toBe("false");
  });

  it("stays out of the way when the feed carries a single league", async () => {
    mockEspnFeed([LIVEDEV]);
    const { container } = render(
      <MemoryRouter initialEntries={["/sports-prediction"]}>
        <SportsPrediction />
      </MemoryRouter>,
    );
    await waitFor(() => expect(container.querySelector("[data-prediction-id]")).toBeTruthy());

    expect(screen.queryByRole("group", { name: "Leagues on the board" })).toBeNull();
  });
});
