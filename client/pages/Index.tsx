import { useState, useEffect } from "react";
import {
  Calendar,
  AlertCircle,
  Loader,
  BarChart3,
  History,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Share2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import type { Prediction } from "@/components/predictions/PredictionCard";
import { PredictionDetailLink } from "@/components/predictions/PredictionDetailLink";
import { predictionLiveDetailPath } from "@/lib/prediction";
import { isMatchDetailPrediction } from "@/lib/predictionEligibility";
import { attachPredictionAssets } from "@/services/espnAssets";
import {
  espnOddsToPredictions,
  fetchEspnOdds,
  type EspnTransport,
} from "@/services/espnDirect";
import type { PredictionsFeedSource } from "@/services/supabaseFeeds";

const PREDICTIONS_CACHE_KEY = "scorepredicted:today-predictions:v2";
const PREDICTIONS_CACHE_TTL = 5 * 60 * 1000;
const ODDS_SPORT_OPTIONS = [
  { key: "all", label: "All sports" },
  { key: "soccer", label: "Soccer" },
  { key: "basketball", label: "Basketball" },
  { key: "football", label: "Football" },
  { key: "hockey", label: "Hockey" },
  { key: "baseball", label: "Baseball" },
  { key: "tennis", label: "Tennis" },
  { key: "mma", label: "MMA" },
] as const;
const FAQ_ITEMS = [
  {
    question: "How often are predictions updated?",
    answer:
      "The daily board is refreshed as new fixtures and match information become available. Check the kickoff, current price and latest team news before making a decision.",
  },
  {
    question: "Are these guaranteed bets?",
    answer:
      "No. Sports outcomes are uncertain. Our selections are information and analysis, not a guarantee of profit or a substitute for your own judgment.",
  },
  {
    question: "Where can I review previous picks?",
    answer:
      "Visit the prediction history and performance pages to review settled picks, results and the date range used for each summary.",
  },
];

function hideBrokenImage(e: React.SyntheticEvent<HTMLImageElement>) {
  // Missing/errored artwork falls back to the plain team/competition text.
  e.currentTarget.style.display = "none";
}

function readCachedPredictions(): {
  data: Prediction[];
  source: PredictionsFeedSource | null;
  oddsSource?: EspnTransport;
} | null {
  try {
    const saved = sessionStorage.getItem(PREDICTIONS_CACHE_KEY);
    if (!saved) return null;
    const cached = JSON.parse(saved) as {
      savedAt: number;
      data: Prediction[];
      source?: PredictionsFeedSource | null;
      oddsSource?: EspnTransport;
    };
    if (Date.now() - cached.savedAt >= PREDICTIONS_CACHE_TTL) return null;
    if (!Array.isArray(cached.data)) return null;
    const data = cached.data.filter(isMatchDetailPrediction);
    if (data.length === 0) return null;
    return {
      data,
      source: cached.source ?? null,
      oddsSource: cached.oddsSource,
    };
  } catch {
    return null;
  }
}

function cachePredictions(
  data: Prediction[],
  source: PredictionsFeedSource | null,
  oddsSource?: EspnTransport,
) {
  try {
    sessionStorage.setItem(
      PREDICTIONS_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data, source, oddsSource }),
    );
  } catch {
    // Storage can be disabled or full; the live API response still works.
  }
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function UpdatedAt({ iso }: { iso: string }) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <p className="mb-2 text-center text-[11px] text-white">
      Updated{" "}
      {date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
    </p>
  );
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

