import { afterEach, describe, expect, it, vi } from "vitest";
import {
  mapOdds,
  type EspnOddsPayload,
  type EspnOddsRow,
} from "@shared/espnOdds";
import {
  clearEspnDirectCaches,
  espnBasketballToLiveMatches,
  espnOddsRowToPrediction,
  espnOddsToPredictions,
  fetchEspnBasketballMatches,
  fetchEspnEventSummary,
  fetchEspnOdds,
  fetchEspnScoreboard,
} from "./espnDirect";

afterEach(() => {
  clearEspnDirectCaches();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const html404 = () =>
  new Response("<!doctype html><html>404</html>", {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

const liveEplEvent = {
  id: "401879203",
  date: "2026-12-19T12:30Z",
  competitions: [
    {
      id: "401879203",
      status: { type: { state: "pre", description: "Scheduled" } },
      venue: { fullName: "Gtech Community Stadium" },
      competitors: [
        {
          homeAway: "home",
          form: "WDDWW",
          records: [{ type: "total", summary: "6-7-2" }],
          team: {
            displayName: "Brentford",
            logo: "https://a.espncdn.com/i/teamlogos/soccer/500/337.png",
          },
        },
        {
          homeAway: "away",
          form: "WLWDL",
          records: [{ type: "total", summary: "7-4-4" }],
          team: {
            displayName: "Newcastle United",
            logo: "https://a.espncdn.com/i/teamlogos/soccer/500/361.png",
          },
        },
      ],
      odds: [
        {
          provider: { id: "100", name: "DraftKings" },
          overUnder: 2.5,
          drawOdds: { moneyLine: 285 },
          moneyline: {
            home: { close: { odds: "-105" }, open: { odds: "-130" } },
            draw: { close: { odds: "+285" } },
            away: { close: { odds: "+260" } },
          },
          pointSpread: {
            home: { close: { line: "-0.5", odds: "-115" } },
          },
          total: {
            over: { close: { line: "o2.5", odds: "-165" } },
            under: { close: { line: "u2.5", odds: "+135" } },
          },
        },
      ],
    },
  ],
};

describe("mapOdds (live 2026 ESPN nested format)", () => {
  it("extracts decimal moneyline, draw, spread, and totals from nested DraftKings fields", () => {
    const mapped = mapOdds(liveEplEvent.competitions[0] as Record<string, unknown>);
    expect(mapped).toEqual({
      home: 1.952,
      draw: 3.85,
      away: 3.6,
      spread: -0.5,
      over_under: 2.5,
      over: 1.606,
      under: 2.35,
      provider: "ESPN",
    });
  });

  it("handles EVEN / EV American odds cleanly", () => {
    const mapped = mapOdds({
      odds: [{ moneyline: { home: { close: { odds: "EVEN" } }, away: { close: { odds: "-110" } } } }],
    });
    expect(mapped.home).toBe(2);
    expect(mapped.away).toBe(1.909);
  });
});

describe("fetchEspnScoreboard", () => {
  it("falls back directly to ESPN when /api/matches/scoreboard returns HTML 404", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/api/")) return html404();
      return new Response(JSON.stringify({ events: [{ id: "99" }] }), {
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const payload = await fetchEspnScoreboard("basketball/nba", { dates: "20261216" });
    expect(payload).toEqual({ events: [{ id: "99" }] });
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=20261216",
    );
  });

  it("returns empty events for dormant ESPN boards (404)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 404 })),
    );
    const payload = await fetchEspnScoreboard("soccer/fifa.worldq.ofc");
    expect(payload).toEqual({ events: [] });
  });
});

describe("fetchEspnOdds", () => {
  it("falls back to direct browser ESPN when /api/matches/odds reports upstream failure", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href.startsWith("/api/matches/odds")) {
        return new Response(
          JSON.stringify({
            success: false,
            bookmaker: "ESPN",
            provider: "espn",
            oddsType: "prematch",
            leagues: [],
            requestedLeagues: ["soccer/eng.1"],
            matches: [],
            warnings: ["soccer/eng.1: ESPN scoreboard request failed"],
            fetchedAt: "2026-12-16T19:00:00Z",
          }),
          { headers: { "content-type": "application/json" } },
        );
      }
      if (href.includes("/soccer/eng.1/scoreboard")) {
        return new Response(
          JSON.stringify({
            leagues: [{ name: "English Premier League" }],
            events: [liveEplEvent],
          }),
          { headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ events: [] }), {
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { payload, source } = await fetchEspnOdds({ leagues: ["epl"] });
    expect(source).toBe("espn-direct");
    expect(payload.success).toBe(true);
    expect(payload.matches).toHaveLength(1);

    const [pred] = espnOddsToPredictions(payload, "classic");
    expect(pred.market).toBe("espn_odds");
    expect(pred.prediction).toBe("1");
    expect(pred.confidence).toBeUndefined();
    expect(pred.homeForm).toBe("WDDWW");
    expect(pred.homeRecord).toBe("6-7-2");
    expect(pred.odds).toEqual({
      "1": 1.952,
      X: 3.85,
      "2": 3.6,
      "O 2.5": 1.606,
      "U 2.5": 2.35,
    });
  });

  it("never calls Supabase URLs", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/api/")) return html404();
      return new Response(JSON.stringify({ events: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchEspnOdds({ leagues: ["nba"] });
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.every((u) => !u.includes("supabase"))).toBe(true);
  });
});

describe("prediction card eligibility", () => {
  const row: EspnOddsRow = {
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
  };

  const payload = (matches: EspnOddsRow[]): EspnOddsPayload => ({
    success: matches.length > 0,
    bookmaker: "ESPN",
    provider: "espn",
    oddsType: "prematch",
    leagues: ["basketball/nba"],
    requestedLeagues: ["basketball/nba"],
    matches,
    warnings: [],
    fetchedAt: "2026-12-18T12:00:00Z",
  });

  it("keeps complete real cards and rejects fallback IDs, dates, teams, and prices", () => {
    const noPrice: EspnOddsRow = {
      ...row,
      event_id: "401910118",
      odds: {
        home: null,
        draw: null,
        away: null,
        spread: null,
        over_under: null,
        over: null,
        under: null,
        provider: "ESPN",
      },
    };
    const result = espnOddsToPredictions(
      payload([
        row,
        { ...row, event_id: "not-an-espn-id" },
        { ...row, event_id: "401910119", kickoff: null },
        { ...row, event_id: "401910120", away_team: "Boston Celtics" },
        noPrice,
      ]),
    );

    expect(result.map((match) => match.id)).toEqual([401910117]);
    expect(result[0].home_team).toBe("Boston Celtics");
    expect(result[0].away_team).toBe("New York Knicks");
    expect(() =>
      espnOddsRowToPrediction(
        { ...row, event_id: "not-an-espn-id" },
        "2026-12-18T12:00:00Z",
      ),
    ).toThrow(/canonical numeric ESPN event ID/);
  });
});

describe("ESPN event summary identity", () => {
  const eventId = "401910117";
  const summaryWithId = (
    location: "raw" | "competition" | "header" | "missing" | "mismatch",
  ) => ({
    ...(location === "raw" ? { id: eventId } : {}),
    ...(location === "mismatch" ? { id: "999999" } : {}),
    header: {
      ...(location === "header" ? { id: eventId } : {}),
      league: { name: "NBA" },
      competitions: [
        {
          ...(location === "competition" ? { id: eventId } : {}),
          date: "2026-12-20T18:00:00Z",
          status: { type: { state: "pre", description: "Scheduled" } },
          competitors: [
            { homeAway: "home", team: { displayName: "Boston Celtics" } },
            { homeAway: "away", team: { displayName: "New York Knicks" } },
          ],
        },
      ],
    },
  });

  it.each(["raw", "competition", "header"] as const)(
    "verifies the response event ID from the %s field",
    async (location) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(JSON.stringify(summaryWithId(location)), {
              headers: { "content-type": "application/json" },
            }),
        ),
      );
      const result = await fetchEspnEventSummary("basketball/nba", eventId);
      expect(result?.summary.eventId).toBe(eventId);
      expect(result?.summary.homeTeam).toBe("Boston Celtics");
    },
  );

  it.each(["missing", "mismatch"] as const)(
    "rejects a summary with a %s response event ID",
    async (location) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(JSON.stringify(summaryWithId(location)), {
              headers: { "content-type": "application/json" },
            }),
        ),
      );
      await expect(
        fetchEspnEventSummary("basketball/nba", eventId),
      ).resolves.toBeNull();
    },
  );
});

