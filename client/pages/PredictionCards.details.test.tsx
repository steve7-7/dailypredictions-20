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
import { PredictionCard } from "@/components/predictions/PredictionCard";
import {
  clearPrerenderedMatchManifestCache,
  usePrerenderedMatches,
} from "@/hooks/usePrerenderedMatches";
import { predictionLiveDetailPath } from "@/lib/prediction";
import {
  clearEspnDirectCaches,
  espnOddsToPredictions,
} from "@/services/espnDirect";
import type { EspnOddsPayload, EspnOddsRow } from "@shared/espnOdds";
import Index from "./Index";
import PredictionDetail from "./PredictionDetail";
import SportsPrediction from "./SportsPrediction";
import Basketball from "./basketball";
import NFL from "./nfl";

const ROWS: EspnOddsRow[] = [
  {
    event_id: "401910117",
    competition_id: "401910117",
    sport: "basketball",
    league: "NBA",
    league_path: "basketball/nba",
    home_team: "Boston Celtics",
    away_team: "New York Knicks",
    home_logo: null,
    away_logo: null,
    kickoff: "2026-12-20T18:00:00Z",
    venue: "TD Garden",
    home_form: null,
    away_form: null,
    home_record: null,
    away_record: null,
    odds: {
      home: 1.8,
      draw: null,
      away: 2.1,
      spread: null,
      over_under: null,
      over: null,
      under: null,
      provider: "ESPN",
    },
    is_premium: false,
  },
  {
    event_id: "401879204",
    competition_id: "401879204",
    sport: "soccer",
    league: "Premier League",
    league_path: "soccer/eng.1",
    home_team: "Arsenal",
    away_team: "Manchester United",
    home_logo: null,
    away_logo: null,
    kickoff: "2026-12-20T16:30:00Z",
    venue: "Emirates Stadium, London",
    home_form: null,
    away_form: null,
    home_record: null,
    away_record: null,
    odds: {
      home: 1.37,
      draw: null,
      away: null,
      spread: null,
      over_under: 3.5,
      over: null,
      under: null,
      provider: "DraftKings",
    },
    is_premium: false,
  },
];

const PAYLOAD: EspnOddsPayload = {
  success: true,
  bookmaker: "ESPN",
  provider: "espn",
  oddsType: "prematch",
  leagues: ["basketball/nba", "soccer/eng.1"],
  requestedLeagues: ["basketball/nba", "soccer/eng.1"],
  matches: ROWS,
  warnings: [],
  fetchedAt: "2026-12-18T12:00:00Z",
};
const PREDICTIONS = espnOddsToPredictions(PAYLOAD);

function variantRow(
  row: EspnOddsRow,
  id: string,
  homeTeam: string,
  awayTeam: string,
): EspnOddsRow {
  return {
    ...row,
    event_id: id,
    competition_id: id,
    home_team: homeTeam,
    away_team: awayTeam,
  };
}

const VARIANTS = [
  {
    page: "Sports Prediction",
    path: "/sports-prediction",
    Component: SportsPrediction,
    rows: [ROWS[1], variantRow(ROWS[1], "401879205", "Liverpool", "Chelsea")],
  },
  {
    page: "Basketball",
    path: "/basketball",
    Component: Basketball,
    rows: [
      ROWS[0],
      variantRow(
        ROWS[0],
        "401910118",
        "Los Angeles Lakers",
        "Golden State Warriors",
      ),
    ],
  },
  {
    page: "NFL",
    path: "/nfl",
    Component: NFL,
    rows: [
      {
        ...ROWS[0],
        event_id: "401999001",
        competition_id: "401999001",
        sport: "football" as const,
        league: "NFL",
        league_path: "football/nfl",
        home_team: "Kansas City Chiefs",
        away_team: "Buffalo Bills",
      },
      {
        ...ROWS[0],
        event_id: "401999002",
        competition_id: "401999002",
        sport: "football" as const,
        league: "NFL",
        league_path: "football/nfl",
        home_team: "Dallas Cowboys",
        away_team: "Philadelphia Eagles",
      },
    ],
  },
];

const VARIANT_CASES = VARIANTS.flatMap((variant) =>
  variant.rows.map((row) => ({
    ...variant,
    targetRow: row,
  })),
);

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function emptyManifest(): Response {
  return json({
    version: 1,
    generatedAt: "2026-12-18T12:00:00Z",
    source: "espn-odds",
    matches: [],
    warnings: [],
  });
}

function ManifestStatus() {
  const { status } = usePrerenderedMatches();
  return <output aria-label="Manifest status">{status}</output>;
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
  document.body.innerHTML = "";
});

