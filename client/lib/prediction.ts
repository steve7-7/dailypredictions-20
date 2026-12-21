export {
  predictionCanonicalUrl,
  predictionDetailPath,
  predictionLiveDetailPath,
} from "@shared/seoRoutes";
import { PRERENDERED_PREDICTION_ID } from "@shared/matchManifest";

export { PRERENDERED_PREDICTION_ID } from "@shared/matchManifest";

export interface Prediction {
  id: number;
  start_date: string;
  home_team: string;
  away_team: string;
  prediction: string;
  status: string;
  odds: Record<string, number>;
  competition_name: string;
  competition_cluster: string;
  federation: string;
  season: string;
  is_expired: boolean;
  market: string;
  result: string;
  last_update_at: string;
  /** Optional model confidence (0–100); metrics hide when absent. */
  confidence?: number;
  homeLogo?: string;
  awayLogo?: string;
  leagueLogo?: string;
  leagueFlag?: string;
  homeForm?: string;
  awayForm?: string;
  homeRecord?: string;
  awayRecord?: string;
  spread?: number | null;
  overUnder?: number | null;
  sport?: string;
  /** ESPN board path used for league context and manifest filtering. */
  leaguePath?: string;
}

const SNAPSHOT_PREFIX = "scorepredicted:prediction:";
const SNAPSHOT_TTL_MS = 15 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isPrediction(value: unknown): value is Prediction {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.home_team === "string" &&
    value.home_team.trim().length > 0 &&
    typeof value.away_team === "string" &&
    value.away_team.trim().length > 0 &&
    typeof value.start_date === "string" &&
    Number.isFinite(Date.parse(value.start_date)) &&
    typeof value.competition_name === "string" &&
    isRecord(value.odds)
  );
}

export function savePredictionSnapshot(prediction: Prediction): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(
      `${SNAPSHOT_PREFIX}${prediction.id}`,
      JSON.stringify({ savedAt: Date.now(), prediction }),
    );
  } catch {
    // Ignore storage errors (private mode / quota).
  }
}

export function readPredictionSnapshot(id: string): Prediction | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${SNAPSHOT_PREFIX}${id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        savedAt?: number;
        prediction?: unknown;
      };
      if (
        typeof parsed.savedAt === "number" &&
        Date.now() - parsed.savedAt < SNAPSHOT_TTL_MS &&
        isPrediction(parsed.prediction) &&
        String(parsed.prediction.id) === id
      ) {
        return parsed.prediction;
      }
    }

    const boardRaw = sessionStorage.getItem(
      "scorepredicted:today-predictions:v2",
    );
    if (boardRaw) {
      const board = JSON.parse(boardRaw) as {
        savedAt?: number;
        data?: unknown;
      };
      if (
        Array.isArray(board.data) &&
        typeof board.savedAt === "number" &&
        Date.now() - board.savedAt < SNAPSHOT_TTL_MS
      ) {
        const match = board.data.find(
          (item): item is Prediction =>
            isPrediction(item) && String(item.id) === id,
        );
        return match ?? null;
      }
    }
  } catch {
    // Ignore malformed storage entries.
  }
  return null;
}

/** Read the real match embedded by the build into one generated HTML page. */
export function readEmbeddedPrediction(id: string): Prediction | null {
  if (typeof document === "undefined") return null;
  const script = document.getElementById(PRERENDERED_PREDICTION_ID);
  if (!script) return null;
  try {
    const parsed: unknown = JSON.parse(script.textContent ?? "");
    return isPrediction(parsed) && String(parsed.id) === id ? parsed : null;
  } catch {
    return null;
  }
}
