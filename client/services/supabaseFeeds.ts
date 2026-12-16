/**
 * Static-host-safe data loaders backed by the existing Express `/api/*` routes
 * when available and falling back directly to the Supabase project
 * (`vgofxfjbcaplgrhodxmn`) on static hosts such as GitHub Pages.
 */
import type { Prediction } from "@/components/predictions/PredictionCard";
import type { HistoryMatch } from "@/pages/PastPredictions";
import {
  espnOddsToPredictions,
  fetchEspnOdds,
  type EspnTransport,
  type LiveFeedMatch,
} from "./espnDirect";
import {
  DEFAULT_TIMEOUT_MS,
  fetchJsonWithTimeout,
  getRapidApiFunctionHeaders,
  getSupabaseConfig,
} from "./supabaseClient";
import {
  fetchSupabaseBetigoloHistory,
  fetchSupabaseHistory,
  fetchSupabasePredictionRows,
  splitFixture,
  type SupabasePredictionRow,
} from "./supabaseHistory";

export type { LiveFeedMatch };
export type PredictionsFeedSource =
  | "api"
  | "supabase-edge"
  | "espn-odds"
  | "supabase-db";

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function stableNumericId(rawId: string | undefined, fallback: number): number {
  if (!rawId) return fallback;
  const parsed = Number(rawId);
  if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
  let hash = 0;
  for (let i = 0; i < rawId.length; i++) {
    hash = (hash * 31 + rawId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || fallback;
}

/** Maps a `public.predictions` row onto the prediction card shape. */
export function mapSupabaseRowToPrediction(
  row: SupabasePredictionRow,
  index = 0,
): Prediction {
  const status = (row.status ?? "").toLowerCase().trim();
  const settled = status === "win" || status === "loss";
  const odd = Number(row.odd_value ?? 0);
  const { home, away } = splitFixture(row.fixture_name ?? "");
  const timestamp = row.created_at || new Date().toISOString();

  return {
    id: stableNumericId(row.id, 100_000 + index + 1),
    start_date: timestamp,
    home_team: home || row.fixture_name || "TBD",
    away_team: away,
    prediction: row.prediction_type,
    status: settled ? "finished" : status || "upcoming",
    odds: Number.isFinite(odd) && odd > 0 ? { [row.prediction_type]: odd } : {},
    competition_name: "Featured Picks",
    competition_cluster: "Supabase",
    federation: "",
    season: "",
    is_expired: settled,
    market: "",
    result: settled ? status.toUpperCase() : "",
    last_update_at: timestamp,
  };
}

/**
 * Loads daily predictions:
 *   1. `/api/predictions` (Express backend / local dev)
 *   2. Supabase `rapidapi` Edge Function (`service=predictions`)
 *   3. Keyless ESPN pre-match odds (`/api/matches/odds` → direct browser ESPN)
 *   4. Supabase `public.predictions` table (PostgREST)
 *
 * A healthy `200` with `{ data: [] }` from `/api/predictions` or `rapidapi` is
 * returned as-is rather than masked by fallback rows.
 */
export async function fetchPredictionsFeed(
  options: {
    market?: string;
    isoDate?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
  } = {},
): Promise<{
  data: Prediction[];
  source: PredictionsFeedSource;
  oddsSource?: EspnTransport;
}> {
  const { market, isoDate, signal, timeoutMs = 10_000 } = options;
  const apiParams = new URLSearchParams();
  if (market) apiParams.set("market", market);
  if (isoDate) apiParams.set("iso_date", isoDate);
  const apiQuery = apiParams.toString();
  const apiUrl = apiQuery ? `/api/predictions?${apiQuery}` : "/api/predictions";

  let apiErr: unknown;
  try {
    const result = await fetchJsonWithTimeout<{ data?: unknown }>(apiUrl, {
      headers: { Accept: "application/json" },
      timeoutMs,
      label: "Predictions API",
      signal,
    });
    if (Array.isArray(result?.data)) {
      return { data: result.data as Prediction[], source: "api" };
    }
    throw new Error("Predictions API: unexpected payload");
  } catch (err) {
    apiErr = err;
    if (signal?.aborted) throw err;
  }

  let edgeErr: unknown;
  try {
    const { url, anonKey } = getSupabaseConfig();
    const edgeParams = new URLSearchParams({ service: "predictions" });
    if (market) edgeParams.set("market", market);
    if (isoDate) edgeParams.set("iso_date", isoDate);
    const result = await fetchJsonWithTimeout<{ data?: unknown }>(
      `${url}/functions/v1/rapidapi?${edgeParams.toString()}`,
      {
        headers: getRapidApiFunctionHeaders(anonKey),
        timeoutMs,
        label: "Supabase rapidapi",
        signal,
      },
    );
    if (Array.isArray(result?.data)) {
      return { data: result.data as Prediction[], source: "supabase-edge" };
    }
    throw new Error("Supabase rapidapi: unexpected predictions payload");
  } catch (err) {
    edgeErr = err;
    if (signal?.aborted) throw err;
  }

  let oddsErr: unknown;
  try {
    const { payload, source: oddsSource } = await fetchEspnOdds({
      sports: ["all"],
      perLeague: 4,
      days: 3,
      limit: 36,
      signal,
    });
    if (payload.matches.length > 0) {
      return {
        data: espnOddsToPredictions(payload, market),
        source: "espn-odds",
        oddsSource,
      };
    }
  } catch (err) {
    oddsErr = err;
    if (signal?.aborted) throw err;
  }

  try {
    const rows = await fetchSupabasePredictionRows(signal);
    return {
      data: rows.map((row, index) => mapSupabaseRowToPrediction(row, index)),
      source: "supabase-db",
    };
  } catch (dbErr) {
    if (signal?.aborted) throw dbErr;
    const oddsNote = oddsErr ? `; espn-odds: ${errorMessage(oddsErr)}` : "";
    throw new Error(
      `Failed to fetch predictions (${errorMessage(dbErr)}; edge: ${errorMessage(edgeErr)}; api: ${errorMessage(apiErr)}${oddsNote})`,
    );
  }
}

/**
 * Loads previous results:
 *   1. `/api/betigolo-history`
 *   2. Supabase `rapidapi` Edge Function (`service=betigoloHistory`)
 *   3. Supabase `public.predictions` table
 */
export async function fetchResultsFeed(
  signal?: AbortSignal,
): Promise<HistoryMatch[]> {
  try {
    const data = await fetchJsonWithTimeout<unknown>("/api/betigolo-history", {
      headers: { Accept: "application/json" },
      timeoutMs: DEFAULT_TIMEOUT_MS,
      label: "History API",
      signal,
    });
    if (Array.isArray(data)) return data as HistoryMatch[];
    throw new Error("History API: unexpected payload");
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  try {
    return await fetchSupabaseBetigoloHistory(signal);
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  const rows = await fetchSupabaseHistory(signal);
  return rows.filter((row) => row.pending !== true);
}

interface EspnScoreboardMatch {
  id?: string;
  homeTeam?: string;
  awayTeam?: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  homeScore?: number;
  awayScore?: number;
  minute?: number;
  status?: string;
  state?: string;
  league?: string;
  kickoff?: string;
}

function mapEspnMatch(match: EspnScoreboardMatch, index: number): LiveFeedMatch {
  const rawStatus = (match.status ?? "").toLowerCase();
  const isLive = rawStatus === "live" || rawStatus === "halftime";
  const isFinished = rawStatus === "finished";
  const description =
    rawStatus === "halftime"
      ? "Halftime"
      : rawStatus === "live" && match.minute
        ? `${match.minute}'`
        : match.state || match.status || "Scheduled";
  const kickoffMs = match.kickoff ? Date.parse(match.kickoff) : Number.NaN;
  const homeScore = Number(match.homeScore ?? 0) || 0;
  const awayScore = Number(match.awayScore ?? 0) || 0;

  return {
    id: stableNumericId(match.id?.replace(/^espn-/, ""), index + 1),
    sport: "football",
    homeTeam: {
      name: match.homeTeam || "Home",
      ...(match.homeTeamLogo ? { logo: match.homeTeamLogo } : {}),
    },
    awayTeam: {
      name: match.awayTeam || "Away",
      ...(match.awayTeamLogo ? { logo: match.awayTeamLogo } : {}),
    },
    homeScore: { current: homeScore, display: homeScore },
    awayScore: { current: awayScore, display: awayScore },
    status: {
      description,
      type: isLive ? "inprogress" : isFinished ? "finished" : rawStatus || "notstarted",
    },
    tournament: { name: match.league || "Football" },
    ...(Number.isFinite(kickoffMs)
      ? { startTimestamp: Math.floor(kickoffMs / 1000) }
      : {}),
  };
}

/**
 * Loads live scores from `/api/live-matches`, falling back to Supabase's
 * public `sports-espn-scoreboard` Edge Function (`verify_jwt: false`).
 */
export async function fetchLiveMatchesFeed(
  signal?: AbortSignal,
): Promise<LiveFeedMatch[]> {
  try {
    const data = await fetchJsonWithTimeout<unknown>("/api/live-matches", {
      headers: { Accept: "application/json" },
      timeoutMs: DEFAULT_TIMEOUT_MS,
      label: "Live matches API",
      signal,
    });
    if (Array.isArray(data)) return data as LiveFeedMatch[];
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  const { url } = getSupabaseConfig();
  const payload = await fetchJsonWithTimeout<{ matches?: unknown }>(
    `${url}/functions/v1/sports-espn-scoreboard?all=1`,
    {
      headers: { Accept: "application/json" },
      timeoutMs: 12_000,
      label: "Supabase ESPN scoreboard",
      signal,
    },
  );
  if (!Array.isArray(payload?.matches)) {
    throw new Error("Supabase ESPN scoreboard: unexpected payload");
  }
  return (payload.matches as EspnScoreboardMatch[]).map(mapEspnMatch);
}

export interface NewsFeedItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  source?: string;
  timestamp?: number;
  link?: string;
}

interface EspnNewsArticle {
  id?: string;
  headline?: string;
  description?: string;
  published?: string;
  image?: string;
  url?: string;
  feedLabel?: string;
}

/**
 * Loads sports news from `/api/news`, falling back to Supabase's public
 * `sports-news` Edge Function (`verify_jwt: false`).
 */
export async function fetchNewsFeed(
  signal?: AbortSignal,
): Promise<NewsFeedItem[]> {
  try {
    const data = await fetchJsonWithTimeout<{ news?: unknown }>(
      "/api/news?sport=1&timezone=America%2FChicago&langId=1",
      {
        headers: { Accept: "application/json" },
        timeoutMs: DEFAULT_TIMEOUT_MS,
        label: "News API",
        signal,
      },
    );
    if (Array.isArray(data?.news)) return data.news as NewsFeedItem[];
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  const { url } = getSupabaseConfig();
  const payload = await fetchJsonWithTimeout<{ articles?: unknown }>(
    `${url}/functions/v1/sports-news?feed=premier-league&limit=24`,
    {
      headers: { Accept: "application/json" },
      timeoutMs: 10_000,
      label: "Supabase sports news",
      signal,
    },
  );
  if (!Array.isArray(payload?.articles)) {
    throw new Error("Supabase sports news: unexpected payload");
  }
  return (payload.articles as EspnNewsArticle[]).map((article, index) => {
    const publishedMs = article.published ? Date.parse(article.published) : Number.NaN;
    return {
      id: article.id || `espn-news-${index}`,
      title: article.headline || "Untitled",
      description: article.description || "",
      imageUrl: article.image,
      source: article.feedLabel || "ESPN",
      timestamp: Number.isFinite(publishedMs)
        ? Math.floor(publishedMs / 1000)
        : undefined,
      link: article.url,
    };
  });
}
