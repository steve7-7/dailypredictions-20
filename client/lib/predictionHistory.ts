export const PREDICTION_STATUSES = [
  "won",
  "lost",
  "pending",
  "void",
  "unknown",
] as const;

export type PredictionStatus = (typeof PREDICTION_STATUSES)[number];
export type HistorySource = "supabase-table" | "supabase-edge" | "express-api";

/**
 * Compatibility shape for the existing Supabase and legacy history feeds.
 * Null means unavailable; it never means zero or a losing pick.
 */
export interface HistoryMatch {
  id?: string;
  /** Source timestamp. date_kind distinguishes record creation from match time. */
  match_dat: string;
  date_kind?: "recorded" | "match" | "unavailable";
  sport: string;
  country: string;
  league: string;
  home_team: string;
  away_team: string;
  /** The source does not always separate market from selection. */
  tip: string;
  fair_odd: number | null;
  tip_odd: number | null;
  /** Actual score/result text when supplied; not the win/loss status. */
  result: string;
  tip_successful: boolean | string | number | null;
  tip_profit: number | null;
  /** Required for ROI. Supabase rows use an explicit one-unit assumption. */
  stake_units?: number | null;
  pending?: boolean;
  status?: PredictionStatus;
  source?: HistorySource;
}

export interface HistorySummary {
  total: number;
  won: number;
  lost: number;
  pending: number;
  void: number;
  unknown: number;
  settled: number;
  winRate: number | null;
  totalProfit: number | null;
  profitSamples: number;
  roi: number | null;
  roiSamples: number;
  roiEligible: number;
  totalStaked: number;
  averageOdds: number | null;
  oddsSamples: number;
  currentStreak: {
    type: "won" | "lost" | "none";
    streak: number;
  };
  latestTimestamp: string | null;
}

export interface MarketSummary {
  label: string;
  summary: HistorySummary;
}

