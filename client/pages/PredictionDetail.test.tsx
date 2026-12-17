// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { Prediction } from "@/components/predictions/PredictionCard";
import { clearEspnDirectCaches } from "@/services/espnDirect";
import type { EspnOddsRow } from "@shared/espnOdds";

const { default: PredictionDetail } = await import("./PredictionDetail");
const { default: SportsPrediction } = await import("./SportsPrediction");

const SAMPLE_ESPN_SUMMARY = {
  header: {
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
  last_update_at: "2026-12-16T19:00:00Z",
  leaguePath: "basketball/nba",
  spread: -11.5,
  overUnder: 217.5,
};

beforeEach(() => {
  sessionStorage.clear();
  clearEspnDirectCaches();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  clearEspnDirectCaches();
});

describe("PredictionDetail (/sports-prediction/:id)", () => {
  it("renders from navigation state and enriches with ESPN summary without touching Supabase", async () => {
    const fetchMock = vi.fn(async (url: string) => {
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
            state: { prediction: STATE_PREDICTION },
          },
        ]}
      >
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Boston Celtics vs Washington Wizards" })).toBeTruthy();
    expect(screen.getAllByText("1.18").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("5.09")).toBeTruthy();

    await waitFor(() => expect(screen.getByText("ESPN Matchup Predictor")).toBeTruthy());
    expect(screen.getByText(/87\.4%/)).toBeTruthy();
    expect(screen.getByText(/TD Garden · Boston, MA/)).toBeTruthy();
    expect(screen.getByText("Detroit Pistons")).toBeTruthy();
    expect(screen.getByText("Derrick White")).toBeTruthy();
    expect(fetchMock.mock.calls.every((c) => !String(c[0]).includes("supabase"))).toBe(true);
  });

  it("cold-loads directly from ESPN when /api/matches/summary returns HTML 404", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href.startsWith("/api/matches/summary")) {
        return new Response("<html>404</html>", {
          status: 404,
          headers: { "content-type": "text/html" },
        });
      }
      if (href.includes("site.api.espn.com/apis/site/v2/sports/basketball/nba/summary")) {
        return new Response(JSON.stringify(SAMPLE_ESPN_SUMMARY), {
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`unexpected url: ${href}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/sports-prediction/401910117?league=basketball%2Fnba"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Boston Celtics vs Washington Wizards" })).toBeTruthy(),
    );
    expect(screen.getByText("18-8")).toBeTruthy();
    expect(screen.getByText("Market favourite")).toBeTruthy();
  });

  it("cold-loads a prediction from the ESPN feed when no league param is present", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).startsWith("/api/matches/odds")) {
          return new Response(
            JSON.stringify({
              success: true,
              bookmaker: "demo",
              provider: "demo",
              oddsType: "prematch",
              leagues: ["soccer/eng.1"],
              requestedLeagues: ["soccer/eng.1"],
              matches: [
                {
                  event_id: "44",
                  competition_id: null,
                  sport: "soccer",
                  league: "Premier League",
                  league_path: "soccer/eng.1",
                  home_team: "Arsenal",
                  away_team: "Chelsea",
                  home_logo: null,
                  away_logo: null,
                  kickoff: "2026-12-20T16:30:00Z",
                  venue: null,
                  home_form: null,
                  away_form: null,
                  home_record: null,
                  away_record: null,
                  odds: {
                    home: 1.8,
                    draw: 3.4,
                    away: 4.2,
                    spread: null,
                    over_under: null,
                    over: null,
                    under: null,
                    provider: "demo",
                  },
                  is_premium: false,
                },
              ],
              warnings: [],
              fetchedAt: "2026-12-16T10:00:00Z",
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
        return new Response("not found", { status: 404 });
      }),
    );

    render(
      <MemoryRouter initialEntries={["/sports-prediction/44"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Arsenal vs Chelsea" })).toBeTruthy(),
    );
    // Honest numbers from the ESPN price: implied 100/1.8 → 56%, pick odd 1.80.
    expect(screen.getAllByText("56%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("1.80").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole("heading", { name: "Match not found" })).toBeNull();
  });

  it("shows a not-found state with a link back when the id is missing from the board", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ data: [] }), { headers: { "content-type": "application/json" } })),
    );

    render(
      <MemoryRouter initialEntries={["/sports-prediction/999999"]}>
        <Routes>
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByRole("heading", { name: "Match not found" })).toBeTruthy());
    expect(screen.getByRole("link", { name: "Browse prediction board" })).toBeTruthy();
  });

  it("navigates from SportsPrediction card to /sports-prediction/:id", async () => {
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

    const link = await screen.findByRole("link", { name: /View match details/i });
    fireEvent.click(link);

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Boston Celtics vs Washington Wizards" })).toBeTruthy(),
    );
  });
});
