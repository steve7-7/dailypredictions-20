/**
 * Keyless ESPN sports data client — zero Supabase dependency.
 *
 * Implements the same two-tier strategy for every feed:
 *   1. Try the same-origin Express route (`/api/matches/*`) when running
 *      against a Node/Vite server (Option 3).
 *   2. Fall back directly to ESPN's public `site.api.espn.com` scoreboard API
 *      (which serves `Access-Control-Allow-Origin: *`) from the browser on
 *      static hosts such as GitHub Pages, or when the server proxy cannot reach
 *      ESPN (Option 1).
 */

import type { Prediction } from "@/lib/prediction";
import { eligibleMatchPrediction } from "@/lib/predictionEligibility";
import {
  ESPN_SCOREBOARD_BASE,
  LEAGUE_KEY_TO_ESPN_PATH,
  ODDS_LEAGUES,
  ODDS_SPORTS,
  dayStamp,
  mapOdds,
  normalizeForm,
  normalizeRecord,
  type EspnOddsPayload,
  type EspnOddsRow,
  type OddsLeague,
  type OddsSport,
} from "@shared/espnOdds";

export type EspnTransport = "api" | "espn-direct" | "cached";

export interface LiveMatchPeriod {
  label: string;
  home: number;
  away: number;
}

export interface LiveFeedMatch {
  id: number;
  sport?: "football" | "basketball";
  homeTeam: {
    id?: number;
    name: string;
    shortName?: string;
    logo?: string;
    country?: { name: string };
    teamColors?: { primary: string; secondary: string };
  };
  awayTeam: {
    id?: number;
    name: string;
    shortName?: string;
    logo?: string;
    country?: { name: string };
    teamColors?: { primary: string; secondary: string };
  };
  homeScore: {
    current: number;
    display: number;
    period1?: number;
    period2?: number;
  };
  awayScore: {
    current: number;
    display: number;
    period1?: number;
    period2?: number;
  };
  periods?: LiveMatchPeriod[];
  status: {
    description: string;
    type: string;
  };
  tournament: {
    name: string;
    logo?: string;
    category?: { country?: { name: string } };
  };
  startTimestamp?: number;
  slug?: string;
}

export interface BasketballLeaguePayload {
  slug: string;
  label: string;
  events: unknown[];
  leagueName: string;
  leagueLogo?: string;
}

export interface BasketballMatchesPayload {
  success: boolean;
  leagues: BasketballLeaguePayload[];
  source: "espn" | "cached" | "unavailable";
  fetchedAt?: string;
  error?: string;
}

export interface FetchEspnOddsOptions {
  sports?: string | string[];
  leagues?: string | string[];
  perLeague?: number;
  days?: number;
  limit?: number;
  signal?: AbortSignal;
}

export const FREE_ODDS_MATCHES = 6;
const MAX_ODDS_MATCHES = 48;
const ODDS_BATCH_SIZE = 10;
const ODDS_CACHE_TTL_MS = 60_000;
const MAX_ODDS_CACHE_ENTRIES = 24;
const BASKETBALL_TTL_MS = 60_000;
const BASKETBALL_MAX_STALE_MS = 5 * 60_000;
const API_TIMEOUT_MS = 8_000;
const DIRECT_TIMEOUT_MS = 8_000;

const LEAGUE_PATH_RE =
  /^(soccer|basketball|football|baseball|hockey|tennis|golf|mma|racing)\/[a-z0-9][a-z0-9._-]{0,79}$/;

const CORE_BASKETBALL_LEAGUES = [
  { slug: "basketball/nba", label: "NBA", region: "USA" },
  { slug: "basketball/wnba", label: "WNBA", region: "USA" },
  { slug: "basketball/nba-development", label: "NBA G League", region: "USA" },
  { slug: "basketball/mens-college-basketball", label: "NCAA Men's Basketball", region: "USA" },
  { slug: "basketball/womens-college-basketball", label: "NCAA Women's Basketball", region: "USA" },
  { slug: "basketball/nbl", label: "NBL", region: "Australia / NZ" },
  { slug: "basketball/fiba", label: "FIBA World Cup", region: "International" },
  { slug: "basketball/mens-olympics-basketball", label: "Men's Olympic Basketball", region: "International" },
  { slug: "basketball/womens-olympics-basketball", label: "Women's Olympic Basketball", region: "International" },
] as const;

const SUMMER_BASKETBALL_LEAGUES = [
  { slug: "basketball/nba-summer-las-vegas", label: "NBA Summer League (Las Vegas)", region: "USA" },
  { slug: "basketball/nba-summer-california", label: "NBA California Classic", region: "USA" },
  { slug: "basketball/nba-summer-sacramento", label: "NBA California Classic (Sacramento)", region: "USA" },
  { slug: "basketball/nba-summer-utah", label: "NBA Salt Lake City Summer League", region: "USA" },
  { slug: "basketball/nba-summer-orlando", label: "NBA Orlando Summer League", region: "USA" },
  { slug: "basketball/nba-summer-golden-state", label: "NBA California Classic (Golden State)", region: "USA" },
] as const;

const REGION_BY_SLUG = new Map<string, string>(
  [...CORE_BASKETBALL_LEAGUES, ...SUMMER_BASKETBALL_LEAGUES].map((l) => [l.slug, l.region]),
);

const KNOWN_PATHS = new Set(ODDS_LEAGUES.map((lg) => lg.path));
const KNOWN_SPORTS = new Set<string>([...ODDS_SPORTS, "all"]);

const oddsCache = new Map<string, { expiresAt: number; payload: EspnOddsPayload; source: EspnTransport }>();
const oddsPending = new Map<string, Promise<{ payload: EspnOddsPayload; source: EspnTransport }>>();
const summaryCache = new Map<string, { expiresAt: number; summary: EspnEventSummary; source: EspnTransport }>();
const SUMMARY_TTL_MS = 60_000;
const MAX_SUMMARY_CACHE_ENTRIES = 24;

