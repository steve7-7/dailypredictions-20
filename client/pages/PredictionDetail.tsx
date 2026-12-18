import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  Share2,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { usePrerenderedMatches } from "@/hooks/usePrerenderedMatches";
import { SITE_URL } from "@shared/seoRoutes";
import { PrerenderPredictionContext } from "@/lib/prerenderPrediction";
import { fetchEspnStandings, type EspnStandingRow } from "@/lib/espnStandings";
import {
  predictionCanonicalUrl,
  readEmbeddedPrediction,
  savePredictionSnapshot,
  type Prediction,
} from "@/lib/prediction";
import {
  confidenceBand,
  confidenceBandLabel,
  impliedProbability,
  marketLabel,
  valueEdgeLabel,
  valueEdgePoints,
} from "@/lib/predictionMetrics";
import { attachPredictionAssets } from "@/services/espnAssets";
import {
  fetchEspnEventSummary,
  type EspnEventSummary,
  type EspnTransport,
} from "@/services/espnDirect";

const METER_FILL: Record<ReturnType<typeof confidenceBand>, string> = {
  strong: "bg-emerald-400",
  fair: "bg-blue-400",
  cautious: "bg-amber-400",
};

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

function getOutcomeLabel(key: string): string {
  switch (key) {
    case "1":
      return "1 · Home Win";
    case "X":
      return "X · Draw";
    case "2":
      return "2 · Away Win";
    default:
      return key.startsWith("O ")
        ? `Over ${key.slice(2)}`
        : key.startsWith("U ")
          ? `Under ${key.slice(2)}`
          : key;
  }
}

function teamInitial(name: string): string {
  return (name || "?").trim().charAt(0).toUpperCase();
}

function hideBrokenImage(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = "none";
}

function pickOdd(
  odds: Record<string, number>,
  prediction: string,
): number | null {
  const direct = odds?.[prediction];
  return typeof direct === "number" && Number.isFinite(direct) && direct > 1
    ? direct
    : null;
}

function formatKickoffFull(iso: string | null | undefined): string {
  if (!iso) return "Time TBD";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Time TBD";
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatUpdated(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;
}

function formBadgeClass(result: string): string {
  if (result === "W")
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
  if (result === "L") return "bg-rose-500/20 text-rose-300 border-rose-500/30";
  return "bg-slate-700/70 text-white border-slate-600/60";
}

function injuryBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("out") || s.includes("suspend")) {
    return "bg-rose-500/20 text-rose-300 border-rose-500/30";
  }
  if (s.includes("doubtful") || s.includes("questionable")) {
    return "bg-amber-500/20 text-amber-300 border-amber-500/30";
  }
  return "bg-sky-500/15 text-sky-300 border-sky-500/30";
}

