import { afterEach, describe, expect, it, vi } from "vitest";
import { clearEspnDirectCaches } from "./espnDirect";
import {
  fetchLiveMatchesFeed,
  fetchNewsFeed,
  fetchPredictionsFeed,
  fetchResultsFeed,
  mapSupabaseRowToPrediction,
} from "./supabaseFeeds";

afterEach(() => {
  clearEspnDirectCaches();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const html404 = () => ({
  ok: false,
  status: 404,
  statusText: "Not Found",
  headers: { get: () => "text/html; charset=utf-8" },
  text: async () => "<!doctype html><html><body>SPA 404</body></html>",
});

const apiPrediction = {
  id: 7,
  start_date: "2026-12-16T18:00:00Z",
  home_team: "Arsenal",
  away_team: "Chelsea",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.85, X: 3.4, "2": 4.2 },
  competition_name: "Premier League",
  competition_cluster: "England",
  federation: "UEFA",
  season: "2026/2027",
  is_expired: false,
  market: "classic",
  result: "",
  last_update_at: "2026-12-16T10:00:00Z",
};

describe("mapSupabaseRowToPrediction", () => {
  it("maps settled and pending public.predictions rows cleanly", () => {
    const win = mapSupabaseRowToPrediction({
      id: "uuid-1",
      fixture_name: "Man City vs Arsenal",
      prediction_type: "Over 2.5 Goals",
      odd_value: 2.1,
      status: "win",
      created_at: "2026-06-15T15:11:18Z",
    });
    expect(win.id).toBeGreaterThan(0);
    expect(win.home_team).toBe("Man City");
    expect(win.away_team).toBe("Arsenal");
    expect(win.status).toBe("finished");
    expect(win.is_expired).toBe(true);
    expect(win.result).toBe("WIN");
    expect(win.odds).toEqual({ "Over 2.5 Goals": 2.1 });

    const pending = mapSupabaseRowToPrediction({
      id: "uuid-2",
      fixture_name: "Lakers vs Warriors",
      prediction_type: "Home Win",
      odd_value: 1.85,
      status: "pending",
      created_at: "2026-06-15T15:11:18Z",
    });
    expect(pending.status).toBe("pending");
    expect(pending.is_expired).toBe(false);
    expect(pending.result).toBe("");
  });
});

describe("fetchPredictionsFeed", () => {
  it("returns /api/predictions when available (including an honest empty list)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionsFeed({
      market: "classic",
      isoDate: "2026-12-16",
    });

    expect(result).toEqual({ data: [], source: "api" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "/api/predictions?market=classic&iso_date=2026-12-16",
    );
  });

  it("falls back to Supabase rapidapi Edge Function without sending an apikey header (CORS)", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/api/")) return html404();
      if (String(url).includes("/functions/v1/rapidapi")) {
        return { ok: true, json: async () => ({ data: [apiPrediction] }) };
      }
      throw new Error(`unexpected url: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionsFeed({ market: "classic" });

    expect(result.source).toBe("supabase-edge");
    expect(result.data).toHaveLength(1);
    const [edgeUrl, edgeInit] = fetchMock.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    expect(String(edgeUrl)).toContain("service=predictions");
    const headers = edgeInit.headers as Record<string, string>;
    expect(headers.Authorization).toMatch(/^Bearer eyJ/);
    expect(headers.apikey).toBeUndefined();
  });

  it("falls back to keyless ESPN odds when /api/predictions and rapidapi fail", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href.startsWith("/api/predictions")) return html404();
      if (href.includes("/functions/v1/rapidapi")) {
        return {
          ok: false,
          status: 429,
          statusText: "Too Many Requests",
          text: async () => JSON.stringify({ message: "Quota exceeded" }),
        };
      }
      if (href.startsWith("/api/matches/odds")) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            bookmaker: "ESPN",
            provider: "espn",
            oddsType: "prematch",
            leagues: ["soccer/eng.1"],
            requestedLeagues: ["soccer/eng.1"],
            matches: [
              {
                event_id: "401879203",
                competition_id: "401879203",
                sport: "soccer",
                league: "English Premier League",
                league_path: "soccer/eng.1",
                home_team: "Brentford",
                away_team: "Newcastle United",
                home_logo: "https://a.espncdn.com/brentford.png",
                away_logo: "https://a.espncdn.com/newcastle.png",
                kickoff: "2026-12-19T12:30:00Z",
                venue: "Gtech Community Stadium",
                home_form: "WDDWW",
                away_form: "WLWDL",
                home_record: "6-7-2",
                away_record: "7-4-4",
                odds: {
                  home: 1.952,
                  draw: 3.85,
                  away: 3.6,
                  spread: -0.5,
                  over_under: 2.5,
                  over: 1.606,
                  under: 2.35,
                  provider: "ESPN",
                },
                is_premium: false,
              },
            ],
            warnings: [],
            fetchedAt: "2026-12-16T19:00:00Z",
          }),
        };
      }
      throw new Error(`unexpected url: ${href}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionsFeed();

    expect(result.source).toBe("espn-odds");
    expect(result.oddsSource).toBe("api");
    expect(result.data).toHaveLength(1);
    expect(result.data[0].home_team).toBe("Brentford");
    expect(result.data[0].prediction).toBe("1");
    expect(result.data[0].confidence).toBeUndefined();
    expect(result.data[0].homeLogo).toBe("https://a.espncdn.com/brentford.png");
  });

  it("falls back to public.predictions when /api, rapidapi, and ESPN odds all fail (or /api returns 200 HTML)", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const href = String(url);
      if (href.startsWith("/api/")) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => "text/html" },
          json: async () => {
            throw new Error("should not parse HTML");
          },
        };
      }
      if (href.includes("/functions/v1/rapidapi")) {
        return {
          ok: false,
          status: 429,
          statusText: "Too Many Requests",
          text: async () => JSON.stringify({ message: "Quota exceeded" }),
        };
      }
      if (href.includes("site.api.espn.com")) {
        return { ok: false, status: 503, statusText: "Service Unavailable" };
      }
      if (href.includes("/rest/v1/predictions")) {
        return {
          ok: true,
          json: async () => [
            {
              id: "row-1",
              fixture_name: "Man City vs Arsenal",
              prediction_type: "Over 2.5 Goals",
              odd_value: 2.1,
              status: "win",
              access_level: "free",
              created_at: "2026-06-15T15:11:18Z",
            },
          ],
        };
      }
      throw new Error(`unexpected url: ${href}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionsFeed();

    expect(result.source).toBe("supabase-db");
    expect(result.data[0].home_team).toBe("Man City");
    expect(result.data[0].away_team).toBe("Arsenal");
  });
});

describe("fetchResultsFeed", () => {
  it("filters out pending rows when falling back to public.predictions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/rest/v1/predictions")) {
          return {
            ok: true,
            json: async () => [
              {
                fixture_name: "Man City vs Arsenal",
                prediction_type: "Over 2.5 Goals",
                odd_value: 2.1,
                status: "win",
                access_level: "free",
              },
              {
                fixture_name: "Lakers vs Warriors",
                prediction_type: "Home Win",
                odd_value: 1.85,
                status: "pending",
                access_level: "free",
              },
            ],
          };
        }
        return html404();
      }),
    );

    const rows = await fetchResultsFeed();
    expect(rows).toHaveLength(1);
    expect(rows[0].home_team).toBe("Man City");
  });
});

describe("fetchLiveMatchesFeed and fetchNewsFeed", () => {
  it("falls back to public sports-espn-scoreboard without auth headers", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/api/")) return html404();
      return {
        ok: true,
        json: async () => ({
          matches: [
            {
              id: "espn-40123",
              homeTeam: "Arsenal",
              awayTeam: "Liverpool",
              homeScore: 2,
              awayScore: 1,
              minute: 67,
              status: "live",
              state: "In progress",
              league: "Premier League",
              kickoff: "2026-12-16T18:00:00Z",
            },
          ],
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const matches = await fetchLiveMatchesFeed();
    expect(matches).toHaveLength(1);
    expect(matches[0].homeTeam.name).toBe("Arsenal");
    expect(matches[0].status).toEqual({
      description: "67'",
      type: "inprogress",
    });
    const liveCall = fetchMock.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    const headers = liveCall[1].headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
    expect(headers.apikey).toBeUndefined();
  });

  it("falls back to public sports-news and maps article fields", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/api/")) return html404();
      return {
        ok: true,
        json: async () => ({
          articles: [
            {
              id: "art-1",
              headline: "Title race update",
              description: "Latest news from England.",
              published: "2026-12-16T12:00:00Z",
              image: "https://a.espncdn.com/photo.jpg",
              url: "https://www.espn.com/soccer/story/1",
              feedLabel: "Premier League",
            },
          ],
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const news = await fetchNewsFeed();
    expect(news).toEqual([
      {
        id: "art-1",
        title: "Title race update",
        description: "Latest news from England.",
        imageUrl: "https://a.espncdn.com/photo.jpg",
        source: "Premier League",
        timestamp: Math.floor(Date.parse("2026-12-16T12:00:00Z") / 1000),
        link: "https://www.espn.com/soccer/story/1",
      },
    ]);
  });
});
