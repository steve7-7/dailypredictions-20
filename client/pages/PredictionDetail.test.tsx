// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { Prediction } from "@/components/predictions/PredictionCard";
import {
  predictionLiveDetailPath,
  savePredictionSnapshot,
} from "@/lib/prediction";
import { clearEspnDirectCaches } from "@/services/espnDirect";
import { clearPrerenderedMatchManifestCache } from "@/hooks/usePrerenderedMatches";
import type { EspnOddsRow } from "@shared/espnOdds";

const { default: PredictionDetail } = await import("./PredictionDetail");
const { default: SportsPrediction } = await import("./SportsPrediction");

const SAMPLE_ESPN_SUMMARY = {
  header: {
    id: "401910117",
    league: {
      name: "National Basketball Association",
      logos: [{ href: "https://a.espncdn.com/nba.png" }],
    },
    competitions: [
      {
        date: "2026-12-17T00:00Z",
        status: { type: { state: "pre", shortDetail: "12/16 - 7:00 PM EST" } },
        competitors: [
          {
            homeAway: "home",
            record: [{ type: "total", summary: "18-8" }],
            team: {
              displayName: "Boston Celtics",
              logos: [{ href: "https://a.espncdn.com/bos.png" }],
            },
          },
          {
            homeAway: "away",
            record: [{ type: "total", summary: "5-20" }],
            team: {
              displayName: "Washington Wizards",
              logos: [{ href: "https://a.espncdn.com/wsh.png" }],
            },
          },
        ],
      },
    ],
  },
  gameInfo: {
    venue: {
      fullName: "TD Garden",
      address: { city: "Boston", state: "MA" },
    },
  },
  predictor: {
    homeTeam: { gameProjection: "87.4" },
    awayTeam: { gameProjection: "12.6" },
  },
  pickcenter: [
    {
      spread: -11.5,
      overUnder: 217.5,
      homeTeamOdds: { moneyLine: -543 },
      awayTeamOdds: { moneyLine: 409 },
    },
  ],
  lastFiveGames: [
    {
      team: { displayName: "Boston Celtics" },
      events: [
        {
          id: "g1",
          gameDate: "2026-12-06T00:30Z",
          atVs: "@",
          score: "117-103",
          gameResult: "W",
          opponent: { displayName: "Detroit Pistons" },
        },
      ],
    },
  ],
  injuries: [
    {
      team: { displayName: "Boston Celtics" },
      injuries: [
        {
          status: "Out",
          athlete: { displayName: "Derrick White" },
          details: { type: "Rest" },
        },
      ],
    },
  ],
};

const STATE_PREDICTION: Prediction = {
  id: 401910117,
  start_date: "2026-12-17T00:00Z",
  home_team: "Boston Celtics",
  away_team: "Washington Wizards",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.184, "2": 5.09 },
  competition_name: "National Basketball Association",
  competition_cluster: "Basketball",
  federation: "Basketball",
  season: "TD Garden",
  is_expired: false,
  market: "espn_odds",
  result: "",
  last_update_at: "",
  leaguePath: "basketball/nba",
  spread: -11.5,
  overUnder: 217.5,
};

const ARSENAL_PREDICTION: Prediction = {
  ...STATE_PREDICTION,
  id: 44,
  start_date: "2026-12-20T16:30:00Z",
  home_team: "Arsenal",
  away_team: "Chelsea",
  odds: { "1": 1.8, X: 3.4, "2": 4.2 },
  competition_name: "Premier League",
  competition_cluster: "Soccer",
  federation: "UEFA",
  leaguePath: "soccer/eng.1",
  spread: null,
  overUnder: null,
};

function manifestResponse(matches: Prediction[]): Response {
  return new Response(
    JSON.stringify({
      version: 1,
      generatedAt: "2026-12-16T19:00:00Z",
      source: "espn-odds",
      matches,
      warnings: [],
    }),
    { headers: { "content-type": "application/json" } },
  );
}

beforeEach(() => {
  sessionStorage.clear();
  clearEspnDirectCaches();
  clearPrerenderedMatchManifestCache();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  clearEspnDirectCaches();
  clearPrerenderedMatchManifestCache();
});

