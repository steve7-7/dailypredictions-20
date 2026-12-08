/**
 * ESPN crest/flag enrichment for prediction cards — the ported
 * `attachPredictionAssets` from the source `espnPredictionAssets` service.
 *
 * Enrichment is fire-and-forget: the board renders immediately with text and
 * initials, and logos land a beat later through `/api/espn-assets` (the
 * keyless ESPN proxy). Any failure leaves the rows untouched, so artwork can
 * never take the board down.
 */

export interface PredictionAssets {
  homeLogo?: string;
  awayLogo?: string;
  leagueLogo?: string;
  leagueFlag?: string;
}

export interface AssetRow {
  competition_name?: string;
  competition_cluster?: string;
  home_team?: string;
  away_team?: string;
}

interface LeagueAssets {
  teams: Record<string, string>;
  leagueLogo?: string;
  leagueFlag?: string;
}

/** league::country → resolved assets; short-lived so new fixtures pick up art. */
const cache = new Map<string, { at: number; assets: LeagueAssets }>();
const inflight = new Map<string, Promise<LeagueAssets>>();
const CACHE_TTL = 10 * 60 * 1000;

async function getLeagueAssets(
  league: string,
  country: string,
  teams: string[],
): Promise<LeagueAssets> {
  const key = `${league}::${country}::${[...teams].sort().join("|")}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL) return cached.assets;

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = (async (): Promise<LeagueAssets> => {
    try {
      const params = new URLSearchParams({ league, country, teams: teams.join(",") });
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetch(`/api/espn-assets?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return { teams: {} };
        const data = await response.json();
        const assets: LeagueAssets = {
          teams:
            data && typeof data.teams === "object" && data.teams ? data.teams : {},
          leagueLogo:
            typeof data?.leagueLogo === "string" ? data.leagueLogo : undefined,
          leagueFlag:
            typeof data?.leagueFlag === "string" ? data.leagueFlag : undefined,
        };
        cache.set(key, { at: Date.now(), assets });
        return assets;
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Offline or proxy failed — cards keep their initials.
      return { teams: {} };
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, request);
  return request;
}

/**
 * Attach ESPN crests/flags to a batch of prediction rows, grouped by
 * competition so one board costs one request per league. Returns a new array;
 * rows without a match keep their existing (absent) artwork.
 */
export async function attachPredictionAssets<T extends AssetRow>(
  rows: T[],
): Promise<(T & PredictionAssets)[]> {
  if (rows.length === 0) return rows as (T & PredictionAssets)[];

  const byLeague = new Map<
    string,
    { indexes: number[]; teams: Set<string>; country: string }
  >();
  rows.forEach((row, index) => {
    const league = (row.competition_name ?? "").trim();
    if (!league) return;
    let group = byLeague.get(league);
    if (!group) {
      group = {
        indexes: [],
        teams: new Set(),
        country: (row.competition_cluster ?? "").trim(),
      };
      byLeague.set(league, group);
    }
    group.indexes.push(index);
    if (row.home_team) group.teams.add(row.home_team);
    if (row.away_team) group.teams.add(row.away_team);
  });

  const enriched: (T & PredictionAssets)[] = rows.map((row) => ({ ...row }));
  await Promise.all(
    [...byLeague.entries()].map(async ([league, group]) => {
      const assets = await getLeagueAssets(
        league,
        group.country,
        [...group.teams],
      );
      for (const index of group.indexes) {
        const row = rows[index];
        const home = row.home_team ? assets.teams[row.home_team] : undefined;
        const away = row.away_team ? assets.teams[row.away_team] : undefined;
        if (home) enriched[index].homeLogo = home;
        if (away) enriched[index].awayLogo = away;
        if (assets.leagueLogo) enriched[index].leagueLogo = assets.leagueLogo;
        if (assets.leagueFlag) enriched[index].leagueFlag = assets.leagueFlag;
      }
    }),
  );

  return enriched;
}
