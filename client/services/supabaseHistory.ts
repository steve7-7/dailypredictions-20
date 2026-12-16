/**
 * Supabase prediction-history reader (frontend only).
 *
 * Reads the existing `public.predictions` table of the connected Supabase
 * project ("Live Score Dashboard", ref vgofxfjbcaplgrhodxmn) over PostgREST.
 * Uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` via `supabaseClient.ts`.
 *
 * This module is strictly READ-ONLY: it only GETs rows. Nothing on the
 * Supabase side (tables, policies, functions, migrations) is created or
 * modified.
 */
import type { HistoryMatch } from "@/pages/PastPredictions";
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

/**
 * Maps one `public.predictions` row onto the history page's `HistoryMatch`.
 * Fields the table does not carry (sport/country/league/fair odd) fall back
 * to neutral values; the page renders them as "—"/omitted.
 */
export function mapSupabaseRow(row: SupabasePredictionRow): HistoryMatch {
  const status = (row.status ?? "").toLowerCase().trim();
  const odd = Number(row.odd_value ?? 0) || 0;
  const won = status === "win";
  const settled = won || status === "loss";
  const { home, away } = splitFixture(row.fixture_name ?? "");

  return {
    match_dat: row.created_at ?? "",
    sport: "", // not stored in public.predictions — page shows a fallback
    country: "",
    league: "",
    home_team: home,
    away_team: away,
    tip: row.prediction_type,
    // No fair price in the source table: fair = tip keeps Value Edge neutral.
    fair_odd: odd,
    tip_odd: odd,
    result: status ? status.toUpperCase() : "",
    tip_successful: won,
    // 1-unit stake: win → +(odd − 1), loss → −1, pending → 0.
    tip_profit: settled ? (won ? odd - 1 : -1) : 0,
    pending: status === "pending",
  };
}

/** Fetches raw `public.predictions` rows over PostgREST (anon role). */
export async function fetchSupabasePredictionRows(
  signal?: AbortSignal,
): Promise<SupabasePredictionRow[]> {
  const { url, anonKey } = getSupabaseConfig();
  const rows = await fetchJsonWithTimeout<unknown>(
    `${url}/rest/v1/predictions?select=*&order=created_at.desc`,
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
  return rows as SupabasePredictionRow[];
}

/**
 * Fetches prediction history from Supabase (PostgREST, anon role).
 * Throws on network/HTTP/payload errors so callers can fall back.
 */
export async function fetchSupabaseHistory(
  signal?: AbortSignal,
): Promise<HistoryMatch[]> {
  const rows = await fetchSupabasePredictionRows(signal);
  return rows.map(mapSupabaseRow);
}

/**
 * Fetches Betigolo history via the Supabase `rapidapi` Edge Function (used on
 * static hosting such as GitHub Pages where `/api/betigolo-history` does not exist).
 */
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
  if (!Array.isArray(rows)) {
    throw new Error("Supabase rapidapi: unexpected history payload");
  }
  return rows as HistoryMatch[];
}