describe("prediction card details coverage", () => {
  it("gives every shared prediction card its own live details destination", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url) === "/match-manifest.json"
          ? emptyManifest()
          : json({ error: "not found" }, 404),
      ),
    );
    render(
      <MemoryRouter>
        <ManifestStatus />
        <div>
          {PREDICTIONS.map((prediction) => (
            <PredictionCard key={prediction.id} prediction={prediction} />
          ))}
        </div>
      </MemoryRouter>,
    );

    expect(await screen.findByText("ready")).toBeTruthy();
    const cards = document.querySelectorAll("[data-prediction-id]");
    expect(cards).toHaveLength(PREDICTIONS.length);
    expect(PREDICTIONS).toHaveLength(2);

    cards.forEach((card, index) => {
      const link = within(card as HTMLElement).getByRole("link", {
        name: /View match details/i,
      });
      expect(link.getAttribute("href")).toBe(
        predictionLiveDetailPath(PREDICTIONS[index]),
      );
    });
    const destinations = screen
      .getAllByRole("link", { name: /View match details/i })
      .map((link) => link.getAttribute("href"));
    expect(new Set(destinations).size).toBe(PREDICTIONS.length);
  });

  it("gives every homepage card a working match details link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href === "/match-manifest.json") return emptyManifest();
        if (href.startsWith("/api/matches/odds")) return json(PAYLOAD);
        return json({ error: "not found" }, 404);
      }),
    );
    render(
      <MemoryRouter initialEntries={["/"]}>
        <ManifestStatus />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("ready")).toBeTruthy();
    await waitFor(() =>
      expect(document.querySelectorAll("[data-prediction-id]")).toHaveLength(
        PREDICTIONS.length,
      ),
    );
    const cards = document.querySelectorAll("[data-prediction-id]");
    cards.forEach((card, index) => {
      const link = within(card as HTMLElement).getByRole("link", {
        name: /View match details/i,
      });
      expect(link.getAttribute("href")).toBe(
        predictionLiveDetailPath(PREDICTIONS[index]),
      );
    });

    const firstLink = within(cards[0] as HTMLElement).getByRole("link", {
      name: /View match details/i,
    });
    fireEvent.click(firstLink);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Boston Celtics vs New York Knicks",
        }),
      ).toBeTruthy(),
    );
    expect(
      screen.queryByRole("heading", { name: "Match not found" }),
    ).toBeNull();
  });

  it("filters unverifiable legacy records out of a cached homepage board", async () => {
    const legacy = {
      ...PREDICTIONS[0],
      id: 100_001,
      home_team: "Legacy Synthetic",
      away_team: "Unknown Team",
      leaguePath: undefined,
      competition_cluster: "Supabase",
    };
    sessionStorage.setItem(
      "scorepredicted:today-predictions:v2",
      JSON.stringify({
        savedAt: Date.now(),
        data: [PREDICTIONS[0], legacy],
        source: "api",
      }),
    );
    let releaseOdds!: (response: Response) => void;
    const pendingOdds = new Promise<Response>((resolve) => {
      releaseOdds = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        const href = String(input);
        if (href === "/match-manifest.json") return emptyManifest();
        if (href.startsWith("/api/matches/odds")) return pendingOdds;
        return json({ error: "not found" }, 404);
      }),
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <ManifestStatus />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("ready")).toBeTruthy();
    await waitFor(() =>
      expect(document.querySelectorAll("[data-prediction-id]")).toHaveLength(1),
    );
    expect(
      document
        .querySelector("[data-prediction-id]")
        ?.getAttribute("data-prediction-id"),
    ).toBe(`api-${PREDICTIONS[0].id}`);
    expect(screen.queryByText("Legacy Synthetic")).toBeNull();

    const cachedCard = document.querySelector("[data-prediction-id]");
    fireEvent.click(
      within(cachedCard as HTMLElement).getByRole("link", {
        name: /View match details/i,
      }),
    );
    expect(
      await screen.findByRole("heading", {
        name: `${PREDICTIONS[0].home_team} vs ${PREDICTIONS[0].away_team}`,
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Match not found" }),
    ).toBeNull();
    releaseOdds(json(PAYLOAD));
  });

  it("opens details for cards aggregated from direct browser ESPN scoreboards", async () => {
    const rows = VARIANTS[1].rows;
    const events = rows.map((row) => ({
      id: row.event_id,
      date: row.kickoff,
      competitions: [
        {
          id: row.competition_id,
          status: { type: { state: "pre", description: "Scheduled" } },
          venue: { fullName: row.venue },
          competitors: [
            {
              homeAway: "home",
              team: { displayName: row.home_team },
            },
            {
              homeAway: "away",
              team: { displayName: row.away_team },
            },
          ],
          odds: [
            {
              homeTeamOdds: { moneyLine: -125 },
              awayTeamOdds: { moneyLine: 110 },
            },
          ],
        },
      ],
    }));
    const fetchMock = vi.fn(async (input: unknown) => {
      const href = String(input);
      if (href === "/match-manifest.json") return emptyManifest();
      if (href.startsWith("/api/matches/odds")) {
        return json({ error: "API unavailable" }, 503);
      }
      if (href.includes("/basketball/nba/scoreboard")) {
        const dated = new URL(href).searchParams.has("dates");
        return json({
          leagues: [{ name: "National Basketball Association" }],
          events: dated ? [] : events,
        });
      }
      return json({ error: "not found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/basketball?league=nba"]}>
        <ManifestStatus />
        <Routes>
          <Route path="/basketball" element={<Basketball />} />
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("ready")).toBeTruthy();
    await waitFor(() =>
      expect(document.querySelectorAll("[data-prediction-id]")).toHaveLength(2),
    );
    for (const row of rows) {
      const card = document.querySelector(
        `[data-prediction-id="api-${row.event_id}"]`,
      );
      expect(card).not.toBeNull();
      expect(
        within(card as HTMLElement)
          .getByRole("link", { name: /View match details/i })
          .getAttribute("href"),
      ).toBe(
        predictionLiveDetailPath({
          id: Number(row.event_id),
          leaguePath: row.league_path,
        }),
      );
    }
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).includes("/basketball/nba/scoreboard"),
      ),
    ).toBe(true);

    const target = rows[1];
    const targetCard = document.querySelector(
      `[data-prediction-id="api-${target.event_id}"]`,
    );
    fireEvent.click(
      within(targetCard as HTMLElement).getByRole("link", {
        name: /View match details/i,
      }),
    );
    expect(
      await screen.findByRole("heading", {
        name: `${target.home_team} vs ${target.away_team}`,
      }),
    ).toBeTruthy();
  });

  it.each(VARIANT_CASES)(
    "audits every $page card and opens $targetRow.home_team vs $targetRow.away_team",
    async ({ path, Component, rows, targetRow }) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: unknown) => {
          const href = String(input);
          if (href === "/match-manifest.json") return emptyManifest();
          if (href.startsWith("/api/matches/odds")) {
            const url = new URL(href, "http://prediction.test");
            const leagues = url.searchParams.get("leagues")?.split(",") ?? [];
            const sports = url.searchParams.get("sports")?.split(",") ?? [];
            const selected = rows.filter((row) => {
              if (leagues.length) return leagues.includes(row.league_path);
              if (sports.length && !sports.includes("all")) {
                return sports.includes(row.sport);
              }
              return true;
            });
            return json({
              ...PAYLOAD,
              leagues: selected.map((row) => row.league_path),
              requestedLeagues: leagues.length
                ? leagues
                : selected.map((row) => row.league_path),
              matches: selected,
            });
          }
          return json({ error: "not found" }, 404);
        }),
      );

      render(
        <MemoryRouter initialEntries={[path]}>
          <ManifestStatus />
          <Routes>
            <Route path={path} element={<Component />} />
            <Route
              path="/sports-prediction/:id"
              element={<PredictionDetail />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByText("ready")).toBeTruthy();
      await waitFor(() =>
        expect(document.querySelectorAll("[data-prediction-id]")).toHaveLength(
          rows.length,
        ),
      );
      const expected = espnOddsToPredictions({ ...PAYLOAD, matches: rows });
      const cards = [...document.querySelectorAll("[data-prediction-id]")];
      const destinations = cards.map((card) => {
        const id = card
          .getAttribute("data-prediction-id")
          ?.replace(/^api-/, "");
        const prediction = expected.find((match) => String(match.id) === id);
        expect(prediction).toBeDefined();
        const link = within(card as HTMLElement).getByRole("link", {
          name: /View match details/i,
        });
        expect(link.getAttribute("href")).toBe(
          predictionLiveDetailPath(prediction!),
        );
        return link.getAttribute("href");
      });
      expect(new Set(destinations).size).toBe(rows.length);

      const targetCard = cards.find(
        (card) =>
          card.getAttribute("data-prediction-id") ===
          `api-${targetRow.event_id}`,
      );
      expect(targetCard).toBeDefined();
      fireEvent.click(
        within(targetCard as HTMLElement).getByRole("link", {
          name: /View match details/i,
        }),
      );
      expect(
        await screen.findByRole("heading", {
          name: `${targetRow.home_team} vs ${targetRow.away_team}`,
        }),
      ).toBeTruthy();
      expect(
        screen.queryByRole("heading", { name: "Match not found" }),
      ).toBeNull();
    },
  );
});
