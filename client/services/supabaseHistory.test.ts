import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchSupabaseHistory,
  mapSupabaseRow,
  splitFixture,
  type SupabasePredictionRow,
} from "./supabaseHistory";

const baseRow: SupabasePredictionRow = {
  id: "abc",
  fixture_name: "Man City vs Arsenal",
  prediction_type: "Over 2.5 Goals",
  odd_value: 2.1,
  status: "win",
  access_level: "free",
  created_at: "2026-06-15T00:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("splitFixture", () => {
  it("splits a standard 'Home vs Away' fixture", () => {
    expect(splitFixture("Man City vs Arsenal")).toEqual({
      home: "Man City",
      away: "Arsenal",
    });
  });

  it("tolerates 'vs.' and extra spacing", () => {
    expect(splitFixture("Lakers  vs.  Warriors")).toEqual({
      home: "Lakers",
      away: "Warriors",
    });
  });

  it("keeps the whole name when there is no separator", () => {
    expect(splitFixture("BTC/USDT Analysis")).toEqual({
      home: "BTC/USDT Analysis",
      away: "",
    });
  });
});

describe("mapSupabaseRow", () => {
  it("maps a settled win without inventing a score or fair price", () => {
    const match = mapSupabaseRow(baseRow);

    expect(match.match_dat).toBe("2026-06-15T00:00:00.000Z");
    expect(match.home_team).toBe("Man City");
    expect(match.away_team).toBe("Arsenal");
    expect(match.tip).toBe("Over 2.5 Goals");
    expect(match.tip_odd).toBe(2.1);
    expect(match.fair_odd).toBeNull();
    expect(match.result).toBe("");
    expect(match.tip_successful).toBe(true);
    expect(match.tip_profit).toBeCloseTo(1.1);
    expect(match.stake_units).toBe(1);
    expect(match.status).toBe("won");
    expect(match.date_kind).toBe("recorded");
    expect(match.pending).toBe(false);
    expect(match.sport).toBe("");
    expect(match.country).toBe("");
    expect(match.league).toBe("");
  });

  it("maps a loss to an unsuccessful tip with −1 unit", () => {
    const match = mapSupabaseRow({ ...baseRow, status: "loss" });

    expect(match.result).toBe("");
    expect(match.tip_successful).toBe(false);
    expect(match.tip_profit).toBe(-1);
    expect(match.stake_units).toBe(1);
    expect(match.status).toBe("lost");
    expect(match.pending).toBe(false);
  });

  it("marks pending rows as unsettled with unavailable profit", () => {
    const match = mapSupabaseRow({ ...baseRow, status: "pending" });

    expect(match.result).toBe("");
    expect(match.tip_successful).toBeNull();
    expect(match.tip_profit).toBeNull();
    expect(match.stake_units).toBeNull();
    expect(match.status).toBe("pending");
    expect(match.pending).toBe(true);
  });

  it("coerces string odds and leaves a missing status unknown", () => {
    const match = mapSupabaseRow({
      ...baseRow,
      odd_value: "1.65",
      status: null,
    });

    expect(match.tip_odd).toBe(1.65);
    expect(match.result).toBe("");
    expect(match.tip_successful).toBeNull();
    expect(match.status).toBe("unknown");
    expect(match.pending).toBe(false);
  });

  it("does not turn invalid winning odds into a negative profit", () => {
    const match = mapSupabaseRow({ ...baseRow, odd_value: "not-a-price" });
    expect(match.tip_odd).toBeNull();
    expect(match.tip_profit).toBeNull();
    expect(match.stake_units).toBe(1);
  });

  it("keeps void rows outside the settled staking sample", () => {
    const match = mapSupabaseRow({ ...baseRow, status: "void" });
    expect(match.status).toBe("void");
    expect(match.tip_successful).toBeNull();
    expect(match.tip_profit).toBe(0);
    expect(match.stake_units).toBe(0);
  });

  it("leaves a missing source timestamp unavailable", () => {
    const match = mapSupabaseRow({ ...baseRow, created_at: null });
    expect(match.match_dat).toBe("");
    expect(match.date_kind).toBe("unavailable");
  });
});

describe("fetchSupabaseHistory", () => {
  it("GETs PostgREST with the anon key and maps the rows", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => [baseRow],
    });
    vi.stubGlobal("fetch", fetchMock);

    const rows = await fetchSupabaseHistory();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain(
      "https://vgofxfjbcaplgrhodxmn.supabase.co/rest/v1/predictions",
    );
    expect(String(url)).toContain("access_level=eq.free");
    expect(String(url)).toContain("order=created_at.desc");
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBeTruthy();
    expect(headers.Authorization).toBe(`Bearer ${headers.apikey}`);

    expect(rows).toHaveLength(1);
    expect(rows[0].home_team).toBe("Man City");
    expect(rows[0].tip_successful).toBe(true);
  });

  it("rejects premium or malformed rows even if the free filter is ignored", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => [{ ...baseRow, access_level: "premium" }],
      }),
    );

    await expect(fetchSupabaseHistory()).rejects.toThrow(
      "not explicitly marked free",
    );
  });

  it("throws on a non-2xx response so callers can fall back", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: "Unauthorized",
        json: async () => [],
      }),
    );

    await expect(fetchSupabaseHistory()).rejects.toThrow(
      "Supabase 401 Unauthorized",
    );
  });

  it("throws on a non-array payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => ({ message: "unexpected" }),
      }),
    );

    await expect(fetchSupabaseHistory()).rejects.toThrow("unexpected payload");
  });

  it("uses VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY when set (and omits Bearer for publishable keys)", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://custom-ref.supabase.co/");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_test_key_123");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => [baseRow],
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchSupabaseHistory();

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(
      /^https:\/\/custom-ref\.supabase\.co\/rest\/v1\/predictions\?/,
    );
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe("sb_publishable_test_key_123");
    expect(headers.Authorization).toBeUndefined();
  });

  it("includes PostgREST error message when non-2xx returns JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: "Unauthorized",
        text: async () =>
          JSON.stringify({ message: "Legacy API keys are disabled" }),
      }),
    );

    await expect(fetchSupabaseHistory()).rejects.toThrow(
      "Supabase 401 Unauthorized: Legacy API keys are disabled",
    );
  });
});
