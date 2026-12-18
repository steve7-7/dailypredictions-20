// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LeagueHub from "./LeagueHub";
import MatchPreviewDetail from "./MatchPreviewDetail";
import { clearPrerenderedMatchManifestCache } from "@/hooks/usePrerenderedMatches";
import { predictionDetailPath, type Prediction } from "@/lib/prediction";
import { MATCH_PREVIEWS } from "@shared/editorial";

function makeMatch(
  id: number,
  leaguePath: string,
  homeTeam: string,
  awayTeam: string,
): Prediction {
  return {
    id,
    start_date: "2026-12-20T16:30:00Z",
    home_team: homeTeam,
    away_team: awayTeam,
    prediction: "1",
    status: "upcoming",
    odds: { "1": 1.8, "2": 2.1 },
    competition_name: leaguePath,
    competition_cluster: "Test",
    federation: "Test",
    season: "Real test venue",
    is_expired: false,
    market: "espn_odds",
    result: "",
    last_update_at: "",
    leaguePath,
    sport: leaguePath.split("/")[0],
  };
}

function manifestResponse(matches: Prediction[]): Response {
  return new Response(
    JSON.stringify({
      version: 1,
      generatedAt: "2026-12-18T12:00:00Z",
      source: "espn-odds",
      matches,
      warnings: [],
    }),
    { headers: { "content-type": "application/json" } },
  );
}

beforeEach(() => {
  sessionStorage.clear();
  clearPrerenderedMatchManifestCache();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  clearPrerenderedMatchManifestCache();
});

describe("editorial page integrations", () => {
  it("filters hub match links to the hub's ESPN league path", async () => {
    const premierLeagueMatch = makeMatch(
      101,
      "soccer/eng.1",
      "Arsenal",
      "Chelsea",
    );
    const nbaMatch = makeMatch(202, "basketball/nba", "Lakers", "Celtics");
    const fetchMock = vi.fn(async (input: unknown) => {
      const href = String(input);
      if (href === "/match-manifest.json") {
        return manifestResponse([premierLeagueMatch, nbaMatch]);
      }
      if (href.includes("/standings")) {
        return new Response(JSON.stringify({}), {
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/leagues/premier-league"]}>
        <Routes>
          <Route path="/leagues/:slug" element={<LeagueHub />} />
        </Routes>
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", {
      name: "Arsenal vs Chelsea",
    });
    expect(link.getAttribute("href")).toBe("/sports-prediction/101/");
    expect(
      screen.queryByRole("link", { name: "Lakers vs Celtics" }),
    ).toBeNull();
    expect(
      await screen.findByText(/ESPN returned no standings rows/),
    ).toBeTruthy();
    expect(screen.getByText("1 eligible match")).toBeTruthy();
    expect(screen.getByText("Arsenal win")).toBeTruthy();
    expect(screen.getByText("1.80 decimal")).toBeTruthy();
    expect(
      screen
        .getByRole("link", {
          name: /Arsenal vs Manchester United: Premier League preview/,
        })
        .getAttribute("href"),
    ).toBe("/match-previews/arsenal-manchester-united-2026-12-20");
  });

  it("links an original preview only to its exact generated ESPN event", async () => {
    const preview = MATCH_PREVIEWS[0];
    const generated = makeMatch(
      preview.espnEventId,
      preview.espnLeaguePath,
      preview.homeTeam,
      preview.awayTeam,
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        if (String(input) === "/match-manifest.json") {
          return manifestResponse([generated]);
        }
        return new Response("not found", { status: 404 });
      }),
    );

    render(
      <MemoryRouter initialEntries={[`/match-previews/${preview.slug}`]}>
        <Routes>
          <Route
            path="/match-previews/:slug"
            element={<MatchPreviewDetail />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", {
      name: /Open generated match data/,
    });
    expect(link.getAttribute("href")).toBe(
      predictionDetailPath({ id: preview.espnEventId }),
    );
    expect(screen.getByText("1.3704")).toBeTruthy();
    expect(screen.getByText("73.0%")).toBeTruthy();
    expect(screen.getByText(preview.statusNote)).toBeTruthy();
    await waitFor(() => {
      expect(
        screen.getByRole("link", {
          name: /Premier League — December fixture amendments/,
        }),
      ).toBeTruthy();
    });
  });

  it("renders soccer standings from ESPN's current nested response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        const href = String(input);
        if (href === "/match-manifest.json") return manifestResponse([]);
        if (href.includes("/standings")) {
          return new Response(
            JSON.stringify({
              children: [
                {
                  name: "2026-27 English Premier League",
                  standings: {
                    name: "overall",
                    entries: [
                      {
                        team: { id: "359", displayName: "Arsenal" },
                        stats: [
                          { name: "rank", value: 1, displayValue: "1" },
                          { name: "wins", displayValue: "10" },
                          { name: "losses", displayValue: "1" },
                          { name: "ties", displayValue: "4" },
                          { name: "points", displayValue: "34" },
                        ],
                      },
                    ],
                  },
                },
              ],
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
        return new Response("not found", { status: 404 });
      }),
    );

    render(
      <MemoryRouter initialEntries={["/leagues/premier-league"]}>
        <Routes>
          <Route path="/leagues/:slug" element={<LeagueHub />} />
        </Routes>
      </MemoryRouter>,
    );

    const team = await screen.findByRole("rowheader", { name: /Arsenal/ });
    const row = team.closest("tr");
    expect(row).not.toBeNull();
    expect(within(row as HTMLTableRowElement).getByText("34")).toBeTruthy();
    expect(within(row as HTMLTableRowElement).getByText("4")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "D" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "PTS" })).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "PCT" })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "GB" })).toBeNull();
    expect(screen.getByText("2026-27 English Premier League")).toBeTruthy();
  });
});
