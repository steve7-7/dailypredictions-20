/**
 * Shared ESPN pre-match odds registry and pure normalization helpers.
 *
 * Used by both the Express `/api/matches/odds` route (`server/routes/odds.ts`)
 * and the direct browser fallback (`client/services/espnDirect.ts`) so both
 * modes emit the exact same payload shape with zero backend/Supabase coupling.
 */

export const ESPN_SCOREBOARD_BASE =
  'https://site.api.espn.com/apis/site/v2/sports';

export const ODDS_SPORTS = [
  'football',
  'basketball',
  'baseball',
  'hockey',
  'soccer',
  'tennis',
  'mma',
] as const;

export type OddsSport = (typeof ODDS_SPORTS)[number];

export interface OddsLeague {
  path: string;
  sport: OddsSport;
  /** Secondary boards are only fetched when their sport or league is requested explicitly. */
  secondary?: boolean;
}

/**
 * 10 primary boards (`football/nfl` first) form the default slate.
 * Secondary boards ride along when their sport is named explicitly.
 */
export const ODDS_LEAGUES: readonly OddsLeague[] = [
  // Primary slate (10)
  { path: 'football/nfl', sport: 'football' },
  { path: 'basketball/nba', sport: 'basketball' },
  { path: 'baseball/mlb', sport: 'baseball' },
  { path: 'hockey/nhl', sport: 'hockey' },
  { path: 'soccer/eng.1', sport: 'soccer' },
  { path: 'soccer/esp.1', sport: 'soccer' },
  { path: 'soccer/ita.1', sport: 'soccer' },
  { path: 'soccer/ger.1', sport: 'soccer' },
  { path: 'soccer/fra.1', sport: 'soccer' },
  { path: 'soccer/uefa.champions', sport: 'soccer' },

  // Secondary boards
  { path: 'football/college-football', sport: 'football', secondary: true },
  { path: 'basketball/wnba', sport: 'basketball', secondary: true },
  { path: 'basketball/mens-college-basketball', sport: 'basketball', secondary: true },
  { path: 'soccer/uefa.europa', sport: 'soccer', secondary: true },
  { path: 'soccer/eng.2', sport: 'soccer', secondary: true },
  { path: 'soccer/usa.1', sport: 'soccer', secondary: true },
  { path: 'soccer/ned.1', sport: 'soccer', secondary: true },
  { path: 'soccer/por.1', sport: 'soccer', secondary: true },
  { path: 'soccer/mex.1', sport: 'soccer', secondary: true },
  { path: 'tennis/atp', sport: 'tennis', secondary: true },
  { path: 'tennis/wta', sport: 'tennis', secondary: true },
  { path: 'mma/ufc', sport: 'mma', secondary: true },
];

export const LEAGUE_KEY_TO_ESPN_PATH: Readonly<Record<string, string>> = {
  nfl: 'football/nfl',
  cfb: 'football/college-football',
  ncaaf: 'football/college-football',
  nba: 'basketball/nba',
  wnba: 'basketball/wnba',
  ncaab: 'basketball/mens-college-basketball',
  ncaam: 'basketball/mens-college-basketball',
  mlb: 'baseball/mlb',
  nhl: 'hockey/nhl',
  epl: 'soccer/eng.1',
  laliga: 'soccer/esp.1',
  seriea: 'soccer/ita.1',
  bundesliga: 'soccer/ger.1',
  ligue1: 'soccer/fra.1',
  ucl: 'soccer/uefa.champions',
  uel: 'soccer/uefa.europa',
  championship: 'soccer/eng.2',
  mls: 'soccer/usa.1',
  eredivisie: 'soccer/ned.1',
  primeiraliga: 'soccer/por.1',
  ligamx: 'soccer/mex.1',
  atp: 'tennis/atp',
  wta: 'tennis/wta',
  ufc: 'mma/ufc',
};

export interface MappedOdds {
  home: number | null;
  draw: number | null;
  away: number | null;
  spread: number | null;
  over_under: number | null;
  over: number | null;
  under: number | null;
  provider: string;
}

export interface EspnOddsRow {
  event_id: string;
  competition_id: string | null;
  sport: OddsSport;
  league: string;
  league_path: string;
  home_team: string;
  away_team: string;
  home_logo: string | null;
  away_logo: string | null;
  kickoff: string | null;
  venue: string | null;
  home_form: string | null;
  away_form: string | null;
  home_record: string | null;
  away_record: string | null;
  odds: MappedOdds;
  is_premium: boolean;
}