describe("PredictionDetail (/sports-prediction/:id)", () => {
  it("uses manifest data during navigation and enriches it without touching Supabase", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url) === "/match-manifest.json") {
        return manifestResponse([STATE_PREDICTION]);
      }
      if (String(url).startsWith("/api/matches/summary")) {
        return new Response(JSON.stringify(SAMPLE_ESPN_SUMMARY), {
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/sports-prediction/401910117",
            search: "?league=basketball%2Fnba",
            state: {
              prediction: {
                ...STATE_PREDICTION,
                home_team: "Stale Router Team",
                odds: { "1": 99 },
              },
            },
          },
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
    expect(screen.getAllByText("1.18").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("5.09")).toBeTruthy();
    expect(screen.queryByText("Stale Router Team")).toBeNull();
    expect(screen.queryByText(/^Last updated/)).toBeNull();

    await waitFor(() =>
      expect(screen.getByText("ESPN Matchup Predictor")).toBeTruthy(),
    );
    expect(screen.getByText(/87\.4%/)).toBeTruthy();
    expect(screen.getByText(/TD Garden · Boston, MA/)).toBeTruthy();
    expect(screen.getByText("Detroit Pistons")).toBeTruthy();
    expect(screen.getByText("Derrick White")).toBeTruthy();
    expect(
      fetchMock.mock.calls.every((c) => !String(c[0]).includes("supabase")),
    ).toBe(true);
  });

  it("hydrates a generated match from the manifest and enriches it from ESPN", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href === "/match-manifest.json") {
        return manifestResponse([STATE_PREDICTION]);
      }
      if (href.startsWith("/api/matches/summary")) {
        return new Response("<html>404</html>", {
          status: 404,
          headers: { "content-type": "text/html" },
        });
      }
      if (
        href.includes(
          "site.api.espn.com/apis/site/v2/sports/basketball/nba/summary",
        )
      ) {
        return new Response(JSON.stringify(SAMPLE_ESPN_SUMMARY), {
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`unexpected url: ${href}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter
        initialEntries={[
          "/sports-prediction/401910117?league=basketball%2Fnba",
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
    await waitFor(() => expect(screen.getByText("18-8")).toBeTruthy());
    expect(screen.getByText("Market favourite")).toBeTruthy();
  });

  it("uses manifest data without a league param and renders soccer standings without scanning the live feed", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href === "/match-manifest.json") {
        return manifestResponse([ARSENAL_PREDICTION]);
      }
      if (href.startsWith("/api/matches/odds")) {
        throw new Error(
          "A generated page must not cold-scan the live odds feed",
        );
      }
      if (
        href ===
        "https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings"
      ) {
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
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/sports-prediction/44"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Arsenal vs Chelsea" }),
      ).toBeTruthy(),
    );
    expect(screen.getAllByText("56%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("1.80").length).toBeGreaterThanOrEqual(1);

    const team = await screen.findByRole("rowheader", { name: /Arsenal/ });
    const row = team.closest("tr");
    expect(row).not.toBeNull();
    expect(within(row as HTMLTableRowElement).getByText("34")).toBeTruthy();
    expect(within(row as HTMLTableRowElement).getByText("4")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "D" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "PTS" })).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "PCT" })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "GB" })).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "Match not found" }),
    ).toBeNull();
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).startsWith("/api/matches/odds"),
      ),
    ).toBe(false);
  });

  it("shows a not-found state with a link back when the id is missing from the board", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => manifestResponse([])),
    );

    render(
      <MemoryRouter initialEntries={["/sports-prediction/999999"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Match not found" }),
      ).toBeTruthy(),
    );
    expect(
      screen.getByRole("link", { name: "Browse prediction board" }),
    ).toBeTruthy();
  });

  it("uses matching router state for a live card omitted from the manifest", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url) === "/match-manifest.json"
          ? manifestResponse([])
          : new Response("not found", { status: 404 }),
      ),
    );
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/sports-prediction/401910117",
            state: { prediction: STATE_PREDICTION },
          },
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
    expect(
      screen.queryByRole("heading", { name: "Match not found" }),
    ).toBeNull();
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute("content"),
    ).toBe("noindex, nofollow");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it("uses the saved card record when a live details page is reloaded", async () => {
    savePredictionSnapshot(STATE_PREDICTION);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url) === "/match-manifest.json"
          ? manifestResponse([])
          : new Response("not found", { status: 404 }),
      ),
    );
    render(
      <MemoryRouter initialEntries={["/sports-prediction/401910117"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
  });

  it("cold-loads a league-qualified shared URL from a verified ESPN summary", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href === "/match-manifest.json") return manifestResponse([]);
      if (href.startsWith("/api/matches/summary")) {
        return new Response(
          JSON.stringify({
            ...SAMPLE_ESPN_SUMMARY,
            header: { ...SAMPLE_ESPN_SUMMARY.header, id: "401910117" },
          }),
          { headers: { "content-type": "application/json" } },
        );
      }
      return new Response("not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter
        initialEntries={[
          "/sports-prediction/401910117?league=basketball%2Fnba",
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
    expect(screen.getAllByText("1.18").length).toBeGreaterThanOrEqual(1);
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).startsWith("/api/matches/summary"),
      ),
    ).toBe(true);
  });

  it("rejects router state whose ID does not match the requested route", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => manifestResponse([])),
    );
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/sports-prediction/999999",
            state: { prediction: STATE_PREDICTION },
          },
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Match not found" }),
      ).toBeTruthy(),
    );
    expect(
      screen.queryByRole("heading", {
        name: "Boston Celtics vs Washington Wizards",
      }),
    ).toBeNull();
  });

  it("fails closed when a cold shared URL cannot be verified", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url) === "/match-manifest.json"
          ? manifestResponse([])
          : new Response("not found", { status: 404 }),
      ),
    );
    render(
      <MemoryRouter
        initialEntries={["/sports-prediction/999999?league=basketball%2Fnba"]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Match not found" }),
      ).toBeTruthy(),
    );
    expect(
      screen.getByText(/could not verify this match with ESPN/i),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", {
        name: "Boston Celtics vs Washington Wizards",
      }),
    ).toBeNull();
  });

  it("rejects a matching-ID snapshot that lacks canonical match proof", async () => {
    savePredictionSnapshot({ ...STATE_PREDICTION, leaguePath: undefined });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => manifestResponse([])),
    );
    render(
      <MemoryRouter initialEntries={["/sports-prediction/401910117"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Match not found" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", {
        name: "Boston Celtics vs Washington Wizards",
      }),
    ).toBeNull();
  });

  it("shares a live detail page with its league-qualified cold-load URL", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...window.navigator, share });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url) === "/match-manifest.json"
          ? manifestResponse([])
          : new Response("not found", { status: 404 }),
      ),
    );
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/sports-prediction/401910117",
            state: { prediction: STATE_PREDICTION },
          },
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "Boston Celtics vs Washington Wizards",
      }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Share match" }));
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        title: expect.any(String),
        text: expect.any(String),
        url: new URL(
          predictionLiveDetailPath(STATE_PREDICTION),
          window.location.origin,
        ).toString(),
      }),
    );
  });

  it("navigates from a live SportsPrediction card omitted from the manifest", async () => {
    // The board reads ESPN pre-match odds, so `/api/matches/odds` is the
    // seam; `/api/matches/summary` still enriches the detail page.
    const boardRow: EspnOddsRow = {
      event_id: "401910117",
      competition_id: null,
      sport: "basketball",
      league: "National Basketball Association",
      league_path: "basketball/nba",
      home_team: "Boston Celtics",
      away_team: "Washington Wizards",
      home_logo: null,
      away_logo: null,
      kickoff: "2026-12-17T00:00Z",
      venue: "TD Garden",
      home_form: null,
      away_form: null,
      home_record: "18-8",
      away_record: "5-20",
      odds: {
        home: 1.184,
        draw: null,
        away: 5.09,
        spread: -11.5,
        over_under: 217.5,
        over: null,
        under: null,
        provider: "demo",
      },
      is_premium: false,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url) === "/match-manifest.json") {
          return manifestResponse([]);
        }
        if (String(url).startsWith("/api/matches/odds")) {
          return new Response(
            JSON.stringify({
              success: true,
              bookmaker: "demo",
              provider: "demo",
              oddsType: "prematch",
              leagues: ["basketball/nba"],
              requestedLeagues: ["basketball/nba"],
              matches: [boardRow],
              warnings: [],
              fetchedAt: "2026-12-16T19:00:00Z",
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
        if (String(url).startsWith("/api/predictions")) {
          return new Response(JSON.stringify({ data: [STATE_PREDICTION] }), {
            headers: { "content-type": "application/json" },
          });
        }
        if (String(url).startsWith("/api/matches/summary")) {
          return new Response(JSON.stringify(SAMPLE_ESPN_SUMMARY), {
            headers: { "content-type": "application/json" },
          });
        }
        return new Response("not found", { status: 404 });
      }),
    );

    render(
      <MemoryRouter initialEntries={["/sports-prediction"]}>
        <Routes>
          <Route path="/sports-prediction" element={<SportsPrediction />} />
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", {
      name: /View match details/i,
    });
    fireEvent.click(link);

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs Washington Wizards",
        }),
      ).toBeTruthy(),
    );
  });
});