let basketballCache: { leagues: BasketballLeaguePayload[]; fetchedAt: string; ts: number } | null = null;
let basketballPending: Promise<{ payload: BasketballMatchesPayload; source: EspnTransport }> | null = null;

/** Clears in-memory browser caches (useful in tests or manual hard refreshes). */
export function clearEspnDirectCaches(): void {
  oddsCache.clear();
  oddsPending.clear();
  summaryCache.clear();
  basketballCache = null;
  basketballPending = null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function stableId(seed: string, fallback: number): number {
  let hash = 5381;
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || fallback;
}

function isSummerLeagueMonth(now = new Date()): boolean {
  const month = now.getUTCMonth(); // 0-indexed: 6 = July, 7 = August
  return month === 6 || month === 7;
}

/** Fetches JSON with an abort timeout, rejecting non-OK and HTML fallback responses. */
async function fetchJson<T>(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<{ status: number; data: T }> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = res.headers?.get?.("content-type") ?? "";
    if (contentType && /text\/html/i.test(contentType)) {
      throw new Error("Received HTML instead of JSON");
    }
    return { status: res.status, data: (await res.json()) as T };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ── Single-league scoreboard ────────────────────────────────────────────────

export async function fetchEspnScoreboard(
  league: string,
  options: { dates?: string; limit?: number; signal?: AbortSignal } = {},
): Promise<Record<string, unknown>> {
  const { dates, limit, signal } = options;
  if (!LEAGUE_PATH_RE.test(league)) {
    throw new Error(`Invalid ESPN league path: ${league}`);
  }
  if (dates !== undefined && !/^\d{8}$/.test(dates)) {
    throw new Error(`Invalid date format: ${dates}`);
  }
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 999)) {
    throw new Error(`Invalid limit: ${limit}`);
  }

  const apiParams = new URLSearchParams({ league });
  if (dates) apiParams.set("dates", dates);
  if (limit !== undefined) apiParams.set("limit", String(limit));

  try {
    const { data } = await fetchJson<unknown>(
      `/api/matches/scoreboard?${apiParams.toString()}`,
      API_TIMEOUT_MS,
      signal,
    );
    if (isRecord(data)) return data;
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  const directParams = new URLSearchParams();
  if (dates) directParams.set("dates", dates);
  if (limit !== undefined) directParams.set("limit", String(limit));
  const qs = directParams.toString();
  const directUrl = `${ESPN_SCOREBOARD_BASE}/${league}/scoreboard${qs ? `?${qs}` : ""}`;

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), DIRECT_TIMEOUT_MS);
  try {
    const res = await fetch(directUrl, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (res.status === 400 || res.status === 404) {
      return { events: [] };
    }
    if (!res.ok) throw new Error(`ESPN scoreboard HTTP ${res.status}`);
    const payload: unknown = await res.json();
    if (!isRecord(payload)) throw new Error("Invalid ESPN scoreboard payload");
    return payload;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ── Pre-match odds aggregation ──────────────────────────────────────────────

function toTokens(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .flatMap((item) => item.split(","))
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

function resolveOddsLeagues(options: FetchEspnOddsOptions): OddsLeague[] {
  const leagueTokens = toTokens(options.leagues);
  if (leagueTokens.length) {
    const picked: OddsLeague[] = [];
    for (const token of leagueTokens) {
      const mapped = LEAGUE_KEY_TO_ESPN_PATH[token] ?? token;
      if (!KNOWN_PATHS.has(mapped)) continue;
      if (!picked.some((lg) => lg.path === mapped)) {
        const found = ODDS_LEAGUES.find((lg) => lg.path === mapped);
        if (found) picked.push(found);
      }
    }
    if (picked.length) return picked;
  }

  const sportTokens = toTokens(options.sports).filter((s) => KNOWN_SPORTS.has(s) && s !== "all");
  if (sportTokens.length) {
    return ODDS_LEAGUES.filter((lg) => sportTokens.includes(lg.sport));
  }

  return ODDS_LEAGUES.filter((lg) => !lg.secondary);
}

function sideName(side: unknown): string {
  const team = isRecord(side) && isRecord(side.team) ? side.team : {};
  return asText(team.displayName ?? team.shortDisplayName ?? team.name);
}

function sideLogo(side: unknown): string | null {
  const team = isRecord(side) && isRecord(side.team) ? side.team : {};
  const direct = asText(team.logo);
  if (direct) return direct;
  const first = asArray(team.logos)[0];
  const href = isRecord(first) ? asText(first.href) : "";
  return href || null;
}

function sideForm(side: unknown): string | null {
  const tokens = isRecord(side) ? normalizeForm(side.form) : null;
  return tokens ? tokens.join("") : null;
}

function sideRecord(side: unknown): string | null {
  if (!isRecord(side)) return null;
  const records = asArray(side.records).filter(isRecord);
  const total = records.find((r) => r.type === "total") ?? records[0];
  return total ? normalizeRecord(total.summary) : null;
}

function findCompetitor(competitors: unknown, homeAway: "home" | "away"): unknown {
  return asArray(competitors).find((c) => isRecord(c) && c.homeAway === homeAway) ?? null;
}

function isValidOddsPayload(value: unknown): value is EspnOddsPayload {
  return isRecord(value) && Array.isArray(value.matches) && typeof value.success === "boolean";
}

function hasUpstreamFailure(payload: EspnOddsPayload): boolean {
  return (
    Array.isArray(payload.warnings) &&
    payload.warnings.some((w) => typeof w === "string" && w.includes("ESPN scoreboard"))
  );
}

async function aggregateOddsDirectly(
  leagues: OddsLeague[],
  perLeague: number,
  days: number,
  limit: number,
  signal?: AbortSignal,
): Promise<EspnOddsPayload> {
  const matches: Array<Omit<EspnOddsRow, "is_premium">> = [];
  const seen = new Set<string>();
  const counts: Record<string, number> = {};
  const served = new Set<string>();
  const warnings: string[] = [];
  const warnedPaths = new Set<string>();

  for (let offset = 0; offset < days; offset += 1) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const pendingBoards = leagues.filter(
      (lg) => !perLeague || (counts[lg.path] || 0) < perLeague,
    );
    if (!pendingBoards.length) break;

    for (let i = 0; i < pendingBoards.length; i += ODDS_BATCH_SIZE) {
      const batch = pendingBoards.slice(i, i + ODDS_BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map(async (league) => {
          const query = offset === 0 ? "" : `?dates=${dayStamp(offset)}&limit=100`;
          const url = `${ESPN_SCOREBOARD_BASE}/${league.path}/scoreboard${query}`;
          const { data } = await fetchJson<{ events?: unknown; leagues?: Array<{ name?: unknown }> }>(
            url,
            DIRECT_TIMEOUT_MS,
            signal,
          );
          return {
            league,
            events: asArray(data?.events),
            leagueName: asText(data?.leagues?.[0]?.name) || league.path,
          };
        }),
      );

      for (let idx = 0; idx < results.length; idx += 1) {
        const result = results[idx];
        const league = batch[idx];
        if (result.status !== "fulfilled") {
          if (signal?.aborted) throw result.reason;
          if (!warnedPaths.has(league.path) && warnings.length < 10) {
            warnedPaths.add(league.path);
            const detail =
              result.reason instanceof Error ? result.reason.message : "request failed";
            warnings.push(`${league.path}: ESPN scoreboard ${detail}`);
          }
          continue;
        }

        const { events, leagueName } = result.value;
        for (const ev of events) {
          if (perLeague && (counts[league.path] || 0) >= perLeague) break;
          if (!isRecord(ev)) continue;
          const comp = asArray(ev.competitions).find(isRecord);
          if (!comp) continue;
          const state =
            isRecord(comp.status) && isRecord(comp.status.type)
              ? comp.status.type.state
              : null;
          if (typeof state === "string" && state !== "pre") continue;

          const id = ev.id != null ? String(ev.id) : "";
          if (!id || seen.has(id)) continue;

          const home = findCompetitor(comp.competitors, "home");
          const away = findCompetitor(comp.competitors, "away");
          if (!home || !away) continue;

          const odds = mapOdds(comp);
          if (!odds.home && !odds.away && !odds.over_under) continue;

          const venue = isRecord(comp.venue) ? comp.venue : {};
          counts[league.path] = (counts[league.path] || 0) + 1;
          seen.add(id);
          served.add(league.path);
          matches.push({
            event_id: id,
            competition_id: comp.id != null ? String(comp.id) : null,
            sport: league.sport,
            league: leagueName,
            league_path: league.path,
            home_team: sideName(home),
            away_team: sideName(away),
            home_logo: sideLogo(home),
            away_logo: sideLogo(away),
            kickoff: typeof ev.date === "string" ? ev.date : null,
            venue: asText(venue.fullName) || null,
            home_form: sideForm(home),
            away_form: sideForm(away),
            home_record: sideRecord(home),
            away_record: sideRecord(away),
            odds,
          });
        }
      }
    }
  }

  matches.sort(
    (a, b) => new Date(a.kickoff || 0).getTime() - new Date(b.kickoff || 0).getTime(),
  );

  const list: EspnOddsRow[] = matches
    .slice(0, limit)
    .map((m, index) => ({ ...m, is_premium: index >= FREE_ODDS_MATCHES }));

  return {
    success: list.length > 0,
    bookmaker: "ESPN",
    provider: "espn",
    oddsType: "prematch",
    leagues: [...served].sort(),
    requestedLeagues: leagues.map((lg) => lg.path),
    matches: list,
    warnings,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Loads pre-match ESPN odds:
 *   1. `GET /api/matches/odds` (Express server / local dev)
 *   2. Direct browser aggregation against `site.api.espn.com`
 */
export async function fetchEspnOdds(
  options: FetchEspnOddsOptions = {},
): Promise<{ payload: EspnOddsPayload; source: EspnTransport }> {
  const { signal } = options;
  const leagues = resolveOddsLeagues(options);
  const perLeague =
    options.perLeague && options.perLeague > 0
      ? Math.min(Math.floor(options.perLeague), 12)
      : 0;
  const days = perLeague
    ? Math.min(Math.max(Math.floor(options.days ?? 1), 1), 10)
    : 1;
  const limit = Math.min(
    Math.max(Math.floor(options.limit ?? MAX_ODDS_MATCHES), 1),
    MAX_ODDS_MATCHES,
  );

  const cacheKey = JSON.stringify({
    leagues: leagues.map((lg) => lg.path).sort(),
    perLeague,
    days,
    limit,
  });

  const cached = oddsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return { payload: cached.payload, source: cached.source };
  }
  if (cached) oddsCache.delete(cacheKey);

  const inFlight = oddsPending.get(cacheKey);
  if (inFlight && !signal) return inFlight;

  const task = (async (): Promise<{ payload: EspnOddsPayload; source: EspnTransport }> => {
    const params = new URLSearchParams();
    const sportTokens = toTokens(options.sports);
    const leagueTokens = toTokens(options.leagues);
    if (leagueTokens.length) params.set("leagues", leagueTokens.join(","));
    else if (sportTokens.length) params.set("sports", sportTokens.join(","));
    if (perLeague) params.set("perLeague", String(perLeague));
    if (perLeague && days > 1) params.set("days", String(days));
    if (limit !== MAX_ODDS_MATCHES) params.set("limit", String(limit));
    const qs = params.toString();

    try {
      const { data } = await fetchJson<unknown>(
        `/api/matches/odds${qs ? `?${qs}` : ""}`,
        API_TIMEOUT_MS,
        signal,
      );
      if (isValidOddsPayload(data) && (data.matches.length > 0 || !hasUpstreamFailure(data))) {
        return { payload: data, source: "api" };
      }
    } catch (err) {
      if (signal?.aborted) throw err;
    }

    const directPayload = await aggregateOddsDirectly(
      leagues,
      perLeague,
      days,
      limit,
      signal,
    );
    return { payload: directPayload, source: "espn-direct" };
  })();

  if (!signal) {
    oddsPending.set(cacheKey, task);
  }
  try {
    const result = await task;
    // Do not cache an empty result where every requested board errored out,
    // so an immediate retry can recover.
    const allFailed =
      result.payload.matches.length === 0 && hasUpstreamFailure(result.payload);
    if (!allFailed) {
      if (oddsCache.size >= MAX_ODDS_CACHE_ENTRIES) {
        const oldest = oddsCache.keys().next();
        if (!oldest.done) oddsCache.delete(oldest.value);
      }
      oddsCache.set(cacheKey, {
        expiresAt: Date.now() + ODDS_CACHE_TTL_MS,
        payload: result.payload,
        source: result.source,
      });
    }
    return result;
  } finally {
    if (!signal) oddsPending.delete(cacheKey);
  }
}

const SPORT_LABELS: Record<OddsSport, string> = {
  soccer: "Soccer",
  basketball: "Basketball",
  football: "American Football",
  baseball: "Baseball",
  hockey: "Hockey",
  tennis: "Tennis",
  mma: "MMA",
};

function leagueFederation(row: EspnOddsRow): string {
  if (row.sport !== "soccer") return SPORT_LABELS[row.sport] || row.sport;
  if (row.league_path.startsWith("soccer/uefa.")) return "UEFA";
  if (row.league_path === "soccer/usa.1" || row.league_path === "soccer/mex.1") {
    return "CONCACAF";
  }
  return "UEFA";
}

function isValidDecimalOdd(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 1;
}

/**
 * Maps one `EspnOddsRow` onto the existing `Prediction` card shape.
 *
 * Intentionally leaves `confidence` undefined so cards report only the honest
 * implied probability of the lowest-priced market outcome rather than
 * inventing a model edge.
 */
export function espnOddsRowToPrediction(
  row: EspnOddsRow,
  fetchedAt: string,
  market?: string,
): Prediction {
  const odds: Record<string, number> = {};
  if (isValidDecimalOdd(row.odds.home)) odds["1"] = row.odds.home;
  if (isValidDecimalOdd(row.odds.draw)) odds.X = row.odds.draw;
  if (isValidDecimalOdd(row.odds.away)) odds["2"] = row.odds.away;

  const overKey = row.odds.over_under != null ? `O ${row.odds.over_under}` : null;
  const underKey = row.odds.over_under != null ? `U ${row.odds.over_under}` : null;
  if (overKey && isValidDecimalOdd(row.odds.over)) odds[overKey] = row.odds.over;
  if (underKey && isValidDecimalOdd(row.odds.under)) odds[underKey] = row.odds.under;

  const normalizedMarket = (market ?? "").trim().toLowerCase();
  let pick = "";
  if (normalizedMarket === "home_win" && isValidDecimalOdd(row.odds.home)) {
    pick = "1";
  } else if (normalizedMarket === "away_win" && isValidDecimalOdd(row.odds.away)) {
    pick = "2";
  } else if (
    (normalizedMarket === "over_25" || normalizedMarket === "over_35") &&
    overKey &&
    isValidDecimalOdd(row.odds.over)
  ) {
    pick = overKey;
  } else {
    const moneylineCandidates: Array<[string, number]> = [];
    if (isValidDecimalOdd(row.odds.home)) moneylineCandidates.push(["1", row.odds.home]);
    if (isValidDecimalOdd(row.odds.draw)) moneylineCandidates.push(["X", row.odds.draw]);
    if (isValidDecimalOdd(row.odds.away)) moneylineCandidates.push(["2", row.odds.away]);

    if (moneylineCandidates.length) {
      moneylineCandidates.sort((a, b) => a[1] - b[1]);
      pick = moneylineCandidates[0][0];
    } else if (overKey && underKey && isValidDecimalOdd(row.odds.over) && isValidDecimalOdd(row.odds.under)) {
      pick = row.odds.over <= row.odds.under ? overKey : underKey;
    } else if (row.odds.over_under != null) {
      pick = `O/U ${row.odds.over_under}`;
    }
  }

  const parsedId = Number(row.event_id);
  if (
    !Number.isSafeInteger(parsedId) ||
    parsedId <= 0 ||
    String(parsedId) !== row.event_id
  ) {
    throw new Error("A canonical numeric ESPN event ID is required");
  }
  const id = parsedId;

  return {
    id,
    start_date: row.kickoff || fetchedAt,
    home_team: row.home_team || "Home",
    away_team: row.away_team || "Away",
    prediction: pick,
    status: "upcoming",
    odds,
    competition_name: row.league,
    competition_cluster: SPORT_LABELS[row.sport] || row.sport,
    federation: leagueFederation(row),
    season: row.venue || "",
    is_expired: false,
    market: "espn_odds",
    result: "",
    // ESPN's odds row has no source update timestamp. Keep retrieval time in
    // payload.fetchedAt/manifest.generatedAt instead of mislabelling it here.
    last_update_at: "",
    homeLogo: row.home_logo ?? undefined,
    awayLogo: row.away_logo ?? undefined,
    homeForm: row.home_form ?? undefined,
    awayForm: row.away_form ?? undefined,
    homeRecord: row.home_record ?? undefined,
    awayRecord: row.away_record ?? undefined,
    spread: row.odds.spread,
    overUnder: row.odds.over_under,
    sport: row.sport,
    leaguePath: row.league_path,
  };
}

export function espnOddsToPredictions(
  payload: EspnOddsPayload,
  market?: string,
): Prediction[] {
  return payload.matches.flatMap((row) => {
    const prediction = eligibleMatchPrediction(
      row,
      payload.fetchedAt,
      (candidate, fetchedAt) =>
        espnOddsRowToPrediction(candidate, fetchedAt, market),
    );
    return prediction ? [prediction] : [];
  });
}

// ── Basketball scoreboards ──────────────────────────────────────────────────

async function fetchBasketballLeagueDirect(
  league: { slug: string; label: string },
  signal?: AbortSignal,
): Promise<BasketballLeaguePayload | null> {
  try {
    const { data } = await fetchJson<unknown>(
      `${ESPN_SCOREBOARD_BASE}/${league.slug}/scoreboard`,
      DIRECT_TIMEOUT_MS,
      signal,
    );
    if (!isRecord(data)) return null;
    const meta = asArray(data.leagues).find(isRecord);
    const leagueName = asText(meta?.name) || league.label;
    const firstLogo = asArray(meta?.logos).find(isRecord);
    const leagueLogo = asText(firstLogo?.href) || undefined;
    return {
      slug: league.slug,
      label: league.label,
      events: asArray(data.events),
      leagueName,
      leagueLogo,
    };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}

/**
 * Loads raw ESPN basketball scoreboards:
 *   1. `GET /api/matches/basketball` (Express server / local dev)
 *   2. Direct browser requests to `site.api.espn.com` (60s TTL, 5-min stale fallback)
 */
export async function fetchEspnBasketball(
  options: { includeSummerLeagues?: boolean; signal?: AbortSignal } = {},
): Promise<{ payload: BasketballMatchesPayload; source: EspnTransport }> {
  const { includeSummerLeagues = isSummerLeagueMonth(), signal } = options;

  if (basketballCache && Date.now() - basketballCache.ts < BASKETBALL_TTL_MS) {
    return {
      payload: {
        success: true,
        leagues: basketballCache.leagues,
        source: "espn",
        fetchedAt: basketballCache.fetchedAt,
      },
      source: "cached",
    };
  }

  if (basketballPending && !signal) return basketballPending;

  const task = (async (): Promise<{ payload: BasketballMatchesPayload; source: EspnTransport }> => {
    try {
      const { data } = await fetchJson<unknown>(
        "/api/matches/basketball",
        API_TIMEOUT_MS,
        signal,
      );
      if (isRecord(data) && data.success === true && Array.isArray(data.leagues)) {
        const payload = data as unknown as BasketballMatchesPayload;
        basketballCache = {
          leagues: payload.leagues,
          fetchedAt: payload.fetchedAt || new Date().toISOString(),
          ts: Date.now(),
        };
        return { payload, source: "api" };
      }
    } catch (err) {
      if (signal?.aborted) throw err;
    }

    const targets = includeSummerLeagues
      ? [...CORE_BASKETBALL_LEAGUES, ...SUMMER_BASKETBALL_LEAGUES]
      : [...CORE_BASKETBALL_LEAGUES];

    const results = await Promise.allSettled(
      targets.map((league) => fetchBasketballLeagueDirect(league, signal)),
    );
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

    const leagues = results.flatMap((r) =>
      r.status === "fulfilled" && r.value ? [r.value] : [],
    );

    if (!leagues.length) {
      if (basketballCache && Date.now() - basketballCache.ts < BASKETBALL_MAX_STALE_MS) {
        return {
          payload: {
            success: true,
            leagues: basketballCache.leagues,
            source: "cached",
            fetchedAt: basketballCache.fetchedAt,
          },
          source: "cached",
        };
      }
      throw new Error("Basketball scores are temporarily unavailable");
    }

    const fetchedAt = new Date().toISOString();
    basketballCache = { leagues, fetchedAt, ts: Date.now() };
    return {
      payload: { success: true, leagues, source: "espn", fetchedAt },
      source: "espn-direct",
    };
  })();

  if (!signal) basketballPending = task;
  try {
    return await task;
  } finally {
    if (!signal) basketballPending = null;
  }
}

function periodLabel(slug: string, periodNumber: number): string {
  const usesHalves =
    slug.includes("mens-college-basketball") && !slug.includes("womens-");
  const regulation = usesHalves ? 2 : 4;
  if (periodNumber <= regulation) {
    return usesHalves ? `${periodNumber}H` : `Q${periodNumber}`;
  }
  const ot = periodNumber - regulation;
  return ot === 1 ? "OT" : `${ot}OT`;
}

function parseLinescoreValue(entry: unknown): number | null {
  if (!isRecord(entry)) return null;
  const raw = entry.value ?? entry.displayValue;
  const num = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(num) ? num : null;
}

function buildPeriods(
  slug: string,
  home: unknown,
  away: unknown,
): LiveMatchPeriod[] | undefined {
  const homeLines = isRecord(home) ? asArray(home.linescores) : [];
  const awayLines = isRecord(away) ? asArray(away.linescores) : [];
  const count = Math.max(homeLines.length, awayLines.length);
  if (!count) return undefined;

  const periods: LiveMatchPeriod[] = [];
  for (let i = 0; i < count; i += 1) {
    const h = parseLinescoreValue(homeLines[i]);
    const a = parseLinescoreValue(awayLines[i]);
    if (h == null && a == null) continue;
    periods.push({
      label: periodLabel(slug, i + 1),
      home: h ?? 0,
      away: a ?? 0,
    });
  }
  return periods.length ? periods : undefined;
}

function mapBasketballStatus(status: unknown): { description: string; type: string } {
  const s = isRecord(status) ? status : {};
  const t = isRecord(s.type) ? s.type : {};
  const state = asText(t.state).toLowerCase();
  const shortDetail = asText(t.shortDetail);
  const description = asText(t.description);
  const displayClock = asText(s.displayClock);

  if (state === "in") {
    if (/halftime|^ht$/i.test(shortDetail) || /halftime/i.test(description)) {
      return { description: "Halftime", type: "inprogress" };
    }
    return {
      description: shortDetail || displayClock || description || "Live",
      type: "inprogress",
    };
  }
  if (state === "post") {
    if (/postponed/i.test(description)) return { description: "Postponed", type: "postponed" };
    if (/cancel(l)?ed/i.test(description)) return { description: "Cancelled", type: "cancelled" };
    return { description: shortDetail || description || "Final", type: "finished" };
  }
  return { description: shortDetail || description || "Scheduled", type: "notstarted" };
}

/** Normalizes raw `BasketballMatchesPayload` events into `LiveFeedMatch` rows. */
export function espnBasketballToLiveMatches(
  payload: BasketballMatchesPayload,
): LiveFeedMatch[] {
  const matches: LiveFeedMatch[] = [];
  const seen = new Set<number>();

  for (const league of payload.leagues) {
    const region = REGION_BY_SLUG.get(league.slug) || "Basketball";
    for (let i = 0; i < league.events.length; i += 1) {
      const ev = league.events[i];
      if (!isRecord(ev)) continue;
      const comp = asArray(ev.competitions).find(isRecord);
      if (!comp) continue;

      const competitors = asArray(comp.competitors).filter(isRecord);
      if (competitors.length < 2) continue;
      const home = competitors.find((c) => c.homeAway === "home") ?? competitors[0];
      const away = competitors.find((c) => c.homeAway === "away") ?? competitors[1];

      const homeName = sideName(home) || "Home";
      const awayName = sideName(away) || "Away";
      const rawId = ev.id != null ? String(ev.id) : `${homeName}-${awayName}-${i}`;
      const id = stableId(`bball:${league.slug}:${rawId}`, 500_000_000 + matches.length + 1);
      if (seen.has(id)) continue;
      seen.add(id);

      const homeScore = Number(home.score ?? 0) || 0;
      const awayScore = Number(away.score ?? 0) || 0;
      const kickoff = asText(comp.date) || asText(ev.date);
      const kickoffMs = kickoff ? Date.parse(kickoff) : Number.NaN;
      const homeTeamObj = isRecord(home.team) ? home.team : {};
      const awayTeamObj = isRecord(away.team) ? away.team : {};

      matches.push({
        id,
        sport: "basketball",
        homeTeam: {
          name: homeName,
          shortName: asText(homeTeamObj.shortDisplayName || homeTeamObj.abbreviation) || undefined,
          logo: sideLogo(home) ?? undefined,
          ...(asText(homeTeamObj.color)
            ? {
                teamColors: {
                  primary: `#${asText(homeTeamObj.color).replace(/^#/, "")}`,
                  secondary: `#${asText(homeTeamObj.alternateColor || "334155").replace(/^#/, "")}`,
                },
              }
            : {}),
        },
        awayTeam: {
          name: awayName,
          shortName: asText(awayTeamObj.shortDisplayName || awayTeamObj.abbreviation) || undefined,
          logo: sideLogo(away) ?? undefined,
          ...(asText(awayTeamObj.color)
            ? {
                teamColors: {
                  primary: `#${asText(awayTeamObj.color).replace(/^#/, "")}`,
                  secondary: `#${asText(awayTeamObj.alternateColor || "334155").replace(/^#/, "")}`,
                },
              }
            : {}),
        },
        homeScore: { current: homeScore, display: homeScore },
        awayScore: { current: awayScore, display: awayScore },
        periods: buildPeriods(league.slug, home, away),
        status: mapBasketballStatus(comp.status ?? ev.status),
        tournament: {
          name: league.label || league.leagueName,
          logo: league.leagueLogo,
          category: { country: { name: region } },
        },
        ...(Number.isFinite(kickoffMs)
          ? { startTimestamp: Math.floor(kickoffMs / 1000) }
          : {}),
      });
    }
  }

  const order: Record<string, number> = {
    inprogress: 0,
    notstarted: 1,
    postponed: 2,
    cancelled: 3,
    finished: 4,
  };
  matches.sort((a, b) => {
    const rankDiff = (order[a.status.type] ?? 5) - (order[b.status.type] ?? 5);
    if (rankDiff !== 0) return rankDiff;
    return (a.startTimestamp ?? 0) - (b.startTimestamp ?? 0);
  });

  return matches;
}

/** Convenience loader returning normalized basketball `LiveFeedMatch` rows. */
export async function fetchEspnBasketballMatches(
  signal?: AbortSignal,
): Promise<{ matches: LiveFeedMatch[]; source: EspnTransport }> {
  const { payload, source } = await fetchEspnBasketball({ signal });
  return { matches: espnBasketballToLiveMatches(payload), source };
}

// ── Single-event summary (detail page) ──────────────────────────────────────

export interface EspnRecentGame {
  id: string;
  date: string | null;
  atVs: string;
  opponent: string;
  opponentLogo?: string;
  score: string;
  result: string;
}

export interface EspnTeamRecentGames {
  team: string;
  teamLogo?: string;
  games: EspnRecentGame[];
}

export interface EspnInjuryItem {
  player: string;
  status: string;
  detail?: string;
}

export interface EspnTeamInjuries {
  team: string;
  injuries: EspnInjuryItem[];
}

export interface EspnEventSummary {
  eventId: string;
  leaguePath: string;
  sport: string;
  leagueName: string;
  leagueLogo?: string;
  kickoff: string | null;
  statusState: "pre" | "in" | "post" | "unknown";
  statusDetail: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  homeRecord?: string;
  awayRecord?: string;
  homeScore?: string;
  awayScore?: string;
  venue?: string;
  venueLocation?: string;
  attendance?: number;
  predictor?: {
    homePct: number;
    awayPct: number;
    drawPct?: number;
  };
  odds: ReturnType<typeof mapOdds>;
  lastFive: EspnTeamRecentGames[];
  injuries: EspnTeamInjuries[];
  fetchedAt: string;
}

function summaryTeamRecord(side: unknown): string | undefined {
  if (!isRecord(side)) return undefined;
  const list = asArray(side.record ?? side.records).filter(isRecord);
  const total = list.find((r) => r.type === "total") ?? list[0];
  const val = total ? asText(total.summary ?? total.displayValue) : "";
  return val || undefined;
}

function parsePct(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeEventSummary(
  raw: Record<string, unknown>,
  leaguePath: string,
  eventId: string,
): EspnEventSummary | null {
  const header = isRecord(raw.header) ? raw.header : {};
  const league = isRecord(header.league) ? header.league : {};
  const comp = asArray(header.competitions).find(isRecord);
  const responseEventId =
    asText(raw.id) || asText(comp?.id) || asText(header.id);
  if (responseEventId !== eventId) return null;
  const competitors = comp ? asArray(comp.competitors).filter(isRecord) : [];
  if (competitors.length < 2) return null;

  const home = competitors.find((c) => c.homeAway === "home") ?? competitors[0];
  const away = competitors.find((c) => c.homeAway === "away") ?? competitors[1];

  const statusType =
    comp && isRecord(comp.status) && isRecord(comp.status.type)
      ? comp.status.type
      : {};
  const rawState = asText(statusType.state).toLowerCase();
  const statusState: EspnEventSummary["statusState"] =
    rawState === "pre" || rawState === "in" || rawState === "post"
      ? rawState
      : "unknown";
  const statusDetail =
    asText(statusType.shortDetail) ||
    asText(statusType.description) ||
    (statusState === "post" ? "Final" : statusState === "in" ? "Live" : "Scheduled");

  const leagueLogoNode = asArray(league.logos).find(isRecord);
  const gameInfo = isRecord(raw.gameInfo) ? raw.gameInfo : {};
  const venueObj = isRecord(gameInfo.venue) ? gameInfo.venue : {};
  const address = isRecord(venueObj.address) ? venueObj.address : {};
  const venueLocation = [
    asText(address.city),
    asText(address.state),
    asText(address.country),
  ]
    .filter(Boolean)
    .join(", ");

  const rawOdds =
    Array.isArray(raw.pickcenter) && raw.pickcenter.length
      ? raw.pickcenter
      : Array.isArray(raw.odds)
        ? raw.odds
        : [];
  const odds = mapOdds({ odds: rawOdds });

  let predictor: EspnEventSummary["predictor"];
  if (isRecord(raw.predictor)) {
    const homeNode = isRecord(raw.predictor.homeTeam) ? raw.predictor.homeTeam : null;
    const awayNode = isRecord(raw.predictor.awayTeam) ? raw.predictor.awayTeam : null;
    const homePct = parsePct(homeNode?.gameProjection);
    const awayPct = parsePct(awayNode?.gameProjection);
    if (homePct != null && awayPct != null && homePct + awayPct > 0) {
      const drawPct = Math.max(0, Math.round((100 - homePct - awayPct) * 10) / 10);
      predictor = {
        homePct: Math.round(homePct * 10) / 10,
        awayPct: Math.round(awayPct * 10) / 10,
        ...(drawPct >= 1 ? { drawPct } : {}),
      };
    }
  }

  const lastFive: EspnTeamRecentGames[] = [];
  for (const entry of asArray(raw.lastFiveGames)) {
    if (!isRecord(entry)) continue;
    const team = isRecord(entry.team) ? entry.team : {};
    const teamName = asText(team.displayName ?? team.shortDisplayName ?? team.name);
    if (!teamName) continue;
    const teamLogo =
      asText(team.logo) ||
      (isRecord(asArray(team.logos)[0]) ? asText((asArray(team.logos)[0] as Record<string, unknown>).href) : "") ||
      undefined;
    const games: EspnRecentGame[] = [];
    for (const ev of asArray(entry.events).slice(0, 5)) {
      if (!isRecord(ev)) continue;
      const opp = isRecord(ev.opponent) ? ev.opponent : {};
      const oppName = asText(opp.shortDisplayName ?? opp.displayName ?? opp.abbreviation);
      const score = asText(ev.score);
      if (!oppName && !score) continue;
      games.push({
        id: asText(ev.id) || `${teamName}-${games.length}`,
        date: asText(ev.gameDate) || null,
        atVs: asText(ev.atVs) || "vs",
        opponent: oppName || "Opponent",
        opponentLogo: asText(ev.opponentLogo) || asText(opp.logo) || undefined,
        score: score || "—",
        result: asText(ev.gameResult).toUpperCase(),
      });
    }
    if (games.length) {
      lastFive.push({ team: teamName, teamLogo, games });
    }
  }

  const injuries: EspnTeamInjuries[] = [];
  for (const entry of asArray(raw.injuries)) {
    if (!isRecord(entry)) continue;
    const team = isRecord(entry.team) ? entry.team : {};
    const teamName = asText(team.displayName ?? team.name);
    if (!teamName) continue;
    const items: EspnInjuryItem[] = [];
    for (const item of asArray(entry.injuries)) {
      if (!isRecord(item)) continue;
      const athlete = isRecord(item.athlete) ? item.athlete : {};
      const details = isRecord(item.details) ? item.details : {};
      const player = asText(athlete.displayName ?? athlete.shortName);
      const status = asText(item.status);
      if (!player) continue;
      const detail = [asText(details.type), asText(details.location), asText(details.detail)]
        .filter(Boolean)
        .join(" — ") || asText(item.shortComment) || undefined;
      items.push({ player, status: status || "Listed", detail });
    }
    if (items.length) {
      injuries.push({ team: teamName, injuries: items });
    }
  }

  const attendance =
    typeof gameInfo.attendance === "number" && Number.isFinite(gameInfo.attendance) && gameInfo.attendance > 0
      ? gameInfo.attendance
      : undefined;
  const homeTeam = sideName(home);
  const awayTeam = sideName(away);
  if (
    !homeTeam ||
    !awayTeam ||
    homeTeam.toLocaleLowerCase() === awayTeam.toLocaleLowerCase()
  ) {
    return null;
  }

  return {
    eventId,
    leaguePath,
    sport: leaguePath.split("/")[0] || "sports",
    leagueName: asText(league.name ?? league.shortName) || leaguePath,
    leagueLogo: leagueLogoNode ? asText(leagueLogoNode.href) || undefined : undefined,
    kickoff: comp ? asText(comp.date) || null : null,
    statusState,
    statusDetail,
    homeTeam,
    awayTeam,
    homeLogo: sideLogo(home) ?? undefined,
    awayLogo: sideLogo(away) ?? undefined,
    homeRecord: summaryTeamRecord(home),
    awayRecord: summaryTeamRecord(away),
    homeScore: asText(home.score) || undefined,
    awayScore: asText(away.score) || undefined,
    venue: asText(venueObj.fullName) || undefined,
    venueLocation: venueLocation || undefined,
    attendance,
    predictor,
    odds,
    lastFive,
    injuries,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Fetches an ESPN match summary without Supabase:
 *   1. `GET /api/matches/summary?league=...&event=...` (Express server)
 *   2. Direct `site.api.espn.com/apis/site/v2/sports/{league}/summary?event={id}`
 */
export async function fetchEspnEventSummary(
  leaguePath: string,
  eventId: string,
  signal?: AbortSignal,
): Promise<{ summary: EspnEventSummary; source: EspnTransport } | null> {
  if (!LEAGUE_PATH_RE.test(leaguePath) || !/^\d{1,12}$/.test(eventId)) {
    return null;
  }
  const cacheKey = `${leaguePath}:${eventId}`;
  const cached = summaryCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return { summary: cached.summary, source: cached.source };
  }
  if (cached) summaryCache.delete(cacheKey);

  const params = new URLSearchParams({ league: leaguePath, event: eventId });
  try {
    const { data } = await fetchJson<unknown>(
      `/api/matches/summary?${params.toString()}`,
      API_TIMEOUT_MS,
      signal,
    );
    if (isRecord(data)) {
      const normalized = normalizeEventSummary(data, leaguePath, eventId);
      if (normalized) {
        if (summaryCache.size >= MAX_SUMMARY_CACHE_ENTRIES) {
          const oldest = summaryCache.keys().next();
          if (!oldest.done) summaryCache.delete(oldest.value);
        }
        summaryCache.set(cacheKey, {
          expiresAt: Date.now() + SUMMARY_TTL_MS,
          summary: normalized,
          source: "api",
        });
        return { summary: normalized, source: "api" };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  try {
    const { data } = await fetchJson<unknown>(
      `${ESPN_SCOREBOARD_BASE}/${leaguePath}/summary?event=${encodeURIComponent(eventId)}`,
      DIRECT_TIMEOUT_MS,
      signal,
    );
    if (!isRecord(data)) return null;
    const normalized = normalizeEventSummary(data, leaguePath, eventId);
    if (!normalized) return null;
    if (summaryCache.size >= MAX_SUMMARY_CACHE_ENTRIES) {
      const oldest = summaryCache.keys().next();
      if (!oldest.done) summaryCache.delete(oldest.value);
    }
    summaryCache.set(cacheKey, {
      expiresAt: Date.now() + SUMMARY_TTL_MS,
      summary: normalized,
      source: "espn-direct",
    });
    return { summary: normalized, source: "espn-direct" };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}

/** Builds a `Prediction` from an `EspnEventSummary` (for cold-loaded detail URLs). */
export function espnSummaryToPrediction(summary: EspnEventSummary): Prediction {
  const sport = (
    KNOWN_SPORTS.has(summary.sport) && summary.sport !== "all"
      ? summary.sport
      : "soccer"
  ) as OddsSport;
  const homeRecent = summary.lastFive.find((g) => g.team === summary.homeTeam);
  const awayRecent = summary.lastFive.find((g) => g.team === summary.awayTeam);
  const row: EspnOddsRow = {
    event_id: summary.eventId,
    competition_id: summary.eventId,
    sport,
    league: summary.leagueName,
    league_path: summary.leaguePath,
    home_team: summary.homeTeam,
    away_team: summary.awayTeam,
    home_logo: summary.homeLogo ?? null,
    away_logo: summary.awayLogo ?? null,
    kickoff: summary.kickoff,
    venue: summary.venue ?? null,
    home_form: homeRecent
      ? homeRecent.games.map((g) => g.result).filter(Boolean).join("") || null
      : null,
    away_form: awayRecent
      ? awayRecent.games.map((g) => g.result).filter(Boolean).join("") || null
      : null,
    home_record: summary.homeRecord ?? null,
    away_record: summary.awayRecord ?? null,
    odds: summary.odds,
    is_premium: false,
  };
  const pred = eligibleMatchPrediction(
    row,
    summary.fetchedAt,
    espnOddsRowToPrediction,
  );
  if (!pred) {
    throw new Error("ESPN summary has incomplete match or market data");
  }
  const isFinished = summary.statusState === "post";
  const result =
    isFinished && summary.homeScore != null && summary.awayScore != null
      ? `${summary.homeScore}-${summary.awayScore}`
      : "";
  return {
    ...pred,
    leagueLogo: summary.leagueLogo,
    status:
      summary.statusState === "post"
        ? "finished"
        : summary.statusState === "in"
          ? summary.statusDetail
          : "upcoming",
    is_expired: isFinished,
    result,
  };
}
