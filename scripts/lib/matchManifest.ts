import type { Prediction } from "../../client/lib/prediction";
import {
  eligibleMatchPrediction,
  type OddsRowMapper,
} from "../../client/lib/predictionEligibility";
import type { EspnOddsPayload } from "../../shared/espnOdds";
import type { MatchManifest } from "../../shared/matchManifest";

export { eligibleMatchPrediction } from "../../client/lib/predictionEligibility";
export type { OddsRowMapper } from "../../client/lib/predictionEligibility";

export function createMatchManifest(
  payload: EspnOddsPayload,
  mapRow: OddsRowMapper,
): MatchManifest<Prediction> {
  const matches = new Map<number, Prediction>();
  for (const row of payload.matches) {
    const prediction = eligibleMatchPrediction(row, payload.fetchedAt, mapRow);
    if (prediction && !matches.has(prediction.id)) {
      matches.set(prediction.id, prediction);
    }
  }

  return {
    version: 1,
    generatedAt: payload.fetchedAt,
    source: "espn-odds",
    matches: [...matches.values()].sort(
      (a, b) =>
        Date.parse(a.start_date) - Date.parse(b.start_date) || a.id - b.id,
    ),
    warnings: payload.warnings.filter(
      (warning): warning is string => typeof warning === "string",
    ),
  };
}

export function assertCompleteFeed(manifest: MatchManifest): void {
  const failures = manifest.warnings.filter(
    (warning) =>
      warning.includes("ESPN scoreboard") ||
      warning === "a scoreboard request failed unexpectedly",
  );
  if (failures.length > 0) {
    throw new Error(
      `Refusing to publish an incomplete match manifest: ${failures.join("; ")}`,
    );
  }
}

function serializeJsonForHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** JSON in a script element must not be able to terminate that element. */
export function serializeHydrationData(prediction: Prediction): string {
  return serializeJsonForHtml(prediction);
}

export function serializeMatchManifest(
  manifest: MatchManifest<Prediction>,
): string {
  return serializeJsonForHtml(manifest);
}
