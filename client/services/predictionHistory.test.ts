import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPredictionHistory } from "./predictionHistory";

const freeRow = {
  id: "free-1",
  fixture_name: "Man City vs Arsenal",
  prediction_type: "Over 2.5 Goals",
  odd_value: 2.1,
  status: "win",
  access_level: "free",
  created_at: "2026-12-18T12:00:00.000Z",
};

const legacyRow = {
  match_dat: "2026-12-17",
  sport: "football",
  country: "England",
  league: "Premier League",
  home_team: "Chelsea",
  away_team: "Everton",
  tip: "Home Win",
  fair_odd: 1.9,
  tip_odd: 2,
  result: "0-1",
  tip_successful: "false",
  tip_profit: -1,
};

function jsonResponse(payload: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    statusText: ok ? "OK" : "Error",
    headers: { get: () => "application/json" },
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchPredictionHistory", () => {
  it("uses only free Supabase rows on static hosting without calling /api", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([freeRow]));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionHistory();

    expect(result.source).toBe("supabase-table");
    expect(result.warnings).toEqual([]);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0]).toMatchObject({
      id: "free-1",
      status: "won",
      tip_successful: true,
      tip_profit: 1.1,
      stake_units: 1,
      fair_odd: null,
      result: "",
      date_kind: "recorded",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "access_level=eq.free",
    );
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("/api/");
  });

  it("returns an honest empty primary result without fallback rows", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionHistory();
    expect(result.matches).toEqual([]);
    expect(result.source).toBe("supabase-table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("labels fallback warnings and normalizes legacy outcomes", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/predictions")) {
        return jsonResponse({ message: "unavailable" }, false, 503);
      }
      if (url.includes("/functions/v1/rapidapi")) {
        return jsonResponse({ message: "quota" }, false, 429);
      }
      if (url === "/api/betigolo-history") {
        return jsonResponse([legacyRow]);
      }
      throw new Error(`unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPredictionHistory();
    expect(result.source).toBe("express-api");
    expect(result.warnings).toHaveLength(2);
    expect(result.matches[0]).toMatchObject({
      status: "lost",
      tip_successful: false,
      source: "express-api",
      stake_units: null,
    });
  });

  it("rejects a non-free row even if the server ignores the filter", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse([{ ...freeRow, access_level: "premium" }]),
        ),
    );

    await expect(fetchPredictionHistory()).rejects.toThrow(
      /No prediction history source available[\s\S]*not explicitly marked free/,
    );
  });

  it("surfaces every source failure when no feed is available", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message: "down" }, false, 503)),
    );

    await expect(fetchPredictionHistory()).rejects.toThrow(
      /Supabase public predictions[\s\S]*Supabase history provider[\s\S]*Legacy history API/,
    );
  });
});
