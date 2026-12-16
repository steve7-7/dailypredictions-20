/**
 * Model-vs-market metrics for prediction cards.
 *
 * Ported from the uploaded `utils/predictionMetrics` used by the source
 * `PredictionCard`: pure functions only — what a price implies, how far the
 * model sits from it, and how a confidence value bands. Nothing here touches
 * the network, so the numbers can never drift from a feed.
 */

export type ConfidenceBand = "strong" | "fair" | "cautious";

/** Strong ≥ 70, fair 50–69, cautious < 50 — the bands the board copy uses. */
export function confidenceBand(confidence: number): ConfidenceBand {
  if (confidence >= 70) return "strong";
  if (confidence >= 50) return "fair";
  return "cautious";
}

export function confidenceBandLabel(band: ConfidenceBand): string {
  switch (band) {
    case "strong":
      return "Strong";
    case "fair":
      return "Fair";
    case "cautious":
      return "Cautious";
  }
}

/** Decimal odds → rounded implied probability %; null when unusable. */
export function impliedProbability(odd: number | null | undefined): number | null {
  if (typeof odd !== "number" || !Number.isFinite(odd) || odd <= 1) return null;
  const pct = Math.round((100 / odd));
  if (!Number.isFinite(pct) || pct <= 0 || pct >= 100) return null;
  return pct;
}

/**
 * Points between the model and the price. Negative values are kept: a pick
 * the market likes more than the model is information, not an omission.
 */
export function valueEdgePoints(
  confidence: number | null | undefined,
  implied: number | null | undefined,
): number | null {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) return null;
  if (implied == null) return null;
  return Math.round(confidence - implied);
}

/** Gaps smaller than this are noise; the card stays silent about them. */
export const VALUE_EDGE_MIN = 5;

export interface ValueEdge {
  text: string;
  above: boolean;
}

export function valueEdgeLabel(points: number | null): ValueEdge | null {
  if (points == null) return null;
  if (Math.abs(points) < VALUE_EDGE_MIN) return null;
  const above = points > 0;
  return {
    text: `${above ? "+" : ""}${points} pts vs market`,
    above,
  };
}

/**
 * The heading beside the pick. Market codes map to readable names; anything
 * unknown falls back to the pick text itself, which makes the card render the
 * neutral "Pick" heading instead of printing the same words twice.
 */
export function marketLabel(market: string | undefined, prediction: string): string {
  const key = (market ?? "").trim().toLowerCase();
  switch (key) {
    case "classic":
    case "match_result":
    case "1":
    case "x":
    case "2":
    case "1x":
    case "12":
    case "x2":
      return "Match result";
    case "btts":
    case "gg":
      return "Both teams to score";
    case "over_25":
      return "Over 2.5 goals";
    case "over_35":
      return "Over 3.5 goals";
    case "home_win":
      return "Home win";
    case "away_win":
      return "Away win";
    case "espn_odds":
      return "Market favourite";
    default:
      return prediction;
  }
}