export default function Index() {
  useSEO({
    title: "Free Daily Football Predictions & Match Analysis | ScorePredicted",
    description:
      "Explore free daily football predictions, match analysis, live fixtures and historical results across competitions worldwide.",
    keywords:
      "football predictions, today's predictions, free predictions, today's fixtures, live matches, today football predictions, daily tips, football odds, match analysis, sports betting tips today, today's tips, nba today, nfl today, nba score, premier league, nfl scores",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/",
    faqItems: FAQ_ITEMS,
  });

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [boardMode, setBoardMode] = useState<"picks" | "odds">("picks");
  const [selectedSport, setSelectedSport] = useState<string>("all");
  const [feedSource, setFeedSource] = useState<PredictionsFeedSource | null>(
    null,
  );
  const [oddsTransport, setOddsTransport] = useState<EspnTransport | undefined>(
    undefined,
  );
  const [selectedPrediction, setSelectedPrediction] = useState<number | null>(
    null,
  );
  const [activeFilter, setActiveFilter] = useState<"all" | "live" | "upcoming">(
    "all",
  );
  const [sharedPredictionId, setSharedPredictionId] = useState<number | null>(
    null,
  );

  const sharePrediction = async (match: Prediction) => {
    const text = `${match.home_team} vs ${match.away_team}: ${getPredictionLabel(match.prediction)} on ScorePredicted`;
    const shareUrl = new URL(
      predictionLiveDetailPath(match),
      window.location.origin,
    ).toString();
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Match prediction",
          text,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${text} — ${shareUrl}`);
      }
      setSharedPredictionId(match.id);
      window.setTimeout(() => setSharedPredictionId(null), 1800);
    } catch {
      // Sharing can be cancelled by the user; no error state is needed.
    }
  };

  const visiblePredictions = predictions.filter((match) => {
    if (activeFilter === "all") return true;
    const status = match.status.toLowerCase();
    return activeFilter === "live"
      ? status.includes("live") || status.includes("playing")
      : !status.includes("live") &&
          !status.includes("playing") &&
          !match.is_expired;
  });

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    // Same ESPN enrichment as the prediction board: crests + league flag.
    // Fail-soft — any error leaves the plain-text card untouched.
    const applyEnrichment = (rows: Prediction[]) => {
      attachPredictionAssets(rows)
        .then((enriched) => {
          if (!cancelled) {
            setPredictions((prev) => (prev === rows ? enriched : prev));
          }
        })
        .catch(() => undefined);
    };

    if (boardMode === "picks") {
      const cached = readCachedPredictions();
      if (cached) {
        setPredictions(cached.data);
        setFeedSource(cached.source);
        setOddsTransport(cached.oddsSource);
        setLoading(false);
        if (cached.source !== "supabase-db" && cached.source !== "espn-odds") {
          applyEnrichment(cached.data);
        }
      }
    } else {
      setLoading(true);
    }

    const loadBoard = async () => {
      try {
        setError(null);
        if (boardMode === "odds") {
          const isAll = selectedSport === "all";
          const { payload, source } = await fetchEspnOdds({
            sports: [selectedSport],
            perLeague: isAll ? 4 : 6,
            days: isAll ? 3 : 4,
            limit: isAll ? 36 : 48,
            signal: controller.signal,
          });
          if (cancelled) return;
          if (
            payload.matches.length === 0 &&
            payload.warnings.some((w) => w.includes("ESPN scoreboard"))
          ) {
            setPredictions([]);
            setFeedSource("espn-odds");
            setOddsTransport(source);
            setError(
              "Could not reach ESPN odds right now. Please try again shortly.",
            );
            return;
          }
          setPredictions(espnOddsToPredictions(payload));
          setFeedSource("espn-odds");
          setOddsTransport(source);
          setActiveFilter("all");
          return;
        }

        // Daily picks are served from ESPN directly — the other prediction
        // endpoints were removed from this page because ESPN is reliable.
        const { payload, source: transport } = await fetchEspnOdds({
          sports: ["all"],
          perLeague: 4,
          days: 3,
          limit: 36,
          signal: controller.signal,
        });
        if (cancelled) return;
        if (
          payload.matches.length === 0 &&
          payload.warnings.some((w) => w.includes("ESPN scoreboard"))
        ) {
          setPredictions([]);
          setFeedSource("espn-odds");
          setOddsTransport(transport);
          setError(
            "Could not reach ESPN predictions right now. Please try again shortly.",
          );
          return;
        }
        const predictionsData = espnOddsToPredictions(payload);
        setPredictions(predictionsData);
        setFeedSource("espn-odds");
        setOddsTransport(transport);
        cachePredictions(predictionsData, "espn-odds", transport);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof DOMException && err.name === "AbortError"
            ? "The predictions service took too long to respond."
            : err instanceof Error
              ? err.message
              : "An error occurred while fetching predictions",
        );
        console.error("Error fetching predictions:", err);
      } finally {
        window.clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      }
    };

    loadBoard();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [boardMode, selectedSport]);

  const retryFetch = () => window.location.reload();

  return (
    <div className="w-full">
      {/* Main Content */}
      <div className="w-full">
        {/* Lightweight hero: useful content is visible immediately, without a heavy slider. */}
        <section
          className="relative mb-8 overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] via-[#0e1b2d] to-[#0b1220] p-6 shadow-2xl sm:p-10 lg:p-12"
          aria-labelledby="page-title"
        >
          <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> Updated daily
            </div>
            <h1
              id="page-title"
              className="font-display max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Find your next{" "}
              <span className="text-emerald-300">smart pick.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white sm:text-lg">
              Data-led football predictions, match context and live updates in
              one clear view. Explore today&apos;s fixtures and make decisions
              with better information.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#todays-picks"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300"
              >
                View today&apos;s picks <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to="/stats"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/40 px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-slate-400"
              >
                See our record{" "}
                <TrendingUp className="h-4 w-4 text-emerald-300" />
              </Link>
            </div>
          </div>
        </section>

        <section
          className="mb-8 grid gap-3 sm:grid-cols-3"
          aria-label="Site benefits"
        >
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <ShieldCheck className="mb-3 h-5 w-5 text-emerald-300" />
            <p className="text-sm font-semibold text-white">
              Transparent record
            </p>
            <p className="mt-1 text-xs text-white">
              See previous picks, not just wins.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <BarChart3 className="mb-3 h-5 w-5 text-sky-300" />
            <p className="text-sm font-semibold text-white">Useful context</p>
            <p className="mt-1 text-xs text-white">
              Compare markets and competition data.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <Calendar className="mb-3 h-5 w-5 text-amber-300" />
            <p className="text-sm font-semibold text-white">Fresh every day</p>
            <p className="mt-1 text-xs text-white">
              Fixtures and updates in your timezone.
            </p>
          </div>
        </section>

        <div
          id="todays-picks"
          className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              {boardMode === "odds" || feedSource === "espn-odds"
                ? "ESPN pre-match odds"
                : "Today's board"}
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {boardMode === "odds"
                ? "Pre-match odds board"
                : "Today's predictions"}
            </h2>
            <p className="mt-2 text-sm text-white">
              {feedSource === "espn-odds"
                ? `Live pre-match fixtures and decimal prices loaded from ESPN${oddsTransport === "api" ? " (via API)" : " (direct)"}.`
                : "Explore the latest picks across leagues and markets."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-xl border border-slate-700 bg-slate-900/80 p-1"
              role="group"
              aria-label="Board source"
            >
              <button
                type="button"
                onClick={() => setBoardMode("picks")}
                aria-pressed={boardMode === "picks"}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  boardMode === "picks"
                    ? "bg-emerald-400 text-slate-950"
                    : "text-white hover:text-white"
                }`}
              >
                Daily picks
              </button>
              <button
                type="button"
                onClick={() => setBoardMode("odds")}
                aria-pressed={boardMode === "odds"}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  boardMode === "odds"
                    ? "bg-emerald-400 text-slate-950"
                    : "text-white hover:text-white"
                }`}
              >
                ESPN odds
              </button>
            </div>
            <Link
              to="/past-predictions"
              className="inline-flex items-center gap-1 text-sm font-semibold text-white hover:text-emerald-300"
            >
              View history <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Sport selector when browsing keyless ESPN pre-match odds */}
        {(boardMode === "odds" || feedSource === "espn-odds") && (
          <div
            className="mb-5 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter odds by sport"
          >
            {ODDS_SPORT_OPTIONS.map((sport) => {
              const active =
                (boardMode === "odds" ? selectedSport : "all") === sport.key;
              return (
                <button
                  key={sport.key}
                  type="button"
                  onClick={() => {
                    setSelectedSport(sport.key);
                    setBoardMode("odds");
                  }}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-sky-400 text-slate-950"
                      : "border border-slate-700 bg-slate-900/60 text-white hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {sport.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <Loader className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
              <p className="text-white">Loading predictions...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-lg border border-red-900/50 bg-red-950/30 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-200">
                  Error Loading Predictions
                </h3>
                <p className="text-sm text-red-300 mt-1">{error}</p>
                <button
                  onClick={retryFetch}
                  className="text-sm font-medium text-red-400 hover:text-red-300 mt-2 underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick filters keep a long daily board easy to scan. */}
        {!loading && predictions.length > 0 && (
          <div
            className="mb-5 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter predictions"
          >
            {(["all", "live", "upcoming"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition-colors ${activeFilter === filter ? "bg-emerald-400 text-slate-950" : "border border-slate-700 bg-slate-900/60 text-white hover:border-slate-500 hover:text-white"}`}
                aria-pressed={activeFilter === filter}
              >
                {filter === "all"
                  ? `All picks (${predictions.length})`
                  : filter}
              </button>
            ))}
            <span className="ml-auto text-xs text-white">
              Showing {visiblePredictions.length} of {predictions.length}
            </span>
          </div>
        )}

        {/* Predictions Grid */}
        {!loading && visiblePredictions.length > 0 && (
          <div className="mb-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visiblePredictions.map((match) => (
              <div
                key={match.id}
                data-prediction-id={`api-${match.id}`}
                className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 transition-all duration-300 hover:border-emerald-400/40 hover:shadow-[0_12px_30px_rgba(16,185,129,0.08)]"
              >
                {/* Match Header */}
                <div className="p-6 pb-4 border-b border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-white uppercase tracking-wide">
                        {match.leagueFlag && (
                          <img
                            src={match.leagueFlag}
                            alt=""
                            className="h-3 w-4 shrink-0 rounded-[2px] object-cover"
                            onError={hideBrokenImage}
                          />
                        )}
                        {match.competition_name}
                      </span>
                      {(match.competition_cluster || match.season) && (
                        <p className="text-xs text-white mt-1">
                          {[match.competition_cluster, match.season]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-950/50 text-blue-300 text-xs font-medium">
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                      {match.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-200 mt-4">
                    <div className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
                      {match.homeLogo && (
                        <img
                          src={match.homeLogo}
                          alt=""
                          className="h-6 w-6 shrink-0 object-contain"
                          onError={hideBrokenImage}
                        />
                      )}
                      <span className="truncate">{match.home_team}</span>
                    </div>
                    <span className="shrink-0 px-2 text-xs whitespace-nowrap text-white">
                      {formatTime(match.start_date)}
                    </span>
                    <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-sm font-medium">
                      <span className="truncate">{match.away_team}</span>
                      {match.awayLogo && (
                        <img
                          src={match.awayLogo}
                          alt=""
                          className="h-6 w-6 shrink-0 object-contain"
                          onError={hideBrokenImage}
                        />
                      )}
                    </div>
                  </div>
                  {(match.homeRecord ||
                    match.awayRecord ||
                    match.homeForm ||
                    match.awayForm) && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white tabular-nums">
                      <span>
                        {[match.homeRecord, match.homeForm]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <span className="text-right">
                        {[match.awayForm, match.awayRecord]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Prediction Highlight */}
                <div className="px-6 py-4 bg-gradient-to-r from-primary/10 to-secondary/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block text-xs font-bold uppercase tracking-[0.12em] text-white">
                        {match.market === "espn_odds"
                          ? "Market favourite"
                          : "Our prediction"}
                      </span>
                      <span className="mt-1 block text-xs text-white">
                        {match.market === "espn_odds"
                          ? [
                              "ESPN odds",
                              match.overUnder != null
                                ? `O/U ${match.overUnder}`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" • ")
                          : match.market || "Match market"}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-slate-950">
                      <span className="h-2 w-2 rounded-full bg-slate-950" />
                      {getPredictionLabel(match.prediction)}
                    </span>
                  </div>
                </div>

                {/* Odds Preview / Expanded */}
                {selectedPrediction === match.id && (
                  <div className="px-6 py-4 bg-slate-700/50 border-t border-slate-700 animate-in fade-in duration-200">
                    <h4 className="text-sm font-semibold text-slate-200 mb-3">
                      Available Odds
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(match.odds).map(([market, odd]) => (
                        <div
                          key={market}
                          className="bg-slate-800 p-2 rounded border border-slate-600 text-center hover:border-primary/50 transition-colors"
                        >
                          <div className="text-xs font-semibold text-white">
                            {market}
                          </div>
                          <div className="text-sm font-bold text-primary mt-1">
                            {odd.toFixed(2)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="border-t border-slate-800 bg-slate-950/40 px-6 py-3">
                  <UpdatedAt iso={match.last_update_at} />
                  <PredictionDetailLink
                    prediction={match}
                    className="mb-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:border-emerald-300 hover:text-emerald-200"
                  >
                    View match details
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </PredictionDetailLink>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPrediction(
                          selectedPrediction === match.id ? null : match.id,
                        )
                      }
                      className="flex-1 rounded-lg py-1 text-sm font-semibold text-primary transition-colors hover:text-secondary"
                      aria-expanded={selectedPrediction === match.id}
                    >
                      {selectedPrediction === match.id
                        ? "Hide odds"
                        : "View full odds"}
                    </button>
                    <button
                      type="button"
                      onClick={() => sharePrediction(match)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-800 hover:text-white"
                      aria-label={`Share ${match.home_team} versus ${match.away_team}`}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {sharedPredictionId === match.id ? "Copied" : "Share"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading &&
          predictions.length > 0 &&
          visiblePredictions.length === 0 && (
            <div className="mb-12 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-12 text-center">
              <p className="font-semibold text-white">
                No {activeFilter} matches right now
              </p>
              <p className="mt-2 text-sm text-white">
                Try another filter or check back when more fixtures are
                available.
              </p>
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className="mt-5 text-sm font-bold text-emerald-300 hover:text-emerald-200"
              >
                Show all picks
              </button>
            </div>
          )}

        {/* Empty State */}
        {!loading && predictions.length === 0 && !error && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-white mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              No Predictions Available
            </h3>
            <p className="text-white mb-6">
              Check back later for today's matches
            </p>
            <button
              onClick={retryFetch}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Refresh
            </button>
          </div>
        )}
        {/* Helpful, indexable content that also answers common visitor questions. */}
        <section
          className="mt-14 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]"
          aria-labelledby="methodology-title"
        >
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-6 sm:p-8">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              Our approach
            </p>
            <h2
              id="methodology-title"
              className="font-display text-2xl font-bold tracking-tight text-white"
            >
              Predictions with context, not promises.
            </h2>
            <p className="mt-4 text-sm leading-7 text-white">
              We combine match data, competition context and available market
              information to present a clear starting point for your own
              research.
            </p>
            <div className="mt-6 space-y-3 text-sm text-white">
              <p className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                Every pick is time-stamped and added to our history.
              </p>
              <p className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                Past results remain visible so performance can be reviewed.
              </p>
              <p className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                No selection is guaranteed. Bet only what you can afford to
                lose.
              </p>
            </div>
            <Link
              to="/about"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-emerald-300 hover:text-emerald-200"
            >
              Read our methodology <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-white">
              Good to know
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Frequently asked questions
            </h2>
            <div className="mt-5 divide-y divide-slate-800">
              <details className="group py-4" open>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white">
                  How often are predictions updated?
                  <span className="text-xl font-normal text-emerald-300 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-white">
                  The daily board is refreshed as new fixtures and match
                  information become available. Always check the last updated
                  time before using a pick.
                </p>
              </details>
              <details className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white">
                  Are these guaranteed bets?
                  <span className="text-xl font-normal text-emerald-300 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-white">
                  No. Sports outcomes are uncertain. Our selections are
                  information and analysis, not a guarantee of profit or a
                  substitute for your own judgment.
                </p>
              </details>
              <details className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white">
                  Where can I review previous picks?
                  <span className="text-xl font-normal text-emerald-300 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-white">
                  Visit the prediction history and performance pages to review
                  settled picks, results and the date range used for each
                  summary.
                </p>
              </details>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <Link to="/" className="hover:text-primary transition-colors">
                    Predictions
                  </Link>
                </li>
                <li>
                  <Link
                    to="/stats"
                    className="hover:text-primary transition-colors"
                  >
                    Analytics
                  </Link>
                </li>
                <li>
                  <Link
                    to="/betting-guides"
                    className="hover:text-primary transition-colors"
                  >
                    Betting Guides
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <Link
                    to="/about"
                    className="hover:text-primary transition-colors"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-primary transition-colors"
                  >
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <Link
                    to="/privacy"
                    className="hover:text-primary transition-colors"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="hover:text-primary transition-colors"
                  >
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Follow</h4>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <Link
                    to="/news"
                    className="hover:text-primary transition-colors"
                  >
                    Match news
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-primary transition-colors"
                  >
                    Join the community
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8">
            <div className="text-center text-sm text-white space-y-2">
              <p>© 2026 Daily Free Predictions. All rights reserved.</p>
              <p>18+ Gamble Responsibly.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
