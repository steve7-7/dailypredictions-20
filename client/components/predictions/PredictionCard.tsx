import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { Link, useInRouterContext } from "react-router-dom";
import {
  confidenceBand,
  confidenceBandLabel,
  impliedProbability,
  marketLabel,
  valueEdgeLabel,
  valueEdgePoints,
} from "@/lib/predictionMetrics";

/**
 * Prediction card — ported from the uploaded source `PredictionCard`.
 *
 * Kept from the source: ESPN crest/flag artwork with initials/text fallbacks,
 * the model-vs-market metrics (confidence band, meter, implied probability,
 * edge), the market/pick row rule, and the `data-prediction-id` contract the
 * board tests rely on. Left behind (no counterpart on this site): auth,
 * bookmarks, premium locking, sharing, the ESPN second-opinion strip and the
 * detail drawer.
 */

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
  /** Optional model confidence (0–100) — metrics hide when absent. */
  confidence?: number;
  /** ESPN artwork, attached a beat later by `attachPredictionAssets`. */
  homeLogo?: string;
  awayLogo?: string;
  leagueLogo?: string;
  leagueFlag?: string;
  /** Optional ESPN pre-match scoreboard metadata (hidden when absent). */
  homeForm?: string;
  awayForm?: string;
  homeRecord?: string;
  awayRecord?: string;
  spread?: number | null;
  overUnder?: number | null;
  sport?: string;
  /** ESPN board path (e.g. `soccer/eng.1`), used for cold-loading `/sports-prediction/:id`. */
  leaguePath?: string;
}

const SNAPSHOT_PREFIX = "scorepredicted:prediction:";
const SNAPSHOT_TTL_MS = 15 * 60 * 1000;

export function predictionDetailPath(
  prediction: Pick<Prediction, "id" | "leaguePath">,
): string {
  const base = `/sports-prediction/${encodeURIComponent(String(prediction.id))}`;
  return prediction.leaguePath
    ? `${base}?league=${encodeURIComponent(prediction.leaguePath)}`
    : base;
}

export function savePredictionSnapshot(prediction: Prediction): void {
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
  try {
    const raw = sessionStorage.getItem(`${SNAPSHOT_PREFIX}${id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt?: number; prediction?: Prediction };
      if (
        parsed?.prediction &&
        typeof parsed.savedAt === "number" &&
        Date.now() - parsed.savedAt < SNAPSHOT_TTL_MS
      ) {
        return parsed.prediction;
      }
    }
    const boardRaw = sessionStorage.getItem("scorepredicted:today-predictions:v2");
    if (boardRaw) {
      const board = JSON.parse(boardRaw) as { savedAt?: number; data?: Prediction[] };
      if (
        Array.isArray(board?.data) &&
        typeof board.savedAt === "number" &&
        Date.now() - board.savedAt < SNAPSHOT_TTL_MS
      ) {
        return board.data.find((item) => String(item.id) === id) ?? null;
      }
    }
  } catch {
    // Ignore malformed storage entries.
  }
  return null;
}

function renderFormStrip(form?: string) {
  if (!form) return null;
  const tokens = form.slice(-5).split("");
  if (!tokens.length) return null;
  return (
    <span className="mt-1 inline-flex items-center gap-0.5" aria-label={`Recent form ${form}`}>
      {tokens.map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-bold ${
            ch === "W"
              ? "bg-emerald-500/20 text-emerald-300"
              : ch === "L"
                ? "bg-rose-500/20 text-rose-300"
                : "bg-slate-700/80 text-slate-300"
          }`}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

function teamInitial(name: string) {
  return (name || "?").trim().charAt(0).toUpperCase();
}

function getPredictionLabel(prediction: string): string {
  switch (prediction) {
    case "1":
      return "Home Win";
    case "2":
      return "Away Win";
    case "X":
      return "Draw";
    case "1X":
      return "Home Win or Draw";
    case "12":
      return "Home or Away Win";
    case "X2":
      return "Draw or Away Win";
    default:
      return prediction;
  }
}

function formatKickoff(iso: string): string {
  const date = new Date(iso);
  return `${date.toLocaleDateString([], { month: "short", day: "numeric" })} · ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

/** The pick's own price: the odds entry matching the pick, else the first. */
function pickOdd(odds: Record<string, number>, prediction: string): number | null {
  if (!odds) return null;
  const direct = odds[prediction];
  if (typeof direct === "number" && Number.isFinite(direct)) return direct;
  for (const value of Object.values(odds)) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return null;
}

function isFinished(pred: Prediction): boolean {
  return pred.is_expired || !!pred.result || /finished|\bft\b/i.test(pred.status || "");
}

function statusBadge(pred: Prediction) {
  if (isFinished(pred)) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-700/60 px-2 py-1 text-xs font-medium text-slate-300">
        Finished
      </span>
    );
  }
  const live = /live|playing|half/i.test(pred.status || "");
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
        live ? "bg-emerald-400/10 text-emerald-300" : "bg-blue-950/50 text-blue-300"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-emerald-400" : "bg-blue-400"}`}
        aria-hidden="true"
      />
      {pred.status || "upcoming"}
    </span>
  );
}