export interface EspnOddsPayload {
  success: boolean;
  bookmaker: string;
  provider: string;
  oddsType: 'prematch';
  leagues: string[];
  requestedLeagues: string[];
  matches: EspnOddsRow[];
  warnings: string[];
  fetchedAt: string;
  error?: string;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Returns UTC `YYYYMMDD` shifted by `offsetDays` from now. */
export function dayStamp(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

/** Converts American odds (e.g. `-175`, `"+260"`, `"EVEN"`) to 3-decimal odds. */
export function americanToDecimal(value: unknown): number | null {
  if (value == null || value === '') return null;
  let num: number;
  if (typeof value === 'number') {
    num = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return null;
    if (trimmed === 'EVEN' || trimmed === 'EV' || trimmed === 'PK') return 2;
    num = Number(trimmed);
  } else {
    return null;
  }
  if (!Number.isFinite(num) || num === 0) return null;
  if (Math.abs(num) < 100) {
    // Guard against stray small integers; standard American odds are <= -100 or >= +100.
    return null;
  }
  const decimal = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return Math.round(decimal * 1000) / 1000;
}

function parseLineNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().replace(/^[ou]/i, '');
  if (!cleaned) return null;
  if (cleaned.toUpperCase() === 'PK' || cleaned.toUpperCase() === 'EVEN') return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Extracts the latest American price from ESPN's `{ live, close, open }` node. */
function readMarketOdds(node: unknown): number | null {
  if (!isRecord(node)) return null;
  for (const key of ['live', 'close', 'open'] as const) {
    const entry = node[key];
    if (isRecord(entry)) {
      const parsed = americanToDecimal(entry.odds);
      if (parsed != null) return parsed;
    }
  }
  return americanToDecimal(node.odds);
}

/** Extracts the latest numeric line from ESPN's `{ live, close, open }` node. */
function readMarketLine(node: unknown): number | null {
  if (!isRecord(node)) return null;
  for (const key of ['live', 'close', 'open'] as const) {
    const entry = node[key];
    if (isRecord(entry)) {
      const parsed = parseLineNumber(entry.line);
      if (parsed != null) return parsed;
    }
  }
  return parseLineNumber(node.line);
}

/**
 * Normalizes ESPN competition odds into decimal prices.
 *
 * Supports both legacy `homeTeamOdds.moneyLine` / `awayTeamOdds.moneyLine`
 * fields and the current nested `moneyline.{home,draw,away}.close.odds`,
 * `pointSpread.home.close.line`, and `total.{over,under}.close.{line,odds}`
 * payload emitted by `site.api.espn.com`.
 */
export function mapOdds(competition: Record<string, unknown>): MappedOdds {
  const oddsList = Array.isArray(competition.odds) ? competition.odds : [];
  const primary = oddsList.find(isRecord) ?? null;

  if (!primary) {
    return {
      home: null,
      draw: null,
      away: null,
      spread: null,
      over_under: null,
      over: null,
      under: null,
      provider: 'ESPN',
    };
  }

  const homeTeamOdds = isRecord(primary.homeTeamOdds) ? primary.homeTeamOdds : null;
  const awayTeamOdds = isRecord(primary.awayTeamOdds) ? primary.awayTeamOdds : null;
  const drawOdds = isRecord(primary.drawOdds) ? primary.drawOdds : null;
  const moneyline = isRecord(primary.moneyline) ? primary.moneyline : null;
  const pointSpread = isRecord(primary.pointSpread) ? primary.pointSpread : null;
  const total = isRecord(primary.total) ? primary.total : null;

  const home =
    americanToDecimal(homeTeamOdds?.moneyLine) ??
    readMarketOdds(moneyline?.home);
  const away =
    americanToDecimal(awayTeamOdds?.moneyLine) ??
    readMarketOdds(moneyline?.away);
  const draw =
    americanToDecimal(drawOdds?.moneyLine) ??
    readMarketOdds(moneyline?.draw);

  const spread =
    parseLineNumber(primary.spread) ??
    readMarketLine(pointSpread?.home);

  const overUnder =
    parseLineNumber(primary.overUnder) ??
    readMarketLine(total?.over) ??
    readMarketLine(total?.under);

  const over = readMarketOdds(total?.over);
  const under = readMarketOdds(total?.under);

  return {
    home,
    draw,
    away,
    spread,
    over_under: overUnder,
    over,
    under,
    provider: 'ESPN',
  };
}

/** Normalizes a form string such as `"DLWWL"` into uppercase result tokens. */
export function normalizeForm(value: unknown): string[] | null {
  if (typeof value !== 'string') return null;
  const tokens = value
    .trim()
    .toUpperCase()
    .replace(/[^WDLT]/g, '')
    .split('')
    .filter(Boolean);
  return tokens.length ? tokens : null;
}

/** Trims and validates a team record summary such as `"4-1-3"` or `"18-8"`. */
export function normalizeRecord(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}
