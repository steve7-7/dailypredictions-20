/** Read-only Supabase prediction-history readers for browser/static hosting. */
import {
  decimalOdds,
  normalizePredictionStatus,
  parseLegacyHistory,
  withPredictionStatus,
  type HistoryMatch,
} from "@/lib/predictionHistory";
import {
  DEFAULT_TIMEOUT_MS,
  fetchJsonWithTimeout,
  getRapidApiFunctionHeaders,
  getSupabaseConfig,
  getSupabaseRestHeaders,
} from "./supabaseClient";

/** Row shape of `public.predictions` (read via PostgREST `select=*`). */
export interface SupabasePredictionRow {
  id?: string;
  fixture_name: string;
  prediction_type: string;
  odd_value: number | string | null;
  status?: string | null;
  access_level?: string | null;
  created_at?: string | null;
}

/** Splits "Home vs Away" into its two teams (tolerant of "vs." casing). */
export function splitFixture(fixture: string): { home: string; away: string } {
  const parts = (fixture ?? "").split(/\s+vs\.?\s+/i);
  if (parts.length >= 2) {
    return {
      home: parts[0].trim(),
      away: parts.slice(1).join(" vs ").trim(),
    };
  }
  return { home: (fixture ?? "").trim(), away: "" };
}

/** Map only stored fields; unavailable scores and fair prices stay null/empty. */
export function mapSupabaseRow(row: SupabasePredictionRow): HistoryMatch {
  const status = normalizePredictionStatus(row.status);
  const odd = decimalOdds(row.odd_value);
  const settled = status === "won" || status === "lost";
  const { home, away } = splitFixture(row.fixture_name ?? "");
  const recordedAt =
    typeof row.created_at === "string" ? row.created_at.trim() : "";
  const profit =
    status === "won"
      ? odd !== null
        ? odd - 1
        : null
      : status === "lost"
        ? -1
        : status === "void"
          ? 0
          : null;

  return withPredictionStatus({
    id: row.id,
    match_dat: recordedAt,
    date_kind: recordedAt ? "recorded" : "unavailable",
    sport: "",
    country: "",
    league: "",
    home_team: home,
    away_team: away,
    tip: row.prediction_type,
    fair_odd: null,
    tip_odd: odd,
    result: "",
    tip_successful: status === "won" ? true : status === "lost" ? false : null,
    tip_profit: profit,
    // Public performance uses a disclosed flat one-unit staking assumption.
    stake_units: settled ? 1 : status === "void" ? 0 : null,
    status,
    source: "supabase-table",
  });
}

async function requestPredictionRows(
  query: string,
  signal?: AbortSignal,
): Promise<unknown[]> {
  const { url, anonKey } = getSupabaseConfig();
  const rows = await fetchJsonWithTimeout<unknown>(
    `${url}/rest/v1/predictions?${query}`,
    {
      headers: getSupabaseRestHeaders(anonKey),
      timeoutMs: DEFAULT_TIMEOUT_MS,
      label: "Supabase",
      signal,
    },
  );
  if (!Array.isArray(rows)) {
    throw new Error("Supabase: unexpected payload (expected an array)");
  }
  return rows;
}

function publicRow(value: unknown, index: number): SupabasePredictionRow {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Supabase public row ${index + 1} is not an object`);
  }
  const row = value as Record<string, unknown>;
  if (row.access_level !== "free") {
    throw new Error(
      `Supabase public row ${index + 1} is not explicitly marked free`,
    );
  }
  for (const field of ["fixture_name", "prediction_type"] as const) {
    if (typeof row[field] !== "string" || !row[field].trim()) {
      throw new Error(`Supabase public row ${index + 1} has no ${field}`);
    }
  }
  if (typeof row.odd_value !== "number" && typeof row.odd_value !== "string") {
    throw new Error(`Supabase public row ${index + 1} has invalid odds`);
  }
  return value as SupabasePredictionRow;
}

/**
 * Public history is restricted to free rows in both the query and mapper.
 * This defense-in-depth check prevents premium rows appearing if RLS is wrong.
 */
export async function fetchPublicSupabasePredictionRows(
  signal?: AbortSignal,
): Promise<SupabasePredictionRow[]> {
  const rows = await requestPredictionRows(
    "select=*&access_level=eq.free&order=created_at.desc",
    signal,
  );
  return rows.map(publicRow);
}

export async function fetchSupabaseHistory(
  signal?: AbortSignal,
): Promise<HistoryMatch[]> {
  const rows = await fetchPublicSupabasePredictionRows(signal);
  return rows.map(mapSupabaseRow);
}

/** Fetch and validate legacy history through the Supabase Edge Function. */
export async function fetchSupabaseBetigoloHistory(
  signal?: AbortSignal,
): Promise<HistoryMatch[]> {
  const { url, anonKey } = getSupabaseConfig();
  const rows = await fetchJsonWithTimeout<unknown>(
    `${url}/functions/v1/rapidapi?service=betigoloHistory`,
    {
      headers: getRapidApiFunctionHeaders(anonKey),
      timeoutMs: DEFAULT_TIMEOUT_MS,
      label: "Supabase rapidapi",
      signal,
    },
  );
  return parseLegacyHistory(rows, "supabase-edge");
}