/** Meter fill per band — success for a strong pick, blue for fair, amber for cautious. */
const METER_FILL: Record<ReturnType<typeof confidenceBand>, string> = {
  strong: "bg-emerald-400",
  fair: "bg-blue-400",
  cautious: "bg-amber-400",
};

export function PredictionCard({ prediction }: { prediction: Prediction }) {
  const inRouter = useInRouterContext();
  const detailTo = predictionDetailPath(prediction);
  const odd = pickOdd(prediction.odds, prediction.prediction);
  const implied = impliedProbability(odd);

  const hasConfidence =
    typeof prediction.confidence === "number" &&
    Number.isFinite(prediction.confidence);
  const confidenceValue = hasConfidence
    ? Math.max(0, Math.min(100, Math.round(prediction.confidence as number)))
    : 0;
  const band = confidenceBand(confidenceValue);
  const edge = valueEdgeLabel(valueEdgePoints(hasConfidence ? confidenceValue : null, implied));

  const market = marketLabel(prediction.market, prediction.prediction);
  const pickText = getPredictionLabel(prediction.prediction);
  // The market name doubles as the heading — unless it is the pick itself,
  // which would just repeat the line beside it.
  const marketHeading =
    market && market.toLowerCase() !== pickText.trim().toLowerCase() ? market : "Pick";

  return (
    <article
      data-prediction-id={`api-${prediction.id}`}
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 transition-all duration-300 hover:border-emerald-400/40 hover:shadow-[0_12px_30px_rgba(16,185,129,0.08)]"
    >
      <div className="flex h-full min-w-0 flex-col p-5">
        {/* Header: league artwork + kickoff */}
        <div className="mb-4 flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {prediction.leagueLogo ? (
                <img
                  decoding="async"
                  src={prediction.leagueLogo}
                  alt=""
                  loading="lazy"
                  className="h-4 w-4 shrink-0 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              {prediction.leagueFlag ? (
                <img
                  decoding="async"
                  src={prediction.leagueFlag}
                  alt=""
                  loading="lazy"
                  className="h-3 w-4 shrink-0 rounded-[2px] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              <span className="truncate">{prediction.competition_name}</span>
            </span>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-400">
              <span>{formatKickoff(prediction.start_date)}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">{statusBadge(prediction)}</div>
        </div>

        {/* Teams: crest when ESPN resolved one, initials otherwise */}
        <div className="mb-6 grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-3">
          <div className="flex min-w-0 flex-col items-center">
            {prediction.homeLogo ? (
              <img
                loading="lazy"
                decoding="async"
                src={prediction.homeLogo}
                alt=""
                className="mb-2 h-12 w-12 shrink-0 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="mb-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-display text-lg font-semibold text-slate-200">
                {teamInitial(prediction.home_team)}
              </div>
            )}
            <span className="line-clamp-2 w-full break-words px-1 text-center text-sm font-semibold leading-tight text-white">
              {prediction.home_team}
            </span>
            {prediction.homeRecord ? (
              <span className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                {prediction.homeRecord}
              </span>
            ) : null}
            {renderFormStrip(prediction.homeForm)}
          </div>
          <div className="self-center font-display text-sm font-semibold text-slate-500">VS</div>
          <div className="flex min-w-0 flex-col items-center">
            {prediction.awayLogo ? (
              <img
                loading="lazy"
                decoding="async"
                src={prediction.awayLogo}
                alt=""
                className="mb-2 h-12 w-12 shrink-0 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="mb-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-display text-lg font-semibold text-slate-200">
                {teamInitial(prediction.away_team)}
              </div>
            )}
            <span className="line-clamp-2 w-full break-words px-1 text-center text-sm font-semibold leading-tight text-white">
              {prediction.away_team}
            </span>
            {prediction.awayRecord ? (
              <span className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                {prediction.awayRecord}
              </span>
            ) : null}
            {renderFormStrip(prediction.awayForm)}
          </div>
        </div>

        {/* Pick + metrics */}
        <div className="mt-auto space-y-3 border-t border-slate-800 pt-4">
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-emerald-400/30 bg-emerald-400/10 px-3 py-2">
            <span className="shrink-0 text-sm font-medium text-slate-400">{marketHeading}</span>
            <span className="min-w-0 break-words text-right text-sm font-bold text-emerald-300">
              {pickText}
            </span>
          </div>

          <div className="flex items-center justify-between px-1">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Odds
              </span>
              <p className="font-display text-base font-semibold tabular-nums text-white">
                {odd != null ? odd.toFixed(2) : "—"}
              </p>
            </div>
            {prediction.result ? (
              <div className="text-center">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  FT
                </span>
                <p className="font-display text-base font-semibold tabular-nums text-white">
                  {prediction.result}
                </p>
              </div>
            ) : null}
            {hasConfidence ? (
              <div className="text-right">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Confidence
                </span>
                <p className="text-sm font-semibold tabular-nums text-emerald-300">
                  {confidenceValue}% · {confidenceBandLabel(band)}
                </p>
              </div>
            ) : null}
          </div>

          {/* The model's read against the price — only when the feed carries a
              confidence value; implied probability stands on its own. */}
          {hasConfidence ? (
            <div className="px-1">
              <div
                role="meter"
                aria-label="Model confidence"
                aria-valuenow={confidenceValue}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${METER_FILL[band]}`}
                  style={{ width: `${confidenceValue}%` }}
                />
              </div>
              <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-slate-500">
                  {implied != null ? `Price implies ${implied}%` : "No market price"}
                </span>
                {edge ? (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums ${
                      edge.above ? "text-emerald-300" : "text-slate-400"
                    }`}
                  >
                    {edge.above ? (
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3 w-3" aria-hidden="true" />
                    )}
                    {edge.text}
                  </span>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="px-1 text-[11px] text-slate-500">
              {implied != null ? `Price implies ${implied}%` : "No market price"}
            </p>
          )}

          {(prediction.market === "espn_odds" ||
            prediction.spread != null ||
            prediction.overUnder != null) && (
            <div className="flex flex-wrap items-center gap-1.5 px-1 text-[10px] text-slate-400 tabular-nums">
              {Object.entries(prediction.odds || {}).map(([label, price]) => (
                <span
                  key={label}
                  className="rounded border border-slate-800 bg-slate-950/60 px-1.5 py-0.5"
                >
                  {label}: {price.toFixed(2)}
                </span>
              ))}
              {prediction.spread != null ? (
                <span className="rounded border border-slate-800 bg-slate-950/60 px-1.5 py-0.5">
                  Spread {prediction.spread > 0 ? `+${prediction.spread}` : prediction.spread}
                </span>
              ) : null}
              {prediction.overUnder != null &&
              !Object.keys(prediction.odds || {}).some((k) => k.startsWith("O ")) ? (
                <span className="rounded border border-slate-800 bg-slate-950/60 px-1.5 py-0.5">
                  O/U {prediction.overUnder}
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 flex flex-col items-center gap-2 border-t border-slate-800 pt-3">
          {inRouter ? (
            <Link
              to={detailTo}
              state={{ prediction }}
              onClick={() => savePredictionSnapshot(prediction)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:text-emerald-200"
            >
              View match details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
          <p className="text-center text-[11px] text-slate-500">
            Updated{" "}
            {new Date(prediction.last_update_at || prediction.start_date).toLocaleString([], {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
      </div>
    </article>
  );
}

export default PredictionCard;
