// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { EspnOddsPayload, EspnOddsRow } from "../../shared/espnOdds";
import { espnOddsRowToPrediction } from "../../client/services/espnDirect";
import {
  assertCompleteFeed,
  createMatchManifest,
  eligibleMatchPrediction,
  serializeHydrationData,
} from "./matchManifest";

const FETCHED_AT = "2026-12-18T12:00:00Z";

function makeRow(overrides: Partial<EspnOddsRow> = {}): EspnOddsRow {
  return {
    event_id: "401910117",
    competition_id: "comp-1",
    sport: "basketball",
    league: "NBA",
    league_path: "basketball/nba",
    home_team: "Boston Celtics",
    away_team: "New York Knicks",
    home_logo: "https://a.espncdn.com/bos.png",
    away_logo: "https://a.espncdn.com/ny.png",
    kickoff: "2026-12-20T18:00:00Z",
    venue: "TD Garden",
    home_form: "WWLWW",
    away_form: "LWWLW",
    home_record: "20-8",
    away_record: "15-13",
    odds: {
      home: 1.8,
      draw: null,
      away: 2.1,
      spread: -3.5,
      over_under: 214.5,
      over: 1.9,
      under: 1.9,
      provider: "ESPN",
    },
    is_premium: false,
    ...overrides,
  };
}

function payload(matches: EspnOddsRow[]): EspnOddsPayload {
  return {
    success: matches.length > 0,
    bookmaker: "ESPN",
    provider: "espn",
    oddsType: "prematch",
    leagues: ["basketball/nba"],
    requestedLeagues: ["basketball/nba"],
    matches,
    warnings: [],
    fetchedAt: FETCHED_AT,
  };
}

describe("static match manifest", () => {
  it("keeps complete real rows, sorts them, and rejects display fallbacks", () => {
    const later = makeRow({ event_id: "20", kickoff: "2026-12-21T18:00:00Z" });
    const earlier = makeRow({
      event_id: "10",
      kickoff: "2026-12-19T18:00:00Z",
    });
    const noPrice = makeRow({
      event_id: "40",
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
    });
    const manifest = createMatchManifest(
      payload([
        later,
        makeRow({ event_id: "30", kickoff: null }),
        makeRow({ event_id: "not-an-espn-id" }),
        makeRow({ event_id: "50", home_team: "", away_team: "" }),
        noPrice,
        earlier,
        earlier,
      ]),
      espnOddsRowToPrediction,
    );

    expect(manifest.matches.map((match) => match.id)).toEqual([10, 20]);
    expect(manifest.matches.every((match) => match.last_update_at === "")).toBe(
      true,
    );
    expect(JSON.stringify(manifest.matches)).not.toContain(FETCHED_AT);
    expect(manifest.matches[1]).toMatchObject({
      home_team: "Boston Celtics",
      away_team: "New York Knicks",
      start_date: "2026-12-21T18:00:00Z",
      homeForm: "WWLWW",
      awayForm: "LWWLW",
      homeRecord: "20-8",
      awayRecord: "15-13",
      season: "TD Garden",
      prediction: "1",
      odds: expect.objectContaining({ "1": 1.8, "2": 2.1 }),
    });
  });

  it("does not call the mapper for incomplete source fields", () => {
    const mapper = vi.fn(espnOddsRowToPrediction);
    expect(
      eligibleMatchPrediction(makeRow({ kickoff: null }), FETCHED_AT, mapper),
    ).toBeNull();
    expect(
      eligibleMatchPrediction(
        makeRow({ home_team: "Same", away_team: "same" }),
        FETCHED_AT,
        mapper,
      ),
    ).toBeNull();
    expect(mapper).not.toHaveBeenCalled();
  });

  it("refuses to publish when any ESPN board failed", () => {
    const manifest = createMatchManifest(payload([]), espnOddsRowToPrediction);
    expect(() => assertCompleteFeed(manifest)).not.toThrow();
    expect(() =>
      assertCompleteFeed({
        ...manifest,
        warnings: ["soccer/eng.1: ESPN scoreboard HTTP 500"],
      }),
    ).toThrow(/incomplete match manifest/);
    expect(() =>
      assertCompleteFeed({
        ...manifest,
        warnings: ["a scoreboard request failed unexpectedly"],
      }),
    ).toThrow(/incomplete match manifest/);
  });

  it("escapes hydration JSON without changing the decoded match", () => {
    const [match] = createMatchManifest(
      payload([makeRow()]),
      espnOddsRowToPrediction,
    ).matches;
    const hostile = {
      ...match,
      home_team: "A </script><script>alert(1)</script> & B",
    };
    const serialized = serializeHydrationData(hostile);
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(JSON.parse(serialized)).toEqual(hostile);
  });
});
