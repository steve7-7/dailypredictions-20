import { useState, useEffect } from "react";
import {
  TrendingUp,
  AlertCircle,
  Loader,
  Zap,
  RefreshCw,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";

interface Accumulator {
  id?: string | number;
  name?: string;
  odds?: number;
  selections?: number;
  potential_return?: number;
  [key: string]: any;
}

export default function Accumulators() {
  useSEO({
    title: "Accumulator Bets - ScorePredicted | Multi-Leg Football Accas",
    description:
      "Explore high-potential accumulator combinations with multiple selections. Find the best multi-leg football bets for maximum returns on ScorePredicted.",
    keywords:
      "accumulator bets, football accumulators, multi-leg bets, acca tips, accumulator predictions, football acca",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/accumulators",
  });

  const [accumulators, setAccumulators] = useState<Accumulator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cacheInfo, setCacheInfo] = useState<{
    cached: boolean;
    cacheExpiry: string;
  } | null>(null);
  const [selectedAccumulator, setSelectedAccumulator] = useState<number | null>(
    null,
  );

  useEffect(() => {
    fetchAccumulators();
  }, []);

  const fetchAccumulators = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("Fetching betminer accumulators...");
      const response = await fetch("/api/betminer-accumulators");

      if (!response.ok) {
        let errorMessage = `Failed to fetch: ${response.status} ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error("API error details:", errorData);
        } catch (_) {
          // Response wasn't JSON
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log("Betminer accumulators response:", result);

      // Extract cache info
      if (result.cacheExpiry) {
        setCacheInfo({
          cached: result.cached || false,
          cacheExpiry: result.cacheExpiry,
        });
      }

      let accumulatorData: Accumulator[] = [];
      if (Array.isArray(result.data)) {
        accumulatorData = result.data;
      } else if (result.data && Array.isArray(result.data.accumulators)) {
        accumulatorData = result.data.accumulators;
      } else if (result.data && typeof result.data === "object") {
        const values = Object.values(result.data);
        if (Array.isArray(values[0])) {
          accumulatorData = values[0];
        }
      }

      console.log("Processed accumulators:", accumulatorData);
      setAccumulators(accumulatorData || []);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred while fetching accumulators";
      setError(errorMessage);
      console.error("Error fetching accumulators:", err);
      setAccumulators([]);
    } finally {
      setLoading(false);
    }
  };

  const clearCache = async () => {
    try {
      const response = await fetch("/api/cache/clear", { method: "POST" });
      if (response.ok) {
        fetchAccumulators();
      }
    } catch (err) {
      console.error("Error clearing cache:", err);
    }
  };

  function formatDate(dateString?: string): string {
    if (!dateString) return new Date().toLocaleDateString();
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  }

  const timeUntilRefresh = cacheInfo?.cacheExpiry
    ? new Date(cacheInfo.cacheExpiry).getTime() - Date.now()
    : null;
  const hoursUntilRefresh = timeUntilRefresh
    ? Math.round((timeUntilRefresh / (1000 * 60 * 60)) * 10) / 10
    : 0;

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
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-400 to-pink-600 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-slate-900" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-white leading-tight">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-400">Predictions</p>
              </div>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-6 flex-1 justify-center">
              <Link
                to="/previous-results"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-purple-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Results
              </Link>
              <Link
                to="/"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-purple-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Today
              </Link>
              <Link
                to="/accumulators"
                className="px-3 py-2 text-sm font-medium text-purple-400 bg-purple-400/10 rounded-lg font-semibold"
              >
                Accumulators
              </Link>
              <Link
                to="/stats"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-purple-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Stats
              </Link>
            </nav>

            <div className="flex-shrink-0">
              <p className="text-xs text-slate-400">Builds</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section
          className="mb-10 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="accumulators-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            Accumulator research
          </p>
          <h1
            id="accumulators-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Accumulator ideas
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            Explore multi-match combinations as a starting point for your own
            research. Every selection carries risk and none is guaranteed.
          </p>
        </section>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <Loader className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading accumulators...</p>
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
                  Error Loading Accumulators
                </h3>
                <p className="text-sm text-red-300 mt-1">{error}</p>
                <button
                  onClick={fetchAccumulators}
                  className="text-sm font-medium text-red-400 hover:text-red-300 mt-2 underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Accumulators Grid */}
        {!loading && accumulators.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {accumulators.map((acc, idx) => (
              <div
                key={acc.id || idx}
                onClick={() =>
                  setSelectedAccumulator(
                    selectedAccumulator === idx ? null : idx,
                  )
                }
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 cursor-pointer hover:border-purple-400/50 transition-all hover:shadow-lg"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {acc.name || `Accumulator ${idx + 1}`}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1">
                      {acc.selections
                        ? `${acc.selections} selections`
                        : "Multiple selections"}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-purple-400">
                      {acc.odds ? acc.odds.toFixed(2) : "—"}
                    </div>
                    <p className="text-xs text-slate-500">Odds</p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">
                      Potential Return:
                    </span>
                    <span className="font-semibold text-white">
                      {acc.potential_return
                        ? `$${acc.potential_return.toFixed(2)}`
                        : "—"}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {selectedAccumulator === idx && (
                  <div className="mt-4 pt-4 border-t border-slate-700 animate-in fade-in">
                    <h4 className="font-semibold text-white mb-3">
                      Full Details
                    </h4>
                    <div className="bg-slate-700/50 rounded p-3 space-y-2 text-sm">
                      {Object.entries(acc).map(([key, value]) => {
                        if (
                          [
                            "id",
                            "name",
                            "odds",
                            "selections",
                            "potential_return",
                          ].includes(key)
                        )
                          return null;
                        return (
                          <div key={key} className="flex justify-between">
                            <span className="text-slate-400 capitalize">
                              {key}:
                            </span>
                            <span className="font-medium text-slate-300">
                              {String(value)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button className="w-full mt-4 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold rounded-lg hover:shadow-lg transition-shadow">
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && accumulators.length === 0 && !error && (
          <div className="text-center py-16">
            <Zap className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              No Accumulators Available
            </h3>
            <p className="text-slate-400 mb-6">
              Check back later for accumulator builds
            </p>
            <button
              onClick={fetchAccumulators}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Refresh
            </button>
          </div>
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
                    className="hover:text-purple-400 transition-colors"
                  >
                    Results
                  </Link>
                </li>
                <li>
                  <Link
                    to="/accumulators"
                    className="hover:text-purple-400 transition-colors"
                  >
                    Accumulators
                  </Link>
                </li>
                <li>
                  <Link
                    to="/betting-guides"
                    className="hover:text-purple-400 transition-colors"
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
                    className="hover:text-purple-400 transition-colors"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-purple-400 transition-colors"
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
                    className="hover:text-purple-400 transition-colors"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="hover:text-purple-400 transition-colors"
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
                    className="hover:text-purple-400 transition-colors"
                  >
                    Twitter
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    className="hover:text-purple-400 transition-colors"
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
