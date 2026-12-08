/**
 * The league board strip on /sports-prediction.
 *
 * Ported from the uploaded `PredictionsList.board.test.tsx`, re-targeted at
 * this site's page: the source mocked `../services/footballApi` from another
 * codebase — here the board reads `GET /api/predictions`, so `fetch` is the
 * seam. The behavioural contract is unchanged:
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

const fetchMock = vi.fn();

const LIVEDEV = {
  id: 11,
  home_team: "Feyenoord",
  away_team: "VVV-Venlo",
  start_date: "2026-08-30T19:00:00Z",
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
  last_update_at: "2026-08-30T10:00:00Z",
};

const PREMIER = {
  ...LIVEDEV,
  id: 12,
  home_team: "Arsenal",
  away_team: "Chelsea",
  competition_name: "Premier League",
  competition_cluster: "England",
  prediction: "2",
  odds: { "1": 2.4, X: 3.3, "2": 2.9 },
};

const SERIE_A = {
  ...LIVEDEV,
  id: 13,
  home_team: "Inter",
  away_team: "Milan",
  competition_name: "Serie A",
  competition_cluster: "Italy",
};

function mockFeed(rows: object[]) {
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ data: rows }),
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
    fetchMock.mockReset();
    mockFeed([LIVEDEV, PREMIER, SERIE_A]);
    vi.stubGlobal("fetch", fetchMock);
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
    mockFeed([LIVEDEV]);
    const { container } = render(
      <MemoryRouter initialEntries={["/sports-prediction"]}>
        <SportsPrediction />
      </MemoryRouter>,
    );
    await waitFor(() => expect(container.querySelector("[data-prediction-id]")).toBeTruthy());

    expect(screen.queryByRole("group", { name: "Leagues on the board" })).toBeNull();
  });
});
