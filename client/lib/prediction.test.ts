// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  isPrediction,
  readEmbeddedPrediction,
  type Prediction,
} from "./prediction";

const MATCH: Prediction = {
  id: 44,
  start_date: "2026-12-20T16:30:00Z",
  home_team: "Arsenal",
  away_team: "Chelsea",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.8 },
  competition_name: "Premier League",
  competition_cluster: "Soccer",
  federation: "UEFA",
  season: "Emirates Stadium",
  is_expired: false,
  market: "espn_odds",
  result: "",
  last_update_at: "2026-12-18T12:00:00Z",
};

afterEach(() => {
  document.body.innerHTML = "";
  sessionStorage.clear();
});

describe("embedded prediction data", () => {
  it("reads only valid JSON for the requested generated ID", () => {
    const script = document.createElement("script");
    script.id = "prerendered-prediction";
    script.type = "application/json";
    script.textContent = JSON.stringify(MATCH);
    document.body.appendChild(script);

    expect(readEmbeddedPrediction("44")).toEqual(MATCH);
    expect(readEmbeddedPrediction("45")).toBeNull();
    script.textContent = "{not-json";
    expect(readEmbeddedPrediction("44")).toBeNull();
  });

  it("rejects incomplete records instead of hydrating display fallbacks", () => {
    expect(isPrediction({ ...MATCH, home_team: "" })).toBe(false);
    expect(isPrediction({ ...MATCH, start_date: "not-a-date" })).toBe(false);
    expect(isPrediction({ ...MATCH, id: -1 })).toBe(false);
    expect(isPrediction(MATCH)).toBe(true);
  });
});