export const HISTORY_SOURCE_LABELS: Record<HistorySource, string> = {
  "supabase-table": "Supabase public predictions",
  "supabase-edge": "Supabase history provider",
  "express-api": "Legacy history API",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPredictionStatus(value: unknown): value is PredictionStatus {
  return (
    typeof value === "string" &&
    PREDICTION_STATUSES.includes(value as PredictionStatus)
  );
}

export function finiteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function decimalOdds(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && parsed > 1 ? parsed : null;
}

function positiveNumber(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

export function normalizePredictionStatus(value: unknown): PredictionStatus {
  const status = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["win", "won", "success", "successful", "true", "1"].includes(status)) {
    return "won";
  }
  if (["loss", "lost", "fail", "failed", "false", "0"].includes(status)) {
    return "lost";
  }
  if (["pending", "unsettled", "scheduled", "not started"].includes(status)) {
    return "pending";
  }
  if (["void", "push", "cancelled", "canceled"].includes(status)) {
    return "void";
  }
  return "unknown";
}

/** Normalize legacy boolean/string/number outcomes without truthiness bugs. */
export function getPredictionStatus(
  match: Pick<HistoryMatch, "status" | "pending" | "tip_successful" | "result">,
): PredictionStatus {
  if (isPredictionStatus(match.status) && match.status !== "unknown") {
    return match.status;
  }
  if (match.pending === true) return "pending";

  const resultStatus = normalizePredictionStatus(match.result);
  if (resultStatus === "pending" || resultStatus === "void") {
    return resultStatus;
  }

  const raw = match.tip_successful;
  if (raw === true || raw === 1) return "won";
  if (raw === false || raw === 0) return "lost";
  if (typeof raw === "string" && raw.trim()) {
    const normalized = normalizePredictionStatus(raw);
    if (normalized !== "unknown") return normalized;
  }

  return resultStatus;
}

/** Attach one canonical status for every consumer of the history feed. */
export function withPredictionStatus(match: HistoryMatch): HistoryMatch {
  const status = getPredictionStatus(match);
  return {
    ...match,
    status,
    pending: status === "pending",
    tip_successful: status === "won" ? true : status === "lost" ? false : null,
  };
}

function optionalString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function requiredString(
  value: unknown,
  field: string,
  index: number,
  allowEmpty = false,
): string {
  const parsed = optionalString(value);
  if (!parsed && !allowEmpty) {
    throw new Error(`History row ${index + 1} has no usable ${field}`);
  }
  return parsed;
}

function rawOutcome(value: unknown): boolean | string | number | null {
  return typeof value === "boolean" ||
    typeof value === "string" ||
    typeof value === "number"
    ? value
    : null;
}

/** Validate and normalize a legacy array; malformed rows fail loudly. */
export function parseLegacyHistory(
  payload: unknown,
  source: HistorySource,
): HistoryMatch[] {
  if (!Array.isArray(payload)) {
    throw new Error("History provider returned an unexpected payload");
  }

  return payload.map((value, index) => {
    if (!isRecord(value)) {
      throw new Error(`History row ${index + 1} is not an object`);
    }
    const matchDate = optionalString(value.match_dat);
    const recordedDate = optionalString(value.created_at);
    const match: HistoryMatch = {
      id: optionalString(value.id) || undefined,
      match_dat: requiredString(
        matchDate || recordedDate,
        "match_dat",
        index,
        true,
      ),
      date_kind: matchDate
        ? "match"
        : recordedDate
          ? "recorded"
          : "unavailable",
      sport: optionalString(value.sport),
      country: optionalString(value.country),
      league: optionalString(value.league),
      home_team: requiredString(value.home_team, "home_team", index),
      away_team: requiredString(value.away_team, "away_team", index, true),
      tip: requiredString(value.tip, "tip", index),
      fair_odd: decimalOdds(value.fair_odd),
      tip_odd: decimalOdds(value.tip_odd),
      result: optionalString(value.result),
      tip_successful:
        rawOutcome(value.tip_successful) ??
        rawOutcome(value.result) ??
        rawOutcome(value.status),
      tip_profit: finiteNumber(value.tip_profit),
      stake_units: positiveNumber(value.stake_units),
      pending: value.pending === true || value.pending === "true",
      source,
    };
    return withPredictionStatus(match);
  });
}

function timestamp(value: string): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** Newest first; invalid/missing timestamps stay at the end. */
export function sortHistoryNewest(matches: HistoryMatch[]): HistoryMatch[] {
  return matches
    .map((match, index) => ({ match, index }))
    .sort((a, b) => {
      const aTime = timestamp(a.match.match_dat);
      const bTime = timestamp(b.match.match_dat);
      if (Number.isNaN(aTime) && Number.isNaN(bTime)) return a.index - b.index;
      if (Number.isNaN(aTime)) return 1;
      if (Number.isNaN(bTime)) return -1;
      return bTime - aTime || a.index - b.index;
    })
    .map(({ match }) => match);
}

/**
 * Compute every aggregate from the same status and staking rules.
 * Pending, void and unknown rows never count as losses or ROI stakes.
 */
export function summarizePredictionHistory(
  matches: HistoryMatch[],
): HistorySummary {
  let won = 0;
  let lost = 0;
  let pending = 0;
  let voidCount = 0;
  let unknown = 0;
  let profit = 0;
  let profitSamples = 0;
  let roiProfit = 0;
  let totalStaked = 0;
  let roiSamples = 0;
  let oddsTotal = 0;
  let oddsSamples = 0;
  let latest = Number.NaN;

  for (const match of matches) {
    const status = getPredictionStatus(match);
    if (status === "won") won += 1;
    else if (status === "lost") lost += 1;
    else if (status === "pending") pending += 1;
    else if (status === "void") voidCount += 1;
    else unknown += 1;

    const matchProfit = finiteNumber(match.tip_profit);
    const stake = positiveNumber(match.stake_units);
    if ((status === "won" || status === "lost") && matchProfit !== null) {
      profit += matchProfit;
      profitSamples += 1;
      if (stake !== null) {
        roiProfit += matchProfit;
        totalStaked += stake;
        roiSamples += 1;
      }
    }

    const odds = decimalOdds(match.tip_odd);
    if (odds !== null) {
      oddsTotal += odds;
      oddsSamples += 1;
    }

    const matchTime = timestamp(match.match_dat);
    if (
      !Number.isNaN(matchTime) &&
      (Number.isNaN(latest) || matchTime > latest)
    ) {
      latest = matchTime;
    }
  }

  const settled = won + lost;
  let streak = 0;
  let streakType: "won" | "lost" | "none" = "none";
  for (const match of sortHistoryNewest(matches)) {
    const status = getPredictionStatus(match);
    if (status !== "won" && status !== "lost") continue;
    if (streakType === "none") {
      streakType = status;
      streak = 1;
    } else if (streakType === status) {
      streak += 1;
    } else {
      break;
    }
  }

  return {
    total: matches.length,
    won,
    lost,
    pending,
    void: voidCount,
    unknown,
    settled,
    winRate: settled > 0 ? (won / settled) * 100 : null,
    totalProfit: profitSamples > 0 ? profit : null,
    profitSamples,
    roi:
      roiSamples > 0 && totalStaked > 0
        ? (roiProfit / totalStaked) * 100
        : null,
    roiSamples,
    roiEligible: settled,
    totalStaked,
    averageOdds: oddsSamples > 0 ? oddsTotal / oddsSamples : null,
    oddsSamples,
    currentStreak: { type: streakType, streak },
    latestTimestamp: Number.isNaN(latest)
      ? null
      : new Date(latest).toISOString(),
  };
}

export function summarizeByMarket(matches: HistoryMatch[]): MarketSummary[] {
  const groups = new Map<string, HistoryMatch[]>();
  for (const match of matches) {
    const label = match.tip.trim() || "Unspecified pick/market";
    const group = groups.get(label) ?? [];
    group.push(match);
    groups.set(label, group);
  }
  return Array.from(groups, ([label, rows]) => ({
    label,
    summary: summarizePredictionHistory(rows),
  })).sort(
    (a, b) =>
      b.summary.total - a.summary.total || a.label.localeCompare(b.label),
  );
}