function renderFormStrip(form?: string) {
  if (!form) return null;
  const tokens = form.slice(-5).split("");
  if (!tokens.length) return null;
  return (
    <div
      className="mt-2 inline-flex items-center gap-1"
      aria-label={`Recent form ${form}`}
    >
      {tokens.map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          className={`inline-flex h-5 w-5 items-center justify-center rounded border text-[10px] font-bold ${formBadgeClass(ch)}`}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}

export default function PredictionDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const queryLeague = (searchParams.get("league") ?? "").trim();
  const buildPrediction = useContext(PrerenderPredictionContext);
  const embeddedPrediction = useMemo(
    () =>
      buildPrediction && String(buildPrediction.id) === id
        ? buildPrediction
        : id
          ? readEmbeddedPrediction(id)
          : null,
    [buildPrediction, id],
  );
  const { status: manifestStatus, matches: generatedMatches } =
    usePrerenderedMatches();
  const manifestPrediction = generatedMatches.find(
    (match) => String(match.id) === id,
  );
  const hasGeneratedProof = Boolean(
    embeddedPrediction || (manifestStatus === "ready" && manifestPrediction),
  );

  const initialPrediction = useMemo(() => {
    if (embeddedPrediction) return embeddedPrediction;
    if (manifestStatus !== "ready" || !manifestPrediction) return null;
    // The published build record is authoritative. Router state and snapshots
    // are navigation conveniences only; they cannot replace its teams or odds.
    return manifestPrediction;
  }, [embeddedPrediction, manifestPrediction, manifestStatus]);

  const [prediction, setPrediction] = useState<Prediction | null>(
    initialPrediction,
  );
  const [summary, setSummary] = useState<EspnEventSummary | null>(null);
  const [summarySource, setSummarySource] = useState<EspnTransport | null>(
    null,
  );
  const [loading, setLoading] = useState(
    !initialPrediction && manifestStatus !== "unavailable",
  );
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [standings, setStandings] = useState<EspnStandingRow[] | null>(null);

  useEffect(() => {
    const leaguePath = prediction?.leaguePath || queryLeague;
    if (!hasGeneratedProof || !leaguePath) {
      setStandings(null);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setStandings(null);
    void fetchEspnStandings(leaguePath, controller.signal)
      .then((rows) => {
        if (active) setStandings(rows.length > 0 ? rows : null);
      })
      .catch(() => {
        if (active && !controller.signal.aborted) setStandings(null);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [prediction?.leaguePath, queryLeague, hasGeneratedProof]);

  useEffect(() => {
    setPrediction(initialPrediction);
    setSummary(null);
    setSummarySource(null);
    setError(null);
    setLoading(!initialPrediction);

    if (!id) {
      setLoading(false);
      return;
    }
    if (manifestStatus === "loading" && !embeddedPrediction) {
      // Wait for the manifest before using navigation state or requesting ESPN.
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadSummary = async (leaguePath: string, current: Prediction) => {
      setLoadingSummary(true);
      try {
        const result = await fetchEspnEventSummary(
          leaguePath,
          id,
          controller.signal,
        );
        if (cancelled) return;
        if (result) {
          setSummary(result.summary);
          setSummarySource(result.source);
          const merged: Prediction = {
            ...current,
            leaguePath: current.leaguePath || leaguePath,
            leagueLogo: current.leagueLogo || result.summary.leagueLogo,
            homeLogo: current.homeLogo || result.summary.homeLogo,
            awayLogo: current.awayLogo || result.summary.awayLogo,
            homeRecord: current.homeRecord || result.summary.homeRecord,
            awayRecord: current.awayRecord || result.summary.awayRecord,
            season: current.season || result.summary.venue || "",
          };
          setPrediction(merged);
          savePredictionSnapshot(merged);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        if (!cancelled) setLoadingSummary(false);
      }
    };

    const run = async () => {
      try {
        // Only a manifest entry or embedded build record proves a static page exists.
        // Storage and router state are navigation conveniences, never page proof.
        if (
          manifestStatus === "ready" &&
          !manifestPrediction &&
          !embeddedPrediction
        ) {
          setPrediction(null);
          return;
        }
        if (manifestStatus === "unavailable" && !embeddedPrediction) {
          setPrediction(null);
          return;
        }
        if (initialPrediction) {
          savePredictionSnapshot(initialPrediction);
          const leaguePath = initialPrediction.leaguePath || queryLeague;
          if (leaguePath) {
            await loadSummary(leaguePath, initialPrediction);
          } else if (
            initialPrediction.competition_cluster !== "Supabase" &&
            (!initialPrediction.homeLogo || !initialPrediction.awayLogo)
          ) {
            void attachPredictionAssets([initialPrediction]).then(
              ([enriched]) => {
                if (!cancelled && enriched) {
                  setPrediction((prev) =>
                    prev === initialPrediction ? enriched : prev,
                  );
                }
              },
            );
          }
          return;
        }

        // A proof flag without a usable record is inconsistent; fail closed.
        setPrediction(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load match details",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    id,
    queryLeague,
    initialPrediction,
    manifestPrediction,
    manifestStatus,
    embeddedPrediction,
  ]);

  const title = prediction
    ? `${prediction.home_team} vs ${prediction.away_team} — Prediction & Odds | ScorePredicted`
    : loading
      ? "Loading Match Details | ScorePredicted"
      : "Match Not Found | ScorePredicted";
  const description = prediction
    ? `${prediction.competition_name}: ${prediction.home_team} vs ${prediction.away_team}. View odds, implied probabilities, recent form and match context.`
    : "View detailed sports prediction, odds breakdown and matchup context on ScorePredicted.";

  useSEO({
    title,
    description,
    canonicalUrl: id
      ? predictionCanonicalUrl({ id })
      : `${SITE_URL}/sports-prediction/`,
    noIndex: !prediction || !hasGeneratedProof,
  });

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const text = prediction
      ? `${prediction.home_team} vs ${prediction.away_team} (${prediction.competition_name}) on ScorePredicted`
      : "Match details on ScorePredicted";
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // User cancelled share dialog.
    }
  };

  if (loading && !prediction) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <div className="flex items-center justify-between">
          <Link
            to="/sports-prediction"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-emerald-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to board
          </Link>
        </div>
        <h1 className="sr-only">Loading match details</h1>
        <div className="h-64 animate-pulse rounded-3xl border border-slate-800 bg-slate-900" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-52 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
          <div className="h-52 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
        </div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="space-y-6">
        <Link
          to="/sports-prediction"
          className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-emerald-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to board
        </Link>
        <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/50 px-6 py-16 text-center">
          <AlertCircle
            className="mx-auto mb-4 h-12 w-12 text-white"
            aria-hidden="true"
          />
          <h1 className="font-display text-2xl font-bold text-white">
            Match not found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-white">
            {error
              ? error
              : "This fixture is no longer on the active board or the link may be outdated."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/sports-prediction"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300"
            >
              Browse prediction board
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500"
            >
              Go home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const odd = pickOdd(prediction.odds, prediction.prediction);
  const implied = impliedProbability(odd);
  const hasConfidence =
    typeof prediction.confidence === "number" &&
    Number.isFinite(prediction.confidence);
  const confidenceValue = hasConfidence
    ? Math.max(0, Math.min(100, Math.round(prediction.confidence as number)))
    : 0;
  const band = confidenceBand(confidenceValue);
  const edge = valueEdgeLabel(
    valueEdgePoints(hasConfidence ? confidenceValue : null, implied),
  );
  const market = marketLabel(prediction.market, prediction.prediction);
  const pickText = getPredictionLabel(prediction.prediction);
  const marketHeading =
    market && market.toLowerCase() !== pickText.trim().toLowerCase()
      ? market
      : "Pick";

  const isEspnOdds = prediction.market === "espn_odds";
  const isFinished =
    prediction.is_expired ||
    !!prediction.result ||
    summary?.statusState === "post" ||
    /finished|\bft\b/i.test(prediction.status || "");
  const isLive =
    !isFinished &&
    (summary?.statusState === "in" ||
      /live|playing|half/i.test(prediction.status || ""));

  const statusText = summary?.statusDetail
    ? summary.statusDetail
    : isFinished
      ? "Finished"
      : prediction.status || "Upcoming";

  const showScore =
    summary &&
    summary.statusState !== "pre" &&
    summary.homeScore != null &&
    summary.awayScore != null;

  const oddsEntries = Object.entries(prediction.odds || {}).filter(
    ([, v]) => typeof v === "number" && Number.isFinite(v) && v > 0,
  );

  // Overround for the 1X2 / 1-2 moneyline book when complete.
  const mainBookKeys = oddsEntries
    .map(([k]) => k)
    .filter((k) => k === "1" || k === "X" || k === "2");
  const mainBookComplete =
    mainBookKeys.includes("1") &&
    mainBookKeys.includes("2") &&
    (prediction.sport !== "soccer" || mainBookKeys.includes("X"));
  const overround = mainBookComplete
    ? mainBookKeys.reduce((sum, k) => sum + 100 / prediction.odds[k], 0)
    : null;

  const venueLine = summary?.venue
    ? [summary.venue, summary.venueLocation].filter(Boolean).join(" · ")
    : prediction.season && isEspnOdds
      ? prediction.season
      : "";
  const updatedAt = formatUpdated(prediction.last_update_at);
  const standingsHaveDraws =
    standings?.some((row) => row.draws !== undefined) ?? false;
  const standingsHaveTies =
    standings?.some((row) => row.ties !== undefined) ?? false;
  const standingsHavePoints =
    standings?.some((row) => row.points !== undefined) ?? false;
  const standingsHavePct = standings?.some((row) => row.pct !== "—") ?? false;
  const standingsHaveGb = standings?.some((row) => row.gb !== "—") ?? false;

  return (
    <div className="space-y-8">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/sports-prediction"
          className="inline-flex items-center gap-2 text-sm font-semibold text-white transition-colors hover:text-emerald-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to
          prediction board
        </Link>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-400/50 hover:text-white"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          {copied ? "Link copied" : "Share match"}
        </button>
      </div>

      {/* Hero matchup header */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] via-[#0e1b2d] to-[#0b1220] p-6 shadow-2xl sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative">
          {/* Competition & status badges */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-200">
                {prediction.leagueLogo ? (
                  <img
                    src={prediction.leagueLogo}
                    alt=""
                    className="h-4 w-4 object-contain"
                    onError={hideBrokenImage}
                  />
                ) : null}
                {prediction.leagueFlag ? (
                  <img
                    src={prediction.leagueFlag}
                    alt=""
                    className="h-3 w-4 rounded-[2px] object-cover"
                    onError={hideBrokenImage}
                  />
                ) : null}
                {prediction.competition_name}
              </span>
              {isEspnOdds ? (
                <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-[11px] font-semibold text-sky-300">
                  ESPN pre-match odds
                  {summarySource === "api" ? " · API" : ""}
                </span>
              ) : prediction.competition_cluster === "Supabase" ? (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  Featured pick
                </span>
              ) : null}
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                isLive
                  ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                  : isFinished
                    ? "border-slate-600 bg-slate-800/80 text-white"
                    : "border-blue-400/30 bg-blue-950/60 text-blue-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isLive
                    ? "animate-pulse bg-emerald-400"
                    : isFinished
                      ? "bg-slate-400"
                      : "bg-blue-400"
                }`}
                aria-hidden="true"
              />
              {statusText}
            </span>
          </div>

          <h1 className="sr-only">
            {prediction.home_team} vs {prediction.away_team}
          </h1>

          {/* Teams & score/VS */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 py-2 sm:gap-8">
            <div className="flex min-w-0 flex-col items-center text-center">
              {prediction.homeLogo ? (
                <img
                  src={prediction.homeLogo}
                  alt=""
                  className="mb-3 h-16 w-16 object-contain sm:h-20 sm:w-20"
                  onError={hideBrokenImage}
                />
              ) : (
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-display text-2xl font-bold text-slate-200 sm:h-20 sm:w-20">
                  {teamInitial(prediction.home_team)}
                </div>
              )}
              <p className="font-display text-lg font-bold text-white sm:text-2xl">
                {prediction.home_team}
              </p>
              <span className="mt-1 text-[11px] uppercase tracking-wider text-white">
                Home
              </span>
              {prediction.homeRecord ? (
                <span className="mt-1 text-xs font-medium tabular-nums text-white">
                  {prediction.homeRecord}
                </span>
              ) : null}
              {renderFormStrip(prediction.homeForm)}
            </div>

            <div className="flex flex-col items-center text-center">
              {showScore ? (
                <p className="font-display text-3xl font-bold tabular-nums text-white sm:text-5xl">
                  {summary.homeScore} – {summary.awayScore}
                </p>
              ) : prediction.result ? (
                <p className="font-display text-2xl font-bold text-emerald-300 sm:text-3xl">
                  {prediction.result}
                </p>
              ) : (
                <span className="rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-2 font-display text-lg font-bold text-white">
                  VS
                </span>
              )}
            </div>

            <div className="flex min-w-0 flex-col items-center text-center">
              {prediction.awayLogo ? (
                <img
                  src={prediction.awayLogo}
                  alt=""
                  className="mb-3 h-16 w-16 object-contain sm:h-20 sm:w-20"
                  onError={hideBrokenImage}
                />
              ) : (
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-display text-2xl font-bold text-slate-200 sm:h-20 sm:w-20">
                  {teamInitial(prediction.away_team)}
                </div>
              )}
              <p className="font-display text-lg font-bold text-white sm:text-2xl">
                {prediction.away_team}
              </p>
              <span className="mt-1 text-[11px] uppercase tracking-wider text-white">
                Away
              </span>
              {prediction.awayRecord ? (
                <span className="mt-1 text-xs font-medium tabular-nums text-white">
                  {prediction.awayRecord}
                </span>
              ) : null}
              {renderFormStrip(prediction.awayForm)}
            </div>
          </div>

          {/* Kickoff & venue metadata */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-slate-800 pt-5 text-xs text-white sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Calendar
                className="h-4 w-4 text-emerald-300"
                aria-hidden="true"
              />
              {formatKickoffFull(prediction.start_date)}
            </span>
            {venueLine ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-sky-300" aria-hidden="true" />
                {venueLine}
              </span>
            ) : null}
            {summary?.attendance ? (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="h-4 w-4 text-amber-300" aria-hidden="true" />
                {summary.attendance.toLocaleString()} attendance
              </span>
            ) : null}
          </div>
        </div>
      </section>

      {/* Core pick + odds breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pick / Market favourite */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
            <Target className="h-4 w-4" aria-hidden="true" />
            {marketHeading}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4">
            <div>
              <p className="text-xs text-white">
                {isEspnOdds ? "Lowest-priced outcome" : "Selected outcome"}
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-emerald-300">
                {pickText}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white">Decimal odds</p>
              <p className="font-display mt-1 text-2xl font-bold tabular-nums text-white">
                {odd != null ? odd.toFixed(2) : "—"}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white">Implied probability</span>
              <span className="font-semibold tabular-nums text-white">
                {implied != null ? `${implied}%` : "Unavailable"}
              </span>
            </div>

            {hasConfidence ? (
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white">Model confidence</span>
                  <span className="font-semibold tabular-nums text-emerald-300">
                    {confidenceValue}% · {confidenceBandLabel(band)}
                  </span>
                </div>
                <div
                  role="meter"
                  aria-label="Model confidence"
                  aria-valuenow={confidenceValue}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                >
                  <div
                    className={`h-full rounded-full ${METER_FILL[band]}`}
                    style={{ width: `${confidenceValue}%` }}
                  />
                </div>
                {edge ? (
                  <p
                    className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                      edge.above ? "text-emerald-300" : "text-white"
                    }`}
                  >
                    {edge.above ? (
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <TrendingDown
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    )}
                    {edge.text}
                  </p>
                ) : null}
              </div>
            ) : null}

            {(prediction.spread != null || prediction.overUnder != null) && (
              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3 text-xs">
                {prediction.spread != null ? (
                  <span className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-slate-200 tabular-nums">
                    Home spread:{" "}
                    <strong>
                      {prediction.spread > 0
                        ? `+${prediction.spread}`
                        : prediction.spread}
                    </strong>
                  </span>
                ) : null}
                {prediction.overUnder != null ? (
                  <span className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-slate-200 tabular-nums">
                    Total (O/U): <strong>{prediction.overUnder}</strong>
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-white">
            {isEspnOdds
              ? "Derived from public ESPN pre-match market odds — no guaranteed outcome."
              : "Informational analysis only — sports outcomes are uncertain. 18+ Gamble responsibly."}
          </p>
        </section>

        {/* Full odds table */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-sky-300">
              Available odds &amp; probabilities
            </h2>
            {overround != null ? (
              <span className="text-[11px] tabular-nums text-white">
                Book sum {overround.toFixed(1)}%
              </span>
            ) : null}
          </div>

          {oddsEntries.length > 0 ? (
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/40">
              {oddsEntries.map(([key, price]) => {
                const pct = impliedProbability(price);
                const selected = key === prediction.prediction;
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-4 px-4 py-3 text-sm ${
                      selected ? "bg-emerald-400/[0.07]" : ""
                    }`}
                  >
                    <span
                      className={`font-medium ${
                        selected ? "text-emerald-300" : "text-slate-200"
                      }`}
                    >
                      {getOutcomeLabel(key)}
                      {selected ? (
                        <span className="ml-2 rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          {isEspnOdds ? "Fav" : "Pick"}
                        </span>
                      ) : null}
                    </span>
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="text-xs text-white">
                        {pct != null ? `${pct}%` : "—"}
                      </span>
                      <span className="min-w-[3.5rem] text-right font-display text-base font-bold text-white">
                        {price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-white">
              No market prices are available for this fixture right now.
            </p>
          )}
        </section>
      </div>

      {/* Slim enrichment loader while ESPN summary resolves */}
      {loadingSummary && !summary && (
        <div className="h-24 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      )}

      {/* ESPN Matchup Predictor */}
      {summary?.predictor && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              <Activity className="h-4 w-4" aria-hidden="true" />
              ESPN Matchup Predictor
            </h2>
            <span className="text-[11px] text-white">
              Pre-game win probability
            </span>
          </div>
          <div className="mb-2 flex items-center justify-between text-sm font-semibold tabular-nums">
            <span className="text-emerald-300">
              {prediction.home_team} · {summary.predictor.homePct}%
            </span>
            {summary.predictor.drawPct ? (
              <span className="text-white">
                Draw · {summary.predictor.drawPct}%
              </span>
            ) : null}
            <span className="text-sky-300">
              {summary.predictor.awayPct}% · {prediction.away_team}
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="bg-emerald-400"
              style={{ width: `${summary.predictor.homePct}%` }}
            />
            {summary.predictor.drawPct ? (
              <div
                className="bg-slate-500"
                style={{ width: `${summary.predictor.drawPct}%` }}
              />
            ) : null}
            <div
              className="bg-sky-400"
              style={{ width: `${summary.predictor.awayPct}%` }}
            />
          </div>
        </section>
      )}

      {standings && standings.length > 0 && (
        <section className="space-y-4" aria-labelledby="standings-heading">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
                League table
              </p>
              <h2
                id="standings-heading"
                className="mt-1 font-display text-xl font-bold text-white"
              >
                Team standings
              </h2>
            </div>
            <span className="text-xs text-white">Current season · ESPN</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-800/60 text-[11px] uppercase tracking-wider text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Team</th>
                  <th className="px-4 py-3 text-right font-semibold">W</th>
                  <th className="px-4 py-3 text-right font-semibold">L</th>
                  {standingsHaveDraws ? (
                    <th className="px-4 py-3 text-right font-semibold">D</th>
                  ) : null}
                  {standingsHaveTies ? (
                    <th className="px-4 py-3 text-right font-semibold">T</th>
                  ) : null}
                  {standingsHavePoints ? (
                    <th className="px-4 py-3 text-right font-semibold">PTS</th>
                  ) : null}
                  {standingsHavePct ? (
                    <th className="px-4 py-3 text-right font-semibold">PCT</th>
                  ) : null}
                  {standingsHaveGb ? (
                    <th className="px-4 py-3 text-right font-semibold">GB</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {standings.map((row) => {
                  const featured = [
                    prediction.home_team,
                    prediction.away_team,
                  ].some(
                    (name) => name.toLowerCase() === row.team.toLowerCase(),
                  );
                  return (
                    <tr
                      key={row.id}
                      className={featured ? "bg-emerald-400/5" : ""}
                    >
                      <td className="px-4 py-3 tabular-nums text-white">
                        {row.rank ?? "—"}
                      </td>
                      <th
                        scope="row"
                        className={`px-4 py-3 font-semibold ${featured ? "text-emerald-200" : "text-slate-200"}`}
                      >
                        {row.team}
                        {featured && (
                          <span className="ml-2 text-[10px] font-normal uppercase tracking-wider text-emerald-400">
                            Matchup
                          </span>
                        )}
                      </th>
                      <td className="px-4 py-3 text-right tabular-nums text-white">
                        {row.wins}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-white">
                        {row.losses}
                      </td>
                      {standingsHaveDraws ? (
                        <td className="px-4 py-3 text-right tabular-nums text-white">
                          {row.draws}
                        </td>
                      ) : null}
                      {standingsHaveTies ? (
                        <td className="px-4 py-3 text-right tabular-nums text-white">
                          {row.ties}
                        </td>
                      ) : null}
                      {standingsHavePoints ? (
                        <td className="px-4 py-3 text-right tabular-nums text-white">
                          {row.points}
                        </td>
                      ) : null}
                      {standingsHavePct ? (
                        <td className="px-4 py-3 text-right tabular-nums text-white">
                          <div className="flex items-center justify-end gap-2">
                            <span>{row.pct}</span>
                            {row.winPct !== null ? (
                              <span
                                className="h-2 w-20 overflow-hidden rounded-full bg-slate-800"
                                role="img"
                                aria-label={`${row.team}: ${row.winPct.toFixed(1)} percent wins`}
                              >
                                <span
                                  className="block h-full rounded-full bg-emerald-400"
                                  style={{ width: `${row.winPct}%` }}
                                />
                              </span>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                      {standingsHaveGb ? (
                        <td className="px-4 py-3 text-right tabular-nums text-white">
                          {row.gb}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Last 5 games */}
      {summary && summary.lastFive.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Last 5 games
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            {summary.lastFive.map((group) => (
              <div
                key={group.team}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="mb-3 flex items-center gap-2.5 border-b border-slate-800 pb-3">
                  {group.teamLogo ? (
                    <img
                      src={group.teamLogo}
                      alt=""
                      className="h-6 w-6 object-contain"
                      onError={hideBrokenImage}
                    />
                  ) : null}
                  <h3 className="text-sm font-bold text-white">{group.team}</h3>
                </div>
                <ul className="divide-y divide-slate-800/80 text-sm">
                  {group.games.map((game) => (
                    <li
                      key={game.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold ${formBadgeClass(game.result)}`}
                        >
                          {game.result || "—"}
                        </span>
                        <span className="shrink-0 text-xs text-white">
                          {game.atVs}
                        </span>
                        {game.opponentLogo ? (
                          <img
                            src={game.opponentLogo}
                            alt=""
                            className="h-4 w-4 shrink-0 object-contain"
                            onError={hideBrokenImage}
                          />
                        ) : null}
                        <span className="truncate text-slate-200">
                          {game.opponent}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="font-semibold text-white">
                          {game.score}
                        </span>
                        <span className="text-xs text-white">
                          {formatShortDate(game.date)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Injury report */}
      {summary && summary.injuries.length > 0 && (
        <section className="space-y-4">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-white">
            <ShieldAlert
              className="h-5 w-5 text-amber-300"
              aria-hidden="true"
            />
            Injury report
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            {summary.injuries.map((group) => (
              <div
                key={group.team}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <h3 className="mb-3 border-b border-slate-800 pb-2 text-sm font-bold text-white">
                  {group.team}
                </h3>
                <ul className="divide-y divide-slate-800/80 text-sm">
                  {group.injuries.map((item, idx) => (
                    <li
                      key={`${item.player}-${idx}`}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-100">
                          {item.player}
                        </p>
                        {item.detail ? (
                          <p className="mt-0.5 text-xs text-white">
                            {item.detail}
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${injuryBadgeClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Only a source update timestamp may be labelled as an update. */}
      {updatedAt ? (
        <p className="text-center text-xs text-white">
          Last updated {updatedAt}
        </p>
      ) : null}
    </div>
  );
}
