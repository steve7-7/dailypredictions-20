// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parsePerformanceStats } from "./performanceStats";

const valid = {
  tipster_id: "tipster-1",
  tipster_name: "Real Tipster",
  total_predictions: 20,
  correct_predictions: 12,
  accuracy: 60,
  total_profit_loss: 3.5,
  roi: 17.5,
  win_rate: 60,
};

describe("performance API validation", () => {
  it("accepts complete rows from supported API envelopes", () => {
    expect(parsePerformanceStats([valid])).toEqual([valid]);
    expect(parsePerformanceStats({ data: [valid] })).toEqual([valid]);
    expect(parsePerformanceStats({ tipsters: [valid] })).toEqual([valid]);
  });

  it("skips incomplete, inconsistent, non-finite, and duplicate rows", () => {
    const rows = parsePerformanceStats({
      data: [
        valid,
        { ...valid, tipster_name: "Duplicate" },
        { ...valid, tipster_id: "missing", roi: undefined },
        { ...valid, tipster_id: "string", accuracy: "60" },
        { ...valid, tipster_id: "count", correct_predictions: 21 },
        { ...valid, tipster_id: "percent", win_rate: 101 },
        { ...valid, tipster_id: "infinite", total_profit_loss: Infinity },
        null,
      ],
    });
    expect(rows).toEqual([valid]);
  });

  it("returns an honest empty list for unknown payload shapes", () => {
    expect(parsePerformanceStats({ unexpected: [valid] })).toEqual([]);
    expect(parsePerformanceStats(null)).toEqual([]);
  });
});
