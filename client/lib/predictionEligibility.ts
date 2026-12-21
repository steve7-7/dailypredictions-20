import type { Prediction } from "@/lib/prediction";
import type { EspnOddsRow } from "@shared/espnOdds";

export type OddsRowMapper = (row: EspnOddsRow, fetchedAt: string) => Prediction;

const LEAGUE_PATH_RE =
  /^(basketball|football|soccer|baseball|hockey|tennis|mma)\/[a-z0-9][a-z0-9._-]{0,79}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validTeam(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 1;
}

/**
 * A card/navigation record is trustworthy for match details only when it has
 * the same canonical identity and displayed-pick proof as an eligible feed row.
 * This prevents legacy synthetic IDs or incomplete cached rows from opening a
 * seemingly valid match URL that no provider can verify.
 */
export function isMatchDetailPrediction(value: unknown): value is Prediction {
  if (!isRecord(value) || !isRecord(value.odds)) return false;
  const homeTeam =
    typeof value.home_team === "string" ? value.home_team.trim() : "";
  const awayTeam =
    typeof value.away_team === "string" ? value.away_team.trim() : "";
  const leaguePath =
    typeof value.leaguePath === "string" ? value.leaguePath.trim() : "";
  const competition =
    typeof value.competition_name === "string"
      ? value.competition_name.trim()
      : "";
  const pick = typeof value.prediction === "string" ? value.prediction : "";

  return (
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.start_date === "string" &&
    Number.isFinite(Date.parse(value.start_date)) &&
    validTeam(homeTeam) &&
    validTeam(awayTeam) &&
    homeTeam.toLocaleLowerCase() !== awayTeam.toLocaleLowerCase() &&
    Boolean(competition) &&
    LEAGUE_PATH_RE.test(leaguePath) &&
    Boolean(pick.trim()) &&
    validPrice(value.odds[pick])
  );
}

/**
 * Reject incomplete feed rows instead of allowing card display fallbacks
 * (for example "Home", a fabricated ID, or the fetch time) into a prediction
 * card or its details URL. Static manifests and live boards share this gate.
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
    !LEAGUE_PATH_RE.test(leaguePath) ||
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
    // Retrieval time belongs to the payload/manifest, not match editorial data.
    last_update_at: "",
  };
}
