import { useState, useEffect } from "react";
import {
  TrendingUp,
  AlertCircle,
  Loader,
  Trophy,
  CheckCircle2,
  XCircle,
  TrendingDown,
  Globe,
  Calendar,
  Target,
  DollarSign,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { Hero3DSlider } from "@/components/Hero3DSlider";

interface HistoryMatch {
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
}

type FilterStatus = "all" | "won" | "lost";

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString([], {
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
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function PreviousResults() {
  useSEO({
    title: "Prediction Results - ScorePredicted | Win/Loss Tracker",
    description:
      "View all previous football prediction results on ScorePredicted. Track wins, losses, and overall success rate with our transparent prediction history.",
    keywords:
      "prediction results, football tips results, sports betting results, prediction history, win rate tracker",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/previous-results",
  });

  const [matches, setMatches] = useState<HistoryMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/betigolo-history");
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data: HistoryMatch[] = await res.json();
      // newest first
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

  const filtered = matches.filter((m) => {
    if (filter === "won") return m.tip_successful === true;
    if (filter === "lost") return m.tip_successful === false;
    return true;
  });

  const won = matches.filter((m) => m.tip_successful === true).length;
  const lost = matches.filter((m) => m.tip_successful === false).length;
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
      const matchWon = match.tip_successful === true;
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
      if (m.tip_successful === true) acc[m.league].won++;
      return acc;
    },
    {} as Record<string, { won: number; total: number }>,
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between h-14">
            <Link
              to="/"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-slate-900" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-white leading-tight">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-400">Predictions</p>
              </div>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-4 flex-1 justify-center">
              <Link
                to="/previous-results"
                className="px-3 py-2 text-sm font-semibold text-green-400 bg-green-400/10 rounded-lg"
              >
                Results
              </Link>
              <Link
                to="/"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-green-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Today
              </Link>
              <Link
                to="/stats"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-green-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Stats
              </Link>
              <Link
                to="/live"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-green-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Live
              </Link>
              <Link
                to="/past-predictions"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-green-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                History
              </Link>
            </nav>

            <div className="flex-shrink-0">
              <span className="text-xs text-slate-400">
                {matches.length} results
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 3D Hero Slider */}
        <Hero3DSlider
          slides={[
            {
              id: 1,
              image:
                "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
              title: "Previous Results",
              description: "100% transparent prediction history and outcomes",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=500&fit=crop",
              title: "Detailed Records",
              description: "Match details, odds, results and profit/loss data",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1505521585163-ce8079a90121?w=1200&h=500&fit=crop",
              title: "Full Transparency",
              description: "Every prediction we've ever published",
            },
          ]}
        />

        {/* Hero */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-400/10 border border-green-400/20 mb-4">
            <Trophy className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium text-green-400">
              Previous Results
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-3">
            Prediction Results
          </h2>
          <p className="text-lg text-slate-300 max-w-2xl">
            Every tip we've ever published — full match details, odds, results
            and profit/loss. 100% transparent.
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader className="w-8 h-8 text-primary animate-spin mr-3" />
            <p className="text-slate-600">Loading results…</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="p-4 rounded-lg border border-red-700/50 bg-red-900/20 mb-8 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-300">
                Error loading results
              </p>
              <p className="text-sm text-red-400/70 mt-1">{error}</p>
              <button
                onClick={fetchHistory}
                className="text-sm text-red-400 underline mt-2"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {!loading && !error && matches.length > 0 && (
          <>
            {/* Stats Cards - Top Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Total
                  </span>
                </div>
                <div className="text-3xl font-bold text-white">
                  {matches.length}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  All-time predictions
                </p>
              </div>

              <div className="bg-green-900/20 border border-green-700/50 rounded-xl p-5 hover:border-green-500 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-green-400 uppercase tracking-wide">
                    Won
                  </span>
                </div>
                <div className="text-3xl font-bold text-green-300">{won}</div>
                <p className="text-xs text-green-400/70 mt-1">
                  {winRate}% win rate
                </p>
              </div>

              <div className="bg-red-900/20 border border-red-700/50 rounded-xl p-5 hover:border-red-500 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-medium text-red-400 uppercase tracking-wide">
                    Lost
                  </span>
                </div>
                <div className="text-3xl font-bold text-red-300">{lost}</div>
                <p className="text-xs text-red-400/70 mt-1">Failed tips</p>
              </div>

              <div
                className={`${totalProfit >= 0 ? "bg-emerald-900/20 border-emerald-700/50 hover:border-emerald-500" : "bg-red-900/20 border-red-700/50 hover:border-red-500"} border rounded-xl p-5 transition-colors`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign
                    className={`w-4 h-4 ${totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}
                  />
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}
                  >
                    Profit
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${totalProfit >= 0 ? "text-emerald-300" : "text-red-300"}`}
                >
                  {totalProfit >= 0 ? "+" : ""}
                  {totalProfit.toFixed(1)}u
                </div>
                <p
                  className={`text-xs mt-1 ${totalProfit >= 0 ? "text-emerald-400/70" : "text-red-400/70"}`}
                >
                  Total units
                </p>
              </div>
            </div>

            {/* Stats Cards - Bottom Row */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-blue-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    ROI
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${parseFloat(roi) >= 0 ? "text-blue-300" : "text-red-300"}`}
                >
                  {parseFloat(roi) >= 0 ? "+" : ""}
                  {roi}%
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Return on investment
                </p>
              </div>

              <div
                className={`${currentStreak.type === "won" ? "bg-green-900/20 border-green-700/50" : "bg-red-900/20 border-red-700/50"} border rounded-xl p-5 transition-colors`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp
                    className={`w-4 h-4 ${currentStreak.type === "won" ? "text-green-400" : "text-red-400"}`}
                  />
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${currentStreak.type === "won" ? "text-green-400" : "text-red-400"}`}
                  >
                    Current Streak
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${currentStreak.type === "won" ? "text-green-300" : "text-red-300"}`}
                >
                  {currentStreak.streak}{" "}
                  {currentStreak.type === "won" ? "W" : "L"}
                </div>
                <p
                  className={`text-xs mt-1 ${currentStreak.type === "won" ? "text-green-400/70" : "text-red-400/70"}`}
                >
                  {currentStreak.type} streak
                </p>
              </div>

              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-purple-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Avg Odds
                  </span>
                </div>
                <div className="text-3xl font-bold text-purple-300">
                  {(
                    matches.reduce((s, m) => s + (m.tip_odd ?? 0), 0) /
                    matches.length
                  ).toFixed(2)}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Average odds offered
                </p>
              </div>
            </div>

            {/* Win-rate bar */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-300">
                  Overall Win Rate
                </span>
                <span className="text-sm font-bold text-green-400">
                  {winRate}%
                </span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-700"
                  style={{ width: `${winRate}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>{won} won</span>
                <span>{lost} lost</span>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-6">
              {(["all", "won", "lost"] as FilterStatus[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                    filter === f
                      ? "bg-green-400 text-slate-900 shadow-sm"
                      : "bg-slate-800 border border-slate-700 text-slate-300 hover:border-green-400/50"
                  }`}
                >
                  {f === "all"
                    ? `All (${matches.length})`
                    : f === "won"
                      ? `Won (${won})`
                      : `Lost (${lost})`}
                </button>
              ))}
            </div>

            {/* Match Cards */}
            <div className="space-y-3">
              {filtered.map((match, idx) => (
                <div
                  key={idx}
                  className={`cursor-pointer rounded-xl border overflow-hidden transition-all ${
                    match.tip_successful
                      ? "bg-green-900/20 border-green-700/50 hover:border-green-500"
                      : "bg-red-900/20 border-red-700/50 hover:border-red-500"
                  }`}
                  onClick={() => setExpanded(expanded === idx ? null : idx)}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">
                            <Globe className="w-3.5 h-3.5" />
                            {match.country} · {match.league}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Calendar className="w-3 h-3" />
                            {formatDate(match.match_dat)}{" "}
                            {formatTime(match.match_dat)}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-base font-bold text-white truncate">
                            {match.home_team}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 flex-shrink-0">
                            vs
                          </span>
                          <span className="text-base font-bold text-white truncate">
                            {match.away_team}
                          </span>
                        </div>
                      </div>

                      <div className="flex-shrink-0 flex items-center gap-2">
                        {match.tip_successful ? (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/20 text-green-300 rounded-full border border-green-500/30">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="text-xs font-bold">Won</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 text-red-300 rounded-full border border-red-500/30">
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

                    <div className="mt-4 pt-4 border-t border-slate-700/50 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                        <p className="text-xs text-slate-400 mb-1">Tip</p>
                        <p className="text-sm font-bold text-green-400 leading-tight">
                          {match.tip}
                        </p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                        <p className="text-xs text-slate-400 mb-1">Tip Odds</p>
                        <p className="text-sm font-bold text-white">
                          {match.tip_odd?.toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                        <p className="text-xs text-slate-400 mb-1">Score</p>
                        <p className="text-sm font-bold text-white">
                          {match.result}
                        </p>
                      </div>
                      <div
                        className={`rounded-lg p-3 border ${match.tip_profit >= 0 ? "bg-green-900/20 border-green-700/50" : "bg-red-900/20 border-red-700/50"}`}
                      >
                        <p className="text-xs text-slate-400 mb-1">Profit</p>
                        <div className="flex items-center gap-1">
                          {match.tip_profit >= 0 ? (
                            <TrendingUp className="w-3.5 h-3.5 text-green-400" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                          )}
                          <p
                            className={`text-sm font-bold ${match.tip_profit >= 0 ? "text-green-300" : "text-red-300"}`}
                          >
                            {match.tip_profit >= 0 ? "+" : ""}
                            {match.tip_profit?.toFixed(1)}u
                          </p>
                        </div>
                      </div>
                    </div>

                    {expanded === idx && (
                      <div className="mt-4 pt-4 border-t border-slate-700/50 animate-in fade-in duration-200">
                        <div className="grid sm:grid-cols-2 gap-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Sport</span>
                            <span className="font-medium text-white">
                              {match.sport}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Fair Odd</span>
                            <span className="font-medium text-white">
                              {match.fair_odd?.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Country</span>
                            <span className="font-medium text-white">
                              {match.country}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">League</span>
                            <span className="font-medium text-white">
                              {match.league}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-3 text-center">
                          Click card to collapse
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-16">
                <Trophy className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-300 mb-2">
                  No {filter} results
                </h3>
                <button
                  onClick={() => setFilter("all")}
                  className="px-4 py-2 bg-green-400 text-slate-900 rounded-lg text-sm mt-2 font-semibold hover:bg-green-300 transition-colors"
                >
                  View All
                </button>
              </div>
            )}
          </>
        )}
      </main>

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
                    to="/predictions"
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
                    href="#"
                    className="hover:text-green-400 transition-colors"
                  >
                    Twitter
                  </a>
                </li>
                <li>
                  <a
                    href="#"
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
