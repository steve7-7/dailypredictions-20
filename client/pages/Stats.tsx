import { useState, useEffect } from "react";
import {
  AlertCircle,
  Loader,
  BarChart3,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";

interface PerformanceStat {
  tipster_id: string;
  tipster_name: string;
  total_predictions: number;
  correct_predictions: number;
  accuracy: number;
  total_profit_loss: number;
  roi: number;
  win_rate: number;
}

type SortKey =
  | "accuracy"
  | "roi"
  | "win_rate"
  | "total_profit_loss"
  | "total_predictions";
type SortOrder = "asc" | "desc";

export default function Stats() {
  useSEO({
    title: "Prediction Performance Stats - ScorePredicted | Accuracy & ROI",
    description:
      "Analyze tipster performance with accuracy rates, ROI, win rates, and profit/loss data. Make informed decisions with detailed sports prediction analytics.",
    keywords:
      "prediction statistics, tipster accuracy, betting ROI, win rate analytics, sports prediction performance",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/stats",
  });

  const [stats, setStats] = useState<PerformanceStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("accuracy");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [minAccuracy, setMinAccuracy] = useState(0);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("Fetching performance stats...");
      const response = await fetch("/api/performance-stats?market=classic");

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
      console.log("Performance stats response:", result);

      // Handle different response formats
      let statsData: PerformanceStat[] = [];
      if (Array.isArray(result)) {
        statsData = result;
      } else if (result.data && Array.isArray(result.data)) {
        statsData = result.data;
      } else if (result.tipsters && Array.isArray(result.tipsters)) {
        statsData = result.tipsters;
      } else if (typeof result === "object" && result !== null) {
        // Try to extract array from unknown object structure
        const values = Object.values(result);
        if (Array.isArray(values[0])) {
          statsData = values[0];
        }
      }

      console.log("Processed stats data:", statsData);
      setStats(statsData || []);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred while fetching stats";
      setError(errorMessage);
      console.error("Error fetching stats:", err);
      setStats([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortOrder("desc");
    }
  };

  const filteredAndSortedStats = Array.isArray(stats)
    ? stats
        .filter((stat) => stat.accuracy >= minAccuracy)
        .sort((a, b) => {
          const aVal = a[sortKey];
          const bVal = b[sortKey];
          const comparison = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
          return sortOrder === "asc" ? comparison : -comparison;
        })
    : [];

  const avgAccuracy =
    Array.isArray(stats) && stats.length > 0
      ? (stats.reduce((sum, s) => sum + s.accuracy, 0) / stats.length).toFixed(
          1,
        )
      : 0;

  const totalProfit = Array.isArray(stats)
    ? stats.reduce((sum, s) => sum + s.total_profit_loss, 0)
    : 0;
  const avgROI =
    Array.isArray(stats) && stats.length > 0
      ? (stats.reduce((sum, s) => sum + s.roi, 0) / stats.length).toFixed(1)
      : 0;

  const SortHeader = ({
    label,
    sortKeyVal,
  }: {
    label: string;
    sortKeyVal: SortKey;
  }) => (
    <th
      onClick={() => handleSort(sortKeyVal)}
      className="px-6 py-4 text-left text-sm font-semibold text-white cursor-pointer hover:bg-slate-700/50 transition-colors"
    >
      <div className="flex items-center gap-2">
        {label}
        {sortKey === sortKeyVal && (
          <ArrowUpDown
            className={`w-4 h-4 text-blue-400 transition-transform ${
              sortOrder === "asc" ? "rotate-180" : ""
            }`}
          />
        )}
      </div>
    </th>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section
          className="mb-10 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="stats-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
            Performance analytics
          </p>
          <h1
            id="stats-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Prediction performance
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white">
            Track accuracy, ROI and win rates across available prediction
            sources. Read each percentage alongside its prediction count: small
            samples can be misleading, and no outcome is guaranteed.
          </p>
        </section>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <Loader className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-3" />
              <p className="text-white">Loading performance stats...</p>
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
                  Error Loading Stats
                </h3>
                <p className="text-sm text-red-300 mt-1">{error}</p>
                <button
                  onClick={fetchStats}
                  className="text-sm font-medium text-red-400 hover:text-red-300 mt-2 underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Summary Cards */}
        {!loading && Array.isArray(stats) && stats.length > 0 && (
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <div className="text-sm font-medium text-white mb-2">
                Total Tipsters
              </div>
              <div className="text-3xl font-bold text-white">
                {stats.length}
              </div>
              <p className="text-xs text-white mt-2">Active predictors</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <div className="text-sm font-medium text-white mb-2">
                Avg Accuracy
              </div>
              <div className="text-3xl font-bold text-white">
                {avgAccuracy}%
              </div>
              <p className="text-xs text-white mt-2">Across all tipsters</p>
            </div>
            <div
              className={`bg-slate-800/50 border border-slate-700 rounded-xl p-6`}
            >
              <div className={`text-sm font-medium text-white mb-2`}>
                Total Profit/Loss
              </div>
              <div className={`text-3xl font-bold text-white`}>
                {totalProfit >= 0 ? "+" : ""}
                {totalProfit.toFixed(2)}
              </div>
              <p className={`text-xs text-white mt-2`}>Combined returns</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <div className="text-sm font-medium text-white mb-2">Avg ROI</div>
              <div className="text-3xl font-bold text-white">{avgROI}%</div>
              <p className="text-xs text-white mt-2">Return on investment</p>
            </div>
          </div>
        )}

        {/* Filters */}
        {!loading && Array.isArray(stats) && stats.length > 0 && (
          <div className="mb-6 bg-slate-800 border border-slate-700 rounded-lg p-4">
            <label className="block text-sm font-medium text-white mb-2">
              Filter by minimum accuracy: {minAccuracy}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={minAccuracy}
              onChange={(e) => setMinAccuracy(Number(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-400"
            />
            <div className="flex justify-between text-xs text-white mt-2">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        )}

        {/* Stats Table */}
        {!loading && filteredAndSortedStats.length > 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-900">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-white">
                      Rank & Tipster
                    </th>
                    <SortHeader
                      label="Predictions"
                      sortKeyVal="total_predictions"
                    />
                    <SortHeader label="Accuracy" sortKeyVal="accuracy" />
                    <SortHeader label="Win Rate" sortKeyVal="win_rate" />
                    <SortHeader
                      label="Profit/Loss"
                      sortKeyVal="total_profit_loss"
                    />
                    <SortHeader label="ROI" sortKeyVal="roi" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {filteredAndSortedStats.map((stat, index) => (
                    <tr
                      key={stat.tipster_id}
                      className="hover:bg-slate-700/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-slate-900 text-xs font-bold">
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium text-white">
                                {stat.tipster_name}
                              </p>
                              <p className="text-xs text-white">
                                {stat.tipster_id}
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-white font-medium">
                          {stat.total_predictions}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                              style={{
                                width: `${Math.min(stat.accuracy, 100)}%`,
                              }}
                            />
                          </div>
                          <span className="text-sm font-medium text-white w-12">
                            {stat.accuracy.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-white font-medium">
                          {stat.win_rate.toFixed(1)}%
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {stat.total_profit_loss >= 0 ? (
                            <>
                              <ArrowUp className="w-4 h-4 text-green-400" />
                              <span className="text-sm font-medium text-green-400">
                                +{stat.total_profit_loss.toFixed(2)}
                              </span>
                            </>
                          ) : (
                            <>
                              <ArrowDown className="w-4 h-4 text-red-400" />
                              <span className="text-sm font-medium text-red-400">
                                {stat.total_profit_loss.toFixed(2)}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-sm font-semibold px-3 py-1 rounded-lg ${
                            stat.roi >= 0
                              ? "bg-green-950/50 text-green-400"
                              : "bg-red-950/50 text-red-400"
                          }`}
                        >
                          {stat.roi >= 0 ? "+" : ""}
                          {stat.roi.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading &&
          filteredAndSortedStats.length === 0 &&
          Array.isArray(stats) &&
          stats.length > 0 && (
            <div className="text-center py-16">
              <BarChart3 className="w-12 h-12 text-white mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                No Tipsters Match Criteria
              </h3>
              <p className="text-white mb-6">
                Try adjusting the accuracy filter
              </p>
              <button
                onClick={() => setMinAccuracy(0)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Reset Filter
              </button>
            </div>
          )}

        {!loading &&
          (!Array.isArray(stats) || stats.length === 0) &&
          !error && (
            <div className="text-center py-16">
              <BarChart3 className="w-12 h-12 text-white mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                No Stats Available
              </h3>
              <p className="text-white mb-6">
                Check back later for performance data
              </p>
              <button
                onClick={fetchStats}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Refresh
              </button>
            </div>
          )}

        {/* Info Section */}
        {!loading && Array.isArray(stats) && stats.length > 0 && (
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="font-semibold text-white mb-2">Accuracy</h3>
              <p className="text-sm text-white">
                Percentage of correct predictions. Higher values indicate more
                reliable tipsters.
              </p>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="font-semibold text-white mb-2">ROI</h3>
              <p className="text-sm text-white">
                Return on Investment as a percentage. Positive ROI indicates
                profitable predictions.
              </p>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="font-semibold text-white mb-2">Profit/Loss</h3>
              <p className="text-sm text-white">
                Total earnings or losses from all predictions. Combined returns
                across the platform.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <Link
                    to="/"
                    className="hover:text-blue-400 transition-colors"
                  >
                    Predictions
                  </Link>
                </li>
                <li>
                  <Link
                    to="/stats"
                    className="hover:text-blue-400 transition-colors"
                  >
                    Stats
                  </Link>
                </li>
                <li>
                  <Link
                    to="/betting-guides"
                    className="hover:text-blue-400 transition-colors"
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
                    className="hover:text-blue-400 transition-colors"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-blue-400 transition-colors"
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
                    className="hover:text-blue-400 transition-colors"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="hover:text-blue-400 transition-colors"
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
                  <a
                    href="/news"
                    className="hover:text-blue-400 transition-colors"
                  >
                    Twitter
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    className="hover:text-blue-400 transition-colors"
                  >
                    Discord
                  </a>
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
