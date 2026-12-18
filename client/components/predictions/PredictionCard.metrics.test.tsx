/**
 * Model-vs-market metrics on the prediction card — ported from the uploaded
 * `PredictionCard.metrics.test.tsx`, re-targeted at this site's card.
 *
 * Kept: confidence bands, the ARIA meter, implied probability, the edge line
 * (including negative gaps and the silence-at-parity rule) and the market
 * heading rule. Added: this site's feed carries no confidence value yet, so
 * the card must hide the band/meter/edge rather than invent one — the last
 * case pins that. The source's kickoff-countdown cases were dropped: that
 * component was not part of the upload.
 */
// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PredictionCard, type Prediction } from "./PredictionCard";

const PREDICTION: Prediction = {
  id: 1,
  home_team: "Arsenal",
  away_team: "Chelsea",
  competition_name: "Premier League",
  competition_cluster: "England",
  federation: "England",
  season: "2026/2027",
  start_date: "2026-09-20T16:30:00.000Z",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.8, X: 3.4, "2": 2.9 },
  is_expired: false,
  market: "classic",
  result: "",
  last_update_at: "2026-09-20T10:00:00.000Z",
  confidence: 72,
};

function renderCard(overrides: Partial<Prediction> = {}) {
  return render(<PredictionCard prediction={{ ...PREDICTION, ...overrides }} />);
}

afterEach(cleanup);

describe("PredictionCard model-vs-market read", () => {
  it("shows the confidence band and a full-width meter", () => {
    renderCard();
    expect(screen.getByText("72% · Strong")).toBeTruthy();

    const meter = screen.getByRole("meter", { name: "Model confidence" });
    expect(meter.getAttribute("aria-valuenow")).toBe("72");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect((meter.firstElementChild as HTMLElement).style.width).toBe("72%");
  });

  it("bands a middling pick as fair and a weak one as cautious", () => {
    const { rerender } = renderCard({ confidence: 61 });
    expect(screen.getByText("61% · Fair")).toBeTruthy();

    rerender(<PredictionCard prediction={{ ...PREDICTION, confidence: 41 }} />);
    expect(screen.getByText("41% · Cautious")).toBeTruthy();
  });

  it("states what the price implies and the gap against the model", () => {
    renderCard();
    // 1.80 claims 56%; the model's 72% is 16 points above it.
    expect(screen.getByText("Price implies 56%")).toBeTruthy();
    expect(screen.getByText("+16 pts vs market")).toBeTruthy();
  });

  it("prints a negative gap rather than hiding a pick the market likes more", () => {
    renderCard({ confidence: 30 });
    expect(screen.getByText("-26 pts vs market")).toBeTruthy();
  });

  it("stays silent when the model and the price agree", () => {
    renderCard({ confidence: 56 });
    expect(screen.getByText("Price implies 56%")).toBeTruthy();
    expect(screen.queryByText(/pts vs market/)).toBeNull();
  });

  it("says so when there is no usable price instead of inventing one", () => {
    const { rerender } = renderCard({ odds: {} });
    expect(screen.getByText("No market price")).toBeTruthy();
    expect(screen.queryByText(/pts vs market/)).toBeNull();

    rerender(
      <PredictionCard
        prediction={{ ...PREDICTION, odds: { "2": 2.9 } }}
      />,
    );
    expect(screen.getByText("No market price")).toBeTruthy();
  });

  it("does not reuse kickoff or retrieval time as a source update", () => {
    const { rerender } = renderCard();
    expect(screen.getByText(/^Updated/)).toBeTruthy();

    rerender(<PredictionCard prediction={{ ...PREDICTION, last_update_at: "" }} />);
    expect(screen.queryByText(/^Updated/)).toBeNull();
  });

  it("names the market on the pick row, falling back to the neutral label", () => {
    const { rerender } = renderCard();
    expect(screen.getByText("Match result")).toBeTruthy();

    rerender(
      <PredictionCard
        prediction={{ ...PREDICTION, market: "btts", prediction: "Both teams to score" }}
      />,
    );
    // The pick text and the market name coincide, so the heading stays neutral
    // rather than printing the same words twice.
    expect(screen.getAllByText("Both teams to score")).toHaveLength(1);
    expect(screen.getByText("Pick")).toBeTruthy();

    rerender(
      <PredictionCard
        prediction={{ ...PREDICTION, market: "", prediction: "Win either half" }}
      />,
    );
    expect(screen.getByText("Pick")).toBeTruthy();
  });

  it("hides band, meter and edge when the feed carries no confidence", () => {
    const { confidence: _c, ...withoutConfidence } = PREDICTION;
    void _c;
    render(<PredictionCard prediction={withoutConfidence} />);

    expect(screen.queryByRole("meter", { name: "Model confidence" })).toBeNull();
    expect(screen.queryByText(/· Strong|· Fair|· Cautious/)).toBeNull();
    expect(screen.queryByText(/pts vs market/)).toBeNull();
    // The price's own read still stands on its own.
    expect(screen.getByText("Price implies 56%")).toBeTruthy();
  });

  it("does not link to ungenerated dynamic match URLs on the static host", () => {
    renderCard();

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText(/View match details/i)).toBeNull();
    expect(screen.getByText("Price implies 56%")).toBeTruthy();
  });
});
