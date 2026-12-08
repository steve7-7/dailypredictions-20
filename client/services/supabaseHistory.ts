/**
 * Supabase prediction-history reader (frontend only).
 *
 * Reads the existing `public.predictions` table of the connected Supabase
 * project ("Live Score Dashboard", ref vgofxfjbcaplgrhodxmn) over PostgREST.
 * RLS grants public read access ("Allow public read access to predictions",
 * qual = true), so the anon key below is sufficient — it is a public,
 * browser-safe credential by design; row-level security enforces access.
 *
 * This module is strictly READ-ONLY: it only GETs rows. Nothing on the
 * Supabase side (tables, policies, functions, migrations) is created or
 * modified. If Supabase is unreachable, callers fall back to their legacy
 * feed — see PastPredictions.tsx.
 */
import type { HistoryMatch } from "@/pages/PastPredictions";

const SUPABASE_URL = "https://vgofxfjbcaplgrhodxmn.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnb2Z4ZmpiY2FwbGdyaG9keG1uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1MjE3MjEsImV4cCI6MjA4OTA5NzcyMX0.iRI_xV4Eqfc5i5D8EYDNMZWcXRkLYaItG13H0QgAMiw";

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

const REQUEST_TIMEOUT_MS = 8000;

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

/**
 * Fetches prediction history from Supabase (PostgREST, anon role).
 * Throws on network/HTTP/payload errors so callers can fall back.
 */
export async function fetchSupabaseHistory(): Promise<HistoryMatch[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/predictions?select=*&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Accept: "application/json",
        },
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      throw new Error(`Supabase ${res.status} ${res.statusText}`);
    }
    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) {
      throw new Error("Supabase: unexpected payload (expected an array)");
    }
    return (rows as SupabasePredictionRow[]).map(mapSupabaseRow);
  } finally {
    clearTimeout(timer);
  }
}
