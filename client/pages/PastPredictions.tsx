import { useState, useEffect, useMemo } from "react";
import {
  TrendingUp,
  AlertCircle,
  Loader,
  History,
  CheckCircle2,
  XCircle,
  TrendingDown,
  Globe,
  Calendar,
  Target,
  DollarSign,
  Search,
  ChevronDown,
  ChevronUp,
  Trophy,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  fetchSupabaseBetigoloHistory,
  fetchSupabaseHistory,
} from "@/services/supabaseHistory";
import { fetchJsonWithTimeout } from "@/services/supabaseClient";

export interface HistoryMatch {
  match_dat: string;
  sport: string;
  country: string;
  league: string;
  home_team: string;
  away_team: string;
  tip: string;
  fair_odd: number;
  tip_odd: number;
  result: string;
  tip_successful: boolean | string | number;
  tip_profit: number;
  /** Supabase rows: status === "pending" (unsettled). Absent on legacy rows. */
  pending?: boolean;
}

type FilterStatus = "all" | "won" | "lost";

const PAGE_SIZE = 50;

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString([], {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatTime(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function PastPredictions() {
  useSEO({
    title: "Prediction History - ScorePredicted | Past Football Tips & Results",
    description:
      "Browse the complete history of football predictions with match details, odds, and outcomes. Filter by won, lost, or pending predictions.",
    keywords:
      "past predictions, football tips history, previous predictions, betting history, prediction archive",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/past-predictions",
  });

  const [matches, setMatches] = useState<HistoryMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      // Primary source: Supabase public.predictions (read-only, anon role).
      // Fallback: Supabase rapidapi Edge Function, then legacy `/api/betigolo-history`.
      let data: HistoryMatch[];
      try {
        data = await fetchSupabaseHistory();
      } catch (supabaseErr) {
        const supabaseMsg =
          supabaseErr instanceof Error
            ? supabaseErr.message
            : "Supabase request failed";
        console.warn(
          "[history] Supabase unavailable, falling back to legacy feed:",
          supabaseErr,
        );
        try {
          data = await fetchSupabaseBetigoloHistory();
        } catch {
          try {
            const legacy = await fetchJsonWithTimeout<unknown>(
              "/api/betigolo-history",
              {
                headers: { Accept: "application/json" },
                label: "History API",
              },
            );
            if (!Array.isArray(legacy)) {
              throw new Error("History API: unexpected payload");
            }
            data = legacy as HistoryMatch[];
          } catch (fallbackErr) {
            const fallbackMsg =
              fallbackErr instanceof Error ? fallbackErr.message : "";
            throw new Error(
              fallbackMsg
                ? `${supabaseMsg} (fallback failed: ${fallbackMsg})`
                : supabaseMsg,
            );
          }
        }
      }
      const sorted = [...data].sort(
        (a, b) =>
          new Date(b.match_dat).getTime() - new Date(a.match_dat).getTime(),
      );
      setMatches(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
    setExpanded(null);
  }, [filter, search, leagueFilter, countryFilter]);

  const leagues = useMemo(() => {
    const set = new Set(matches.map((m) => m.league));
    // Supabase rows carry no league — omit empty labels from the dropdown.
    return ["all", ...Array.from(set).filter(Boolean).sort()];
  }, [matches]);

  const countries = useMemo(() => {
    const set = new Set(matches.map((m) => m.country));
    return ["all", ...Array.from(set).filter(Boolean).sort()];
  }, [matches]);

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      // Ensure tip_successful is properly evaluated as boolean
      const isWon =
        m.tip_successful === true ||
        m.tip_successful === "true" ||
        m.tip_successful === 1;
      const isPending = m.pending === true;
      if (filter === "won" && !isWon) return false;
      if (filter === "lost" && (isWon || isPending)) return false;
      if (leagueFilter !== "all" && m.league !== leagueFilter) return false;
      if (countryFilter !== "all" && m.country !== countryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.home_team.toLowerCase().includes(q) ||
          m.away_team.toLowerCase().includes(q) ||
          m.league.toLowerCase().includes(q) ||
          m.country.toLowerCase().includes(q) ||
          m.tip.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matches, filter, leagueFilter, countryFilter, search]);

  const paginated = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = paginated.length < filtered.length;

  const won = matches.filter((m) => m.tip_successful).length;
  const lost = matches.filter((m) => !m.tip_successful && m.pending !== true)
    .length;
  const winRate =
    won + lost > 0 ? ((won / (won + lost)) * 100).toFixed(1) : "0";
  const totalProfit = matches.reduce((s, m) => s + (m.tip_profit ?? 0), 0);
  const totalStaked = matches.length;
  const roi =
    totalStaked > 0 ? ((totalProfit / totalStaked) * 100).toFixed(1) : "0";

  // Calculate current streak
  const getCurrentStreak = () => {
    let streak = 0;
    let streakType = "none";
    for (const match of matches) {
      if (match.pending === true) continue;
      const matchWon =
        match.tip_successful === true ||
        match.tip_successful === "true" ||
        match.tip_successful === 1;
      if (streak === 0) {
        streakType = matchWon ? "won" : "lost";
        streak = 1;
      } else if (
        (matchWon && streakType === "won") ||
        (!matchWon && streakType === "lost")
      ) {
        streak++;
      } else {
        break;
      }
    }
    return { streak, type: streakType };
  };
  const currentStreak = getCurrentStreak();

  // Per-league stats
  const leagueStats = matches.reduce(
    (acc, m) => {
      if (!acc[m.league]) {
        acc[m.league] = { won: 0, total: 0 };
      }
      acc[m.league].total++;
      const isWon =
        m.tip_successful === true ||
        m.tip_successful === "true" ||
        m.tip_successful === 1;
      if (isWon) acc[m.league].won++;
      return acc;
    },
    {} as Record<string, { won: number; total: number }>,
  );

  return (
    <div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section
          className="mb-10 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="page-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            Historical performance
          </p>
          <h1
            id="page-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Prediction history
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            Search settled picks, filter results and review the full record of
            published predictions.
          </p>
        </section>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader className="w-8 h-8 text-primary animate-spin mr-3" />
            <p className="text-slate-400">Loading history…</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="p-4 rounded-lg border border-red-200 bg-red-50 mb-8 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900">
                Error loading history
              </p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
              <button
                onClick={fetchHistory}
                className="text-sm text-red-600 underline mt-2"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {!loading && !error && matches.length === 0 && (
          <div className="text-center py-16">
            <History className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="font-semibold text-white mb-2">
              No prediction history yet
            </h3>
            <p className="text-slate-400 text-sm mb-4">
              Published predictions will appear here once they are added to
              Supabase.
            </p>
            <button
              onClick={fetchHistory}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm"
            >
              Refresh
            </button>
          </div>
        )}

        {!loading && !error && matches.length > 0 && (
          <>
            {/* Stats row - Top */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div
                className="bg-blue-600 border border-blue-500 rounded-xl p-5"
                style={{
                  boxShadow: "1px 1px 3px 0 rgba(250, 8, 151, 1)",
                  textShadow: "1px 1px 3px rgba(78, 8, 148, 1)",
                  color: "rgba(241, 241, 233, 0.97)",
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-white" />
                  <span className="text-xs font-medium text-white uppercase tracking-wide">
                    Total
                  </span>
                </div>
                <div className="text-3xl font-bold text-white">
                  {matches.length.toLocaleString()}
                </div>
                <p className="text-xs text-white mt-1">All predictions</p>
              </div>

              <div
                className="bg-green-50 border border-green-200 rounded-xl p-5"
                style={{ boxShadow: "1px 1px 3px 0 rgba(12, 242, 89, 1)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span className="text-xs font-medium text-green-600 uppercase tracking-wide">
                    Won
                  </span>
                </div>
                <div className="text-3xl font-bold text-green-900">{won}</div>
                <p className="text-xs text-green-600 mt-1">
                  {winRate}% win rate
                </p>
              </div>

              <div
                className="bg-red-50 border border-red-200 rounded-xl p-5"
                style={{
                  boxShadow: "1px 1px 3px 0 rgba(240, 9, 69, 1)",
                  opacity: 1,
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-xs font-medium text-red-500 uppercase tracking-wide">
                    Lost
                  </span>
                </div>
                <div className="text-3xl font-bold text-red-900">{lost}</div>
                <p className="text-xs text-red-500 mt-1">Failed tips</p>
              </div>

              <div
                className={`${totalProfit >= 0 ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"} border rounded-xl p-5`}
                style={{ boxShadow: "1px 1px 3px 0 rgba(16, 232, 34, 1)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign
                    className={`w-4 h-4 ${totalProfit >= 0 ? "text-emerald-600" : "text-red-500"}`}
                  />
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${totalProfit >= 0 ? "text-emerald-600" : "text-red-500"}`}
                  >
                    Profit
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${totalProfit >= 0 ? "text-emerald-900" : "text-red-900"}`}
                >
                  {totalProfit >= 0 ? "+" : ""}
                  {totalProfit.toFixed(1)}u
                </div>
                <p
                  className={`text-xs mt-1 ${totalProfit >= 0 ? "text-emerald-600" : "text-red-500"}`}
                >
                  Total units
                </p>
              </div>
            </div>

            {/* Stats row - Bottom */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
              <div
                className={`${parseFloat(roi) >= 0 ? "bg-blue-50 border-blue-200" : "bg-red-50 border-red-200"} border rounded-xl p-5`}
                style={{ boxShadow: "1px 1px 3px 0 rgba(255, 255, 255, 0.98)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp
                    className={`w-4 h-4 ${parseFloat(roi) >= 0 ? "text-blue-600" : "text-red-500"}`}
                  />
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${parseFloat(roi) >= 0 ? "text-blue-600" : "text-red-500"}`}
                  >
                    ROI
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${parseFloat(roi) >= 0 ? "text-blue-900" : "text-red-900"}`}
                >
                  {parseFloat(roi) >= 0 ? "+" : ""}
                  {roi}%
                </div>
                <p
                  className={`text-xs mt-1 ${parseFloat(roi) >= 0 ? "text-blue-600" : "text-red-500"}`}
                >
                  Return on investment
                </p>
              </div>

              <div
                className={`${currentStreak.type === "won" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"} border rounded-xl p-5`}
                style={{ boxShadow: "1px 1px 3px 0 rgba(20, 244, 6, 1)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp
                    className={`w-4 h-4 ${currentStreak.type === "won" ? "text-green-600" : "text-red-500"}`}
                  />
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${currentStreak.type === "won" ? "text-green-600" : "text-red-500"}`}
                  >
                    Streak
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${currentStreak.type === "won" ? "text-green-900" : "text-red-900"}`}
                >
                  {currentStreak.streak}{" "}
                  {currentStreak.type === "won" ? "W" : "L"}
                </div>
                <p
                  className={`text-xs mt-1 ${currentStreak.type === "won" ? "text-green-600" : "text-red-500"}`}
                >
                  Current streak
                </p>
              </div>

              <div
                className="bg-purple-50 border border-purple-200 rounded-xl p-5"
                style={{ boxShadow: "1px 1px 3px 0 rgba(131, 7, 242, 1)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-medium text-purple-600 uppercase tracking-wide">
                    Avg Odds
                  </span>
                </div>
                <div className="text-3xl font-bold text-purple-900">
                  {(
                    matches.reduce((s, m) => s + (m.tip_odd ?? 0), 0) /
                    matches.length
                  ).toFixed(2)}
                </div>
                <p className="text-xs text-purple-600 mt-1">
                  Average odds offered
                </p>
              </div>
            </div>

            {/* Filters bar */}
            <div
              className="bg-white border border-slate-200 rounded-xl p-4 mb-6 space-y-3"
              style={{ boxShadow: "1px 1px 3px 0 rgba(255, 13, 13, 1)" }}
            >
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search team, league, country or tip…"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {/* Result filters */}
                {(["all", "won", "lost"] as FilterStatus[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
                      filter === f
                        ? "bg-primary text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {f === "all"
                      ? `All (${matches.length})`
                      : f === "won"
                        ? `Won (${won})`
                        : `Lost (${lost})`}
                  </button>
                ))}

                {/* Country dropdown */}
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary max-w-[220px]"
                >
                  <option value="all">All Countries</option>
                  {countries.slice(1).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {/* League dropdown */}
                <select
                  value={leagueFilter}
                  onChange={(e) => setLeagueFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary max-w-[220px]"
                >
                  <option value="all">All Leagues</option>
                  {leagues.slice(1).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              {(search ||
                leagueFilter !== "all" ||
                countryFilter !== "all" ||
                filter !== "all") && (
                <p className="text-xs text-slate-500">
                  Showing {filtered.length.toLocaleString()} of{" "}
                  {matches.length.toLocaleString()} predictions
                  <button
                    onClick={() => {
                      setSearch("");
                      setLeagueFilter("all");
                      setCountryFilter("all");
                      setFilter("all");
                    }}
                    className="ml-2 text-primary underline"
                  >
                    Clear filters
                  </button>
                </p>
              )}
            </div>

            {/* Match list */}
            <div className="space-y-3">
              {paginated.map((match, idx) => {
                const isWon =
                  match.tip_successful === true ||
                  match.tip_successful === "true" ||
                  match.tip_successful === 1;
                const isPending = match.pending === true;

                return (
                  <div
                    key={idx}
                    className={`cursor-pointer rounded-xl border overflow-hidden transition-all ${
                      isPending
                        ? "bg-amber-50 border-amber-200 hover:border-amber-400"
                        : isWon
                          ? "bg-green-50 border-green-200 hover:border-green-400"
                          : "bg-red-50 border-red-200 hover:border-red-400"
                    }`}
                    onClick={() => setExpanded(expanded === idx ? null : idx)}
                  >
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                            {(match.country || match.league) && (
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                                <Globe className="w-3.5 h-3.5" />
                                {[match.country, match.league]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            )}
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                              <Calendar className="w-3 h-3" />
                              {formatDate(match.match_dat)}{" "}
                              {formatTime(match.match_dat)}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-bold text-slate-900 truncate">
                              {match.home_team}
                            </span>
                            <span className="text-xs font-semibold text-slate-400 flex-shrink-0">
                              vs
                            </span>
                            <span className="text-base font-bold text-slate-900 truncate">
                              {match.away_team}
                            </span>
                          </div>
                        </div>

                        <div className="flex-shrink-0 flex items-center gap-2">
                          {isPending ? (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-200 text-amber-900 rounded-full">
                              <Clock className="w-4 h-4" />
                              <span className="text-xs font-bold">
                                Pending
                              </span>
                            </div>
                          ) : isWon ? (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-200 text-green-900 rounded-full">
                              <CheckCircle2 className="w-4 h-4" />
                              <span className="text-xs font-bold">Won</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-200 text-red-900 rounded-full">
                              <XCircle className="w-4 h-4" />
                              <span className="text-xs font-bold">Lost</span>
                            </div>
                          )}
                          {expanded === idx ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-white/70 rounded-lg p-3 border border-slate-200">
                          <p className="text-xs text-slate-500 mb-1">Tip</p>
                          <p className="text-sm font-bold text-primary leading-tight">
                            {match.tip}
                          </p>
                        </div>
                        <div className="bg-white/70 rounded-lg p-3 border border-slate-200">
                          <p className="text-xs text-slate-500 mb-1">
                            Tip Odds
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {match.tip_odd?.toFixed(2)}
                          </p>
                        </div>
                        <div className="bg-white/70 rounded-lg p-3 border border-slate-200">
                          <p className="text-xs text-slate-500 mb-1">Score</p>
                          <p className="text-sm font-bold text-slate-900">
                            {match.result}
                          </p>
                        </div>
                        <div
                          className={`rounded-lg p-3 border ${
                            isPending
                              ? "bg-white border-slate-200"
                              : match.tip_profit >= 0
                                ? "bg-green-50 border-green-200"
                                : "bg-red-50 border-red-200"
                          }`}
                        >
                          <p className="text-xs text-slate-500 mb-1">Profit</p>
                          <div className="flex items-center gap-1">
                            {isPending ? (
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                            ) : match.tip_profit >= 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                            )}
                            <p
                              className={`text-sm font-bold ${
                                isPending
                                  ? "text-slate-500"
                                  : match.tip_profit >= 0
                                    ? "text-green-700"
                                    : "text-red-700"
                              }`}
                            >
                              {isPending
                                ? "—"
                                : `${match.tip_profit >= 0 ? "+" : ""}${match.tip_profit?.toFixed(1)}u`}
                            </p>
                          </div>
                        </div>
                      </div>

                      {expanded === idx && (
                        <div className="mt-4 pt-4 border-t border-slate-200 animate-in fade-in duration-200">
                          <div className="grid sm:grid-cols-3 gap-3 text-sm">
                            <div className="bg-white/60 rounded-lg p-3 border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">
                                Sport
                              </p>
                              <p className="font-semibold text-slate-900">
                                {match.sport || "—"}
                              </p>
                            </div>
                            <div className="bg-white/60 rounded-lg p-3 border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">
                                Fair Odd
                              </p>
                              <p className="font-semibold text-slate-900">
                                {match.fair_odd?.toFixed(2)}
                              </p>
                            </div>
                            <div className="bg-white/60 rounded-lg p-3 border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">
                                Value Edge
                              </p>
                              <p
                                className={`font-semibold ${match.tip_odd > match.fair_odd ? "text-green-700" : "text-slate-700"}`}
                              >
                                {match.tip_odd > match.fair_odd
                                  ? `+${((match.tip_odd / match.fair_odd - 1) * 100).toFixed(1)}%`
                                  : "—"}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className="text-center mt-8">
                <button
                  onClick={() => setPage((p) => p + 1)}
                  className="px-8 py-3 bg-white border-2 border-primary/30 text-primary font-semibold rounded-xl hover:bg-primary/5 transition-colors"
                >
                  Load more ({filtered.length - paginated.length} remaining)
                </button>
              </div>
            )}

            {/* Empty */}
            {filtered.length === 0 && (
              <div className="text-center py-16">
                <History className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <h3 className="font-semibold text-white mb-2">
                  No matches found
                </h3>
                <p className="text-slate-400 text-sm mb-4">
                  Try adjusting your search or filters
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setLeagueFilter("all");
                    setFilter("all");
                  }}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </>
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
                  <Link to="/" className="hover:text-primary transition-colors">
                    Results
                  </Link>
                </li>
                <li>
                  <Link
                    to="/past-predictions"
                    className="hover:text-primary transition-colors"
                  >
                    History
                  </Link>
                </li>
                <li>
                  <Link
                    to="/stats"
                    className="hover:text-primary transition-colors"
                  >
                    Stats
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
              <ul className="space-y-2 text-sm text-slate-400">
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
              <ul className="space-y-2 text-sm text-slate-400">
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
              <ul className="space-y-2 text-sm text-slate-400">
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
