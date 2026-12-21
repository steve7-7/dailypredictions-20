import { describe, expect, it } from "vitest";
import {
  getPredictionStatus,
  parseLegacyHistory,
  summarizeByMarket,
  summarizePredictionHistory,
  withPredictionStatus,
  type HistoryMatch,
} from "./predictionHistory";

function row(overrides: Partial<HistoryMatch> = {}): HistoryMatch {
  return withPredictionStatus({
    match_dat: "2026-12-18T12:00:00.000Z",
    date_kind: "recorded",
    sport: "",
    country: "",
    league: "",
    home_team: "Home",
    away_team: "Away",
    tip: "Home win",
    fair_odd: null,
    tip_odd: 2,
    result: "",
    tip_successful: null,
    tip_profit: null,
    stake_units: null,
    source: "supabase-table",
    ...overrides,
  });
}

describe("prediction history status normalization", () => {
  it("does not treat string false, zero, pending, or unknown as wins", () => {
    expect(getPredictionStatus(row({ tip_successful: "false" }))).toBe("lost");
    expect(getPredictionStatus(row({ tip_successful: 0 }))).toBe("lost");
    expect(
      getPredictionStatus(row({ pending: true, tip_successful: true })),
    ).toBe("pending");
    expect(getPredictionStatus(row({ tip_successful: "not recorded" }))).toBe(
      "unknown",
    );

    const unknown = row({ status: "unknown" });
    expect(
      getPredictionStatus({
        ...unknown,
        pending: true,
        tip_successful: true,
      }),
    ).toBe("pending");
    expect(getPredictionStatus({ ...unknown, tip_successful: true })).toBe(
      "won",
    );
  });

  it("recognizes void and legacy result labels", () => {
    expect(getPredictionStatus(row({ result: "Push" }))).toBe("void");
    expect(getPredictionStatus(row({ result: "WIN" }))).toBe("won");
    expect(getPredictionStatus(row({ result: "2-1" }))).toBe("unknown");
  });

  it("preserves legacy pending and creation-date fields without fabricating either", () => {
    const parsed = parseLegacyHistory(
      [
        {
          home_team: "Home",
          away_team: "Away",
          tip: "Home win",
          pending: true,
          created_at: "2026-12-01T10:00:00Z",
        },
        {
          home_team: "No date",
          tip: "Draw",
          result: "pending",
          tip_successful: true,
        },
      ],
      "express-api",
    );

    expect(parsed[0].status).toBe("pending");
    expect(parsed[0].match_dat).toBe("2026-12-01T10:00:00Z");
    expect(parsed[0].date_kind).toBe("recorded");
    expect(parsed[1].status).toBe("pending");
    expect(parsed[1].match_dat).toBe("");
    expect(parsed[1].date_kind).toBe("unavailable");
    expect(parsed[1].tip_successful).toBeNull();
  });
});

describe("prediction history aggregates", () => {
  it("excludes pending, void and unknown rows from win rate and ROI", () => {
    const matches = [
      row({
        match_dat: "2026-12-18T12:00:00.000Z",
        tip_successful: true,
        tip_profit: 1.1,
        stake_units: 1,
        tip_odd: 2.1,
      }),
      row({
        match_dat: "2026-12-17T12:00:00.000Z",
        tip_successful: false,
        tip_profit: -1,
        stake_units: 1,
        tip_odd: 1.9,
      }),
      row({
        match_dat: "2026-12-19T12:00:00.000Z",
        pending: true,
        tip_profit: 0,
        stake_units: 1,
      }),
      row({ result: "void", tip_profit: 0, stake_units: 1 }),
      row({ tip_successful: "unavailable", tip_profit: 50, stake_units: 1 }),
    ];

    const summary = summarizePredictionHistory(matches);
    expect(summary).toMatchObject({
      total: 5,
      won: 1,
      lost: 1,
      pending: 1,
      void: 1,
      unknown: 1,
      settled: 2,
      winRate: 50,
      profitSamples: 2,
      roiSamples: 2,
      roiEligible: 2,
      totalStaked: 2,
      averageOdds: 2,
      oddsSamples: 5,
      currentStreak: { type: "won", streak: 1 },
    });
    expect(summary.totalProfit).toBeCloseTo(0.1);
    expect(summary.roi).toBeCloseTo(5);
    expect(summary.averageOdds).toBeCloseTo(2);
  });

  it("leaves ROI unavailable when stake or profit is missing", () => {
    const summary = summarizePredictionHistory([
      row({ tip_successful: true, tip_profit: null, stake_units: 1 }),
      row({ tip_successful: false, tip_profit: -1, stake_units: null }),
    ]);
    expect(summary.winRate).toBe(50);
    expect(summary.roi).toBeNull();
    expect(summary.roiSamples).toBe(0);
    expect(summary.roiEligible).toBe(2);
    expect(summary.totalProfit).toBe(-1);
    expect(summary.profitSamples).toBe(1);
  });

  it("returns null rates for an empty or wholly unsettled record", () => {
    expect(summarizePredictionHistory([])).toMatchObject({
      total: 0,
      winRate: null,
      roi: null,
      totalProfit: null,
      averageOdds: null,
      latestTimestamp: null,
    });
    expect(
      summarizePredictionHistory([row({ pending: true })]).winRate,
    ).toBeNull();
  });

  it("groups the stored pick/market labels without inventing a market split", () => {
    const groups = summarizeByMarket([
      row({ tip: "Home win", tip_successful: true }),
      row({ tip: "Home win", tip_successful: false }),
      row({ tip: "Over 2.5", pending: true }),
    ]);
    expect(groups.map((group) => group.label)).toEqual([
      "Home win",
      "Over 2.5",
    ]);
    expect(groups[0].summary.settled).toBe(2);
    expect(groups[1].summary.pending).toBe(1);
  });
});

describe("legacy history validation", () => {
  it("normalizes source fields and preserves unavailable values as null", () => {
    const rows = parseLegacyHistory(
      [
        {
          id: "legacy-1",
          match_dat: "2026-12-01",
          home_team: "Chelsea",
          away_team: "Everton",
          tip: "Home Win",
          tip_odd: "2.0",
          fair_odd: "not supplied",
          tip_successful: "false",
          tip_profit: "-1",
          result: "0-1",
        },
      ],
      "express-api",
    );
    expect(rows[0]).toMatchObject({
      id: "legacy-1",
      source: "express-api",
      status: "lost",
      tip_successful: false,
      tip_odd: 2,
      fair_odd: null,
      tip_profit: -1,
      stake_units: null,
      result: "0-1",
    });
  });

  it("rejects malformed payloads instead of silently dropping rows", () => {
    expect(() => parseLegacyHistory({ data: [] }, "express-api")).toThrow(
      "unexpected payload",
    );
    expect(() =>
      parseLegacyHistory([{ away_team: "Everton" }], "express-api"),
    ).toThrow("home_team");
  });
});