describe("basketball scoreboard conversion & fallback", () => {
  it("converts NBA quarters/OT and NCAA men's halves with logos and sorts live first", () => {
    const matches = espnBasketballToLiveMatches({
      success: true,
      source: "espn",
      fetchedAt: "2026-12-16T20:00:00Z",
      leagues: [
        {
          slug: "basketball/nba",
          label: "NBA",
          leagueName: "National Basketball Association",
          leagueLogo: "https://a.espncdn.com/nba.png",
          events: [
            {
              id: "401",
              date: "2026-12-16T22:00:00Z",
              competitions: [
                {
                  status: { type: { state: "post", shortDetail: "Final/OT" } },
                  competitors: [
                    {
                      homeAway: "home",
                      score: "118",
                      linescores: [{ value: 25 }, { value: 28 }, { value: 27 }, { value: 26 }, { value: 12 }],
                      team: { displayName: "Boston Celtics", logo: "https://a.espncdn.com/bos.png" },
                    },
                    {
                      homeAway: "away",
                      score: "114",
                      linescores: [{ value: 24 }, { value: 30 }, { value: 25 }, { value: 27 }, { value: 8 }],
                      team: { displayName: "Los Angeles Lakers", logo: "https://a.espncdn.com/lal.png" },
                    },
                  ],
                },
              ],
            },
            {
              id: "402",
              date: "2026-12-16T23:00:00Z",
              competitions: [
                {
                  status: { type: { state: "in", shortDetail: "4:12 - 2nd" } },
                  competitors: [
                    { homeAway: "home", score: "52", team: { displayName: "Miami Heat" } },
                    { homeAway: "away", score: "49", team: { displayName: "New York Knicks" } },
                  ],
                },
              ],
            },
          ],
        },
        {
          slug: "basketball/mens-college-basketball",
          label: "NCAA Men's Basketball",
          leagueName: "NCAA Men's Basketball",
          events: [
            {
              id: "501",
              date: "2026-12-17T00:00:00Z",
              competitions: [
                {
                  status: { type: { state: "in", shortDetail: "Halftime" } },
                  competitors: [
                    {
                      homeAway: "home",
                      score: "38",
                      linescores: [{ value: 38 }],
                      team: { displayName: "Duke Blue Devils" },
                    },
                    {
                      homeAway: "away",
                      score: "34",
                      linescores: [{ value: 34 }],
                      team: { displayName: "North Carolina Tar Heels" },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(matches).toHaveLength(3);
    expect(matches[0].homeTeam.name).toBe("Miami Heat");
    expect(matches[0].status).toEqual({ description: "4:12 - 2nd", type: "inprogress" });
    expect(matches[1].status).toEqual({ description: "Halftime", type: "inprogress" });
    expect(matches[1].periods).toEqual([{ label: "1H", home: 38, away: 34 }]);
    expect(matches[2].homeTeam.name).toBe("Boston Celtics");
    expect(matches[2].homeTeam.logo).toBe("https://a.espncdn.com/bos.png");
    expect(matches[2].periods?.map((p) => p.label)).toEqual(["Q1", "Q2", "Q3", "Q4", "OT"]);
    expect(matches.every((m) => m.sport === "basketball")).toBe(true);
  });

  it("falls back directly to ESPN when /api/matches/basketball returns 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href === "/api/matches/basketball") {
          return new Response(JSON.stringify({ success: false }), { status: 503 });
        }
        if (href.includes("/basketball/nba/scoreboard")) {
          return new Response(
            JSON.stringify({
              leagues: [{ name: "NBA" }],
              events: [
                {
                  id: "900",
                  date: "2026-12-16T21:00:00Z",
                  competitions: [
                    {
                      status: { type: { state: "pre", shortDetail: "12/16 - 4:00 PM EST" } },
                      competitors: [
                        { homeAway: "home", score: "0", team: { displayName: "Boston Celtics" } },
                        { homeAway: "away", score: "0", team: { displayName: "Washington Wizards" } },
                      ],
                    },
                  ],
                },
              ],
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({ events: [] }));
      }),
    );

    const { matches, source } = await fetchEspnBasketballMatches();
    expect(source).toBe("espn-direct");
    expect(matches).toHaveLength(1);
    expect(matches[0].homeTeam.name).toBe("Boston Celtics");
  });
});
