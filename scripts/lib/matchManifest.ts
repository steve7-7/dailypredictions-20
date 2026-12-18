import type { Prediction } from "../../client/lib/prediction";
import type { EspnOddsPayload, EspnOddsRow } from "../../shared/espnOdds";
import type { MatchManifest } from "../../shared/matchManifest";

export type OddsRowMapper = (row: EspnOddsRow, fetchedAt: string) => Prediction;

function validTeam(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 1;
}

/**
 * Reject incomplete feed rows instead of allowing the card mapper's display
 * fallbacks (for example "Home" or the fetch time) into static content.
 */
export function eligibleMatchPrediction(
  row: EspnOddsRow,
  fetchedAt: string,
  mapRow: OddsRowMapper,
): Prediction | null {
  const eventId = Number(row.event_id);
  const kickoff = row.kickoff?.trim() ?? "";
  const homeTeam = row.home_team?.trim() ?? "";
  const awayTeam = row.away_team?.trim() ?? "";
  const competition = row.league?.trim() ?? "";
  const leaguePath = row.league_path?.trim() ?? "";

  if (
    !Number.isSafeInteger(eventId) ||
    eventId <= 0 ||
    String(eventId) !== row.event_id ||
    !Number.isFinite(Date.parse(kickoff)) ||
    !validTeam(homeTeam) ||
    !validTeam(awayTeam) ||
    homeTeam.toLocaleLowerCase() === awayTeam.toLocaleLowerCase() ||
    !competition ||
    !/^(basketball|football|soccer|baseball|hockey|tennis|mma)\/[a-z0-9][a-z0-9._-]{0,79}$/.test(
      leaguePath,
    ) ||
    !Number.isFinite(Date.parse(fetchedAt))
  ) {
    return null;
  }

  const mapped = mapRow(row, fetchedAt);
  const pickPrice = mapped.odds?.[mapped.prediction];
  if (
    mapped.id !== eventId ||
    mapped.start_date !== row.kickoff ||
    mapped.home_team !== row.home_team ||
    mapped.away_team !== row.away_team ||
    !validPrice(pickPrice)
  ) {
    return null;
  }

  return {
    ...mapped,
    start_date: kickoff,
    home_team: homeTeam,
    away_team: awayTeam,
    competition_name: competition,
    leaguePath,
    season: row.venue?.trim() ?? "",
    // Retrieval time belongs to manifest.generatedAt, not match editorial data.
    last_update_at: "",
  };
}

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
