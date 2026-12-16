import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Loader,
  AlertCircle,
  Zap,
  Globe,
  TrendingUp,
  Clock,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { LiveScoreWidget } from "@/components/LiveScoreWidget";
import {
  fetchEspnBasketballMatches,
  type EspnTransport,
  type LiveFeedMatch,
} from "@/services/espnDirect";
import { fetchLiveMatchesFeed } from "@/services/supabaseFeeds";

type SportFilter = "all" | "football" | "basketball";
type StatusFilter = "all" | "inprogress" | "finished";

const STATUS_ORDER: Record<string, number> = {
  inprogress: 0,
  notstarted: 1,
  postponed: 2,
  cancelled: 3,
  finished: 4,
};

function hideBrokenLogo(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = "none";
}

function normalizeMatch(match: LiveFeedMatch, defaultSport: "football" | "basketball"): LiveFeedMatch {
  return {
    ...match,
    sport: match.sport ?? defaultSport,
  };
}

export default function LiveScores() {
  useSEO({
    title: "Live Scores - ScorePredicted | Real-Time Football & Basketball Updates",
    description:
      "Watch live football and basketball scores and match updates. Real-time data from matches happening now across top leagues.",
    keywords:
      "live scores, live football, live basketball, NBA live scores, match updates, live results",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/live",
  });

  const [matches, setMatches] = useState<LiveFeedMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partialWarning, setPartialWarning] = useState<string | null>(null);
  const [basketballTransport, setBasketballTransport] = useState<EspnTransport | null>(null);
  const [sportFilter, setSportFilter] = useState<SportFilter>("all");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedLeague, setSelectedLeague] = useState<string>("");
  const hasLoadedRef = useRef(false);
  const activeControllerRef = useRef<AbortController | null>(null);

  const fetchLiveMatches = useCallback(async (isInitial = false) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    if (isInitial || !hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    setPartialWarning(null);

    try {
      const [footballResult, basketballResult] = await Promise.allSettled([
        fetchLiveMatchesFeed(controller.signal),
        fetchEspnBasketballMatches(controller.signal),
      ]);
      if (controller.signal.aborted) return;

      const footballMatches =
        footballResult.status === "fulfilled" && Array.isArray(footballResult.value)
          ? footballResult.value.map((m) => normalizeMatch(m, "football"))
          : [];
      const basketballMatches =
        basketballResult.status === "fulfilled"
          ? basketballResult.value.matches.map((m) => normalizeMatch(m, "basketball"))
          : [];

      if (basketballResult.status === "fulfilled") {
        setBasketballTransport(basketballResult.value.source);
      }

      const footballFailed = footballResult.status === "rejected";
      const basketballFailed = basketballResult.status === "rejected";

      if (footballFailed && basketballFailed) {
        const fbMsg =
          footballResult.reason instanceof Error
            ? footballResult.reason.message
            : "Football feed unavailable";
        const bbMsg =
          basketballResult.reason instanceof Error
            ? basketballResult.reason.message
            : "Basketball feed unavailable";
        setError(`${fbMsg}. ${bbMsg}.`);
        return;
      }

      if (footballFailed) {
        setPartialWarning(
          "Football scores are temporarily unavailable — showing live ESPN basketball.",
        );
      } else if (basketballFailed) {
        setPartialWarning("Basketball scores are temporarily unavailable.");
      }

      const combined = [...footballMatches, ...basketballMatches].sort((a, b) => {
        const rankDiff =
          (STATUS_ORDER[a.status.type] ?? 5) - (STATUS_ORDER[b.status.type] ?? 5);
        if (rankDiff !== 0) return rankDiff;
        return (a.startTimestamp ?? 0) - (b.startTimestamp ?? 0);
      });

      setMatches(combined);
      hasLoadedRef.current = true;
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to fetch live matches",
      );
      console.error("Error fetching live matches:", err);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchLiveMatches(true);
    const interval = setInterval(() => {
      void fetchLiveMatches(false);
    }, 30000);
    return () => {
      clearInterval(interval);
      activeControllerRef.current?.abort();
    };
  }, [fetchLiveMatches]);

  const footballCount = useMemo(
    () => matches.filter((m) => (m.sport ?? "football") === "football").length,
    [matches],
  );
  const basketballCount = useMemo(
    () => matches.filter((m) => m.sport === "basketball").length,
    [matches],
  );

  const sportMatches = useMemo(() => {
    if (sportFilter === "all") return matches;
    return matches.filter((m) => (m.sport ?? "football") === sportFilter);
  }, [matches, sportFilter]);

  const leagues = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of sportMatches) {
      const name = (m.tournament?.name || "").trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 12);
  }, [sportMatches]);

  useEffect(() => {
    if (selectedLeague && !leagues.some((l) => l.name === selectedLeague)) {
      setSelectedLeague("");
    }
  }, [leagues, selectedLeague]);

  const inProgress = sportMatches.filter(
    (m) => m.status.type === "inprogress",
  ).length;
  const finished = sportMatches.filter(
    (m) => m.status.type === "finished",
  ).length;

  const filtered = sportMatches.filter((m) => {
    if (selectedLeague && (m.tournament?.name || "").trim() !== selectedLeague) {
      return false;
    }
    if (filter === "inprogress") return m.status.type === "inprogress";
    if (filter === "finished") return m.status.type === "finished";
    return true;
  });

  const getStatusColor = (status: LiveFeedMatch["status"]): string => {
    const desc = status.description.toLowerCase();
    if (desc.includes("halftime")) {
      return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
    }
    if (
      status.type === "inprogress" ||
      desc.includes("1st half") ||
      desc.includes("2nd half")
    ) {
      return "bg-green-500/20 text-green-300 border-green-500/30";
    }
    if (status.type === "finished") {
      return "bg-slate-500/20 text-slate-300 border-slate-500/30";
    }
    return "bg-sky-500/15 text-sky-300 border-sky-500/30";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section
          className="mb-10 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="live-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            Live match centre
          </p>
          <h1
            id="live-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Live scores
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            Follow current football and basketball scores and match states
            across competitions. Basketball feeds come directly from ESPN
            {basketballTransport === "api" ? " (via API)" : ""}.
          </p>
        </section>

        {/* Live Score Widget (football only) */}
        {sportFilter !== "basketball" && <LiveScoreWidget />}

        {/* Partial feed notice */}
        {partialWarning && !loading && !error && (
          <div className="p-3 rounded-lg border border-amber-600/40 bg-amber-950/30 mb-6 flex items-center gap-2 text-sm text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{partialWarning}</span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader className="w-8 h-8 text-green-400 animate-spin mr-3" />
            <p className="text-slate-400">Fetching live matches…</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="p-4 rounded-lg border border-red-700/50 bg-red-900/20 mb-8 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-300">
                Error loading live matches
              </p>
              <p className="text-sm text-red-400/70 mt-1">{error}</p>
              <button
                onClick={() => void fetchLiveMatches(true)}
                className="text-sm text-red-400 underline mt-2"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {!loading && !error && matches.length > 0 && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Total
                  </span>
                </div>
                <div className="text-3xl font-bold text-white">
                  {sportMatches.length}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {sportFilter === "all"
                    ? "All matches"
                    : `${sportFilter[0].toUpperCase()}${sportFilter.slice(1)} matches`}
                </p>
              </div>

              <div className="bg-green-900/20 border border-green-700/50 rounded-xl p-5 hover:border-green-500 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-green-400 uppercase tracking-wide">
                    Live Now
                  </span>
                </div>
                <div className="text-3xl font-bold text-green-300">
                  {inProgress}
                </div>
                <p className="text-xs text-green-400/70 mt-1">In progress</p>
              </div>

              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Finished
                  </span>
                </div>
                <div className="text-3xl font-bold text-slate-300">
                  {finished}
                </div>
                <p className="text-xs text-slate-400 mt-1">Completed</p>
              </div>

              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Status
                  </span>
                </div>
                <div className="text-3xl font-bold text-white">
                  {inProgress > 0 ? "LIVE" : "WAITING"}
                </div>
                <p className="text-xs text-slate-400 mt-1">Updates every 30s</p>
              </div>
            </div>

            {/* Sport & Status Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div
                className="inline-flex flex-wrap gap-2"
                role="group"
                aria-label="Filter by sport"
              >
                {(
                  [
                    { key: "all", label: `All sports (${matches.length})` },
                    { key: "football", label: `Football (${footballCount})` },
                    { key: "basketball", label: `Basketball (${basketballCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSportFilter(tab.key)}
                    aria-pressed={sportFilter === tab.key}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      sportFilter === tab.key
                        ? "bg-sky-400 text-slate-950 shadow-sm"
                        : "bg-slate-800 border border-slate-700 text-slate-300 hover:border-sky-400/50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Filter by match status"
              >
                {(["all", "inprogress", "finished"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                      filter === f
                        ? "bg-green-400 text-slate-900 shadow-sm"
                        : "bg-slate-800 border border-slate-700 text-slate-300 hover:border-green-400/50"
                    }`}
                  >
                    {f === "all"
                      ? `All (${sportMatches.length})`
                      : f === "inprogress"
                        ? `Live (${inProgress})`
                        : `Finished (${finished})`}
                  </button>
                ))}
              </div>
            </div>

            {leagues.length > 1 && (
              <div
                className="flex flex-wrap gap-2 mb-6"
                role="group"
                aria-label="Filter by league"
              >
                <button
                  type="button"
                  onClick={() => setSelectedLeague("")}
                  aria-pressed={!selectedLeague}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    !selectedLeague
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-slate-900 border border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  All leagues ({sportMatches.length})
                </button>
                {leagues.map(({ name, count }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() =>
                      setSelectedLeague(selectedLeague === name ? "" : name)
                    }
                    aria-pressed={selectedLeague === name}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      selectedLeague === name
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-900 border border-slate-700 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {name} ({count})
                  </button>
                ))}
              </div>
            )}

            {/* Match Cards */}
            <div className="space-y-3">
              {filtered.map((match) => (
                <div
                  key={match.id}
                  data-sport={match.sport ?? "football"}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors"
                >
                  {/* Top row: League info and status */}
                  <div className="flex items-start justify-between mb-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">
                        {match.tournament.logo ? (
                          <img
                            src={match.tournament.logo}
                            alt=""
                            loading="lazy"
                            className="w-4 h-4 object-contain shrink-0"
                            onError={hideBrokenLogo}
                          />
                        ) : (
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {match.tournament.category?.country?.name ||
                            (match.sport === "basketball"
                              ? "Basketball"
                              : "International")}{" "}
                          · {match.tournament.name}
                        </span>
                        {match.sport === "basketball" && (
                          <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shrink-0">
                            Basketball
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 ${getStatusColor(match.status)}`}
                    >
                      {match.status.description}
                    </div>
                  </div>

                  {/* Match Score */}
                  <div className="flex items-center justify-between gap-4 mb-4">
                    {/* Home Team */}
                    <div className="flex-1 text-center min-w-0">
                      {match.homeTeam.logo && (
                        <img
                          src={match.homeTeam.logo}
                          alt=""
                          loading="lazy"
                          className="w-10 h-10 object-contain mx-auto mb-2"
                          onError={hideBrokenLogo}
                        />
                      )}
                      <p className="text-base font-bold text-white mb-2 truncate">
                        {match.homeTeam.name}
                      </p>
                      <div
                        className="inline-block px-4 py-2 rounded-lg mb-2"
                        style={{
                          backgroundColor: match.homeTeam.teamColors?.primary
                            ? `${match.homeTeam.teamColors.primary}20`
                            : "rgba(51, 51, 51, 0.2)",
                        }}
                      >
                        <p className="text-4xl font-bold text-white tabular-nums">
                          {match.homeScore.display}
                        </p>
                      </div>
                    </div>

                    {/* VS */}
                    <div className="text-slate-500 font-semibold text-sm">
                      VS
                    </div>

                    {/* Away Team */}
                    <div className="flex-1 text-center min-w-0">
                      {match.awayTeam.logo && (
                        <img
                          src={match.awayTeam.logo}
                          alt=""
                          loading="lazy"
                          className="w-10 h-10 object-contain mx-auto mb-2"
                          onError={hideBrokenLogo}
                        />
                      )}
                      <p className="text-base font-bold text-white mb-2 truncate">
                        {match.awayTeam.name}
                      </p>
                      <div
                        className="inline-block px-4 py-2 rounded-lg mb-2"
                        style={{
                          backgroundColor: match.awayTeam.teamColors?.primary
                            ? `${match.awayTeam.teamColors.primary}20`
                            : "rgba(51, 51, 51, 0.2)",
                        }}
                      >
                        <p className="text-4xl font-bold text-white tabular-nums">
                          {match.awayScore.display}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Period breakdown (quarters/halves/OT for basketball, halves for football) */}
                  {match.periods && match.periods.length > 0 ? (
                    <div className="border-t border-slate-700 pt-3 flex flex-wrap justify-around gap-3 text-xs text-slate-400">
                      {match.periods.map((period) => (
                        <div key={period.label} className="text-center">
                          <p className="text-slate-500 mb-1">{period.label}</p>
                          <p className="font-semibold text-white tabular-nums">
                            {period.home} - {period.away}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    (match.homeScore.period1 !== undefined ||
                      match.homeScore.period2 !== undefined) && (
                      <div className="border-t border-slate-700 pt-3 flex justify-around text-xs text-slate-400">
                        <div>
                          <p className="text-slate-500 mb-1">1st Half</p>
                          <p className="font-semibold text-white">
                            {match.homeScore.period1 ?? 0} -{" "}
                            {match.awayScore.period1 ?? 0}
                          </p>
                        </div>
                        {match.homeScore.period2 !== undefined && (
                          <div>
                            <p className="text-slate-500 mb-1">2nd Half</p>
                            <p className="font-semibold text-white">
                              {match.homeScore.period2 ?? 0} -{" "}
                              {match.awayScore.period2 ?? 0}
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-16">
                <Zap className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-300 mb-2">
                  No matching{" "}
                  {sportFilter === "all" ? "" : `${sportFilter} `}
                  {filter === "all" ? "matches" : `${filter} matches`}
                </h3>
                <button
                  onClick={() => {
                    setFilter("all");
                    setSelectedLeague("");
                  }}
                  className="px-4 py-2 bg-green-400 text-slate-900 rounded-lg text-sm mt-2 font-semibold hover:bg-green-300 transition-colors"
                >
                  View All
                </button>
              </div>
            )}
          </>
        )}

        {!loading && !error && matches.length === 0 && (
          <div className="text-center py-16">
            <Zap className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="font-semibold text-slate-300 mb-2">
              No live matches available
            </h3>
            <p className="text-slate-500 text-sm mb-4">
              Check back soon for upcoming matches
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link
                    to="/"
                    className="hover:text-green-400 transition-colors"
                  >
                    Results
                  </Link>
                </li>
                <li>
                  <Link
                    to="/"
                    className="hover:text-green-400 transition-colors"
                  >
                    Today's Picks
                  </Link>
                </li>
                <li>
                  <Link
                    to="/stats"
                    className="hover:text-green-400 transition-colors"
                  >
                    Stats
                  </Link>
                </li>
                <li>
                  <Link
                    to="/betting-guides"
                    className="hover:text-green-400 transition-colors"
                  >
                    Betting Guides
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link
                    to="/about"
                    className="hover:text-green-400 transition-colors"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-green-400 transition-colors"
                  >
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link
                    to="/privacy"
                    className="hover:text-green-400 transition-colors"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="hover:text-green-400 transition-colors"
                  >
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Follow</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a
                    href="/news"
                    className="hover:text-green-400 transition-colors"
                  >
                    Twitter
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    className="hover:text-green-400 transition-colors"
                  >
                    Discord
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8">
            <div className="text-center text-sm text-slate-400 space-y-2">
              <p>© 2026 Daily Free Predictions. All rights reserved.</p>
              <p>18+ Gamble Responsibly.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
