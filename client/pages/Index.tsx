import { useState, useEffect } from "react";
import { TrendingUp, Calendar, AlertCircle, Loader, BarChart3, History } from "lucide-react";
import { Link } from "react-router-dom";

interface Accumulator {
  id?: string;
  name?: string;
  description?: string;
  matches?: Array<{
    home_team?: string;
    away_team?: string;
    competition?: string;
    odds?: number;
    prediction?: string;
    start_date?: string;
  }>;
  total_odds?: number;
  creation_date?: string;
  [key: string]: any;
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
  const [accumulators, setAccumulators] = useState<Accumulator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAccumulator, setSelectedAccumulator] = useState<string | null>(null);

  useEffect(() => {
    fetchAccumulators();
  }, []);

  const fetchAccumulators = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/betminer-accumulators");
      if (!response.ok) {
        throw new Error("Failed to fetch accumulators");
      }
      const result = await response.json();
      const accumulatorsData = Array.isArray(result.data) ? result.data : result.data?.accs || [];
      setAccumulators(accumulatorsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An error occurred while fetching predictions"
      );
      console.error("Error fetching accumulators:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between h-14">
            <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo to-hot-pink flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-slate-900 leading-tight">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-500">Predictions</p>
              </div>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-6 flex-1 justify-center">
              <Link to="/" className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors">
                Today
              </Link>
              <Link to="/stats" className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors">
                Stats
              </Link>
              <Link to="/past-predictions" className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors">
                History
              </Link>
            </nav>

            <div className="text-right flex-shrink-0">
              <p className="text-sm font-semibold text-slate-900 hidden sm:block">
                {new Date().toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-slate-500">
                {accumulators.length} accumulator{accumulators.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-4">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">
              Daily Predictions
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-3">
            Today's Predictions
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl">
            Expert predictions for today's matches with comprehensive odds across
            multiple markets.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <Loader className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
              <p className="text-slate-600">Loading predictions...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-lg border border-red-200 bg-red-50 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900">Error Loading Predictions</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
                <button
                  onClick={fetchAccumulators}
                  className="text-sm font-medium text-red-600 hover:text-red-700 mt-2 underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Accumulators Grid */}
        {!loading && accumulators.length > 0 && (
          <div className="space-y-4 mb-8">
            {accumulators.map((acc, idx) => (
              <div
                key={acc.id || idx}
                onClick={() =>
                  setSelectedAccumulator(
                    selectedAccumulator === (acc.id || idx.toString()) ? null : (acc.id || idx.toString())
                  )
                }
                className="group cursor-pointer bg-white rounded-xl border border-slate-200 hover:border-primary/50 hover:shadow-lg transition-all duration-300 overflow-hidden"
              >
                {/* Header */}
                <div className="p-6 pb-4 border-b border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-slate-900">{acc.name || `Accumulator ${idx + 1}`}</h3>
                      {acc.description && <p className="text-sm text-slate-600 mt-1">{acc.description}</p>}
                    </div>
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-secondary text-white font-bold">
                      <span className="text-lg">{acc.total_odds?.toFixed(2) || "N/A"}</span>
                      <span className="text-sm">Odds</span>
                    </span>
                  </div>
                </div>

                {/* Matches List */}
                {acc.matches && acc.matches.length > 0 && (
                  <div className="px-6 py-4">
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">Matches ({acc.matches.length})</h4>
                    <div className="space-y-2">
                      {acc.matches.map((match, mIdx) => (
                        <div key={mIdx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-slate-900">
                              {match.home_team} vs {match.away_team}
                            </span>
                            <span className="text-xs text-slate-500">{match.competition}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Prediction:</span>
                            <span className="font-semibold text-primary">{match.prediction || "N/A"}</span>
                          </div>
                          {match.odds && (
                            <div className="text-xs text-slate-500 mt-1">Odds: {match.odds.toFixed(2)}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expanded Details */}
                {selectedAccumulator === (acc.id || idx.toString()) && (
                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 animate-in fade-in duration-200">
                    <div className="space-y-3 text-sm">
                      {acc.creation_date && (
                        <div>
                          <span className="text-slate-600">Created: </span>
                          <span className="font-medium text-slate-900">{new Date(acc.creation_date).toLocaleString()}</span>
                        </div>
                      )}
                      {Object.entries(acc).map(([key, value]) => {
                        if (["id", "name", "description", "matches", "total_odds", "creation_date"].includes(key)) return null;
                        return (
                          <div key={key}>
                            <span className="text-slate-600 capitalize">{key}: </span>
                            <span className="font-medium text-slate-900">{String(value).substring(0, 50)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="px-6 py-3 bg-white border-t border-slate-100">
                  <button className="w-full text-sm font-medium text-primary hover:text-secondary transition-colors">
                    {selectedAccumulator === (acc.id || idx.toString())
                      ? "Hide Details"
                      : "View Details"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && accumulators.length === 0 && !error && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Accumulators Available</h3>
            <p className="text-slate-600 mb-6">Check back later for today's predictions</p>
            <button
              onClick={fetchAccumulators}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Refresh
            </button>
          </div>
        )}

        {/* CTA Section */}
        {accumulators.length > 0 && (
          <div className="bg-gradient-to-r from-primary via-secondary to-primary/80 rounded-2xl p-8 md:p-12 text-center text-white">
            <h3 className="text-3xl font-bold mb-3">Stay Updated</h3>
            <p className="text-primary-foreground/90 mb-6 max-w-2xl mx-auto">
              Get daily predictions delivered to your inbox. Sign up to receive
              expert analysis and odds updates.
            </p>
            <div className="flex gap-3 justify-center flex-col sm:flex-row">
              <input
                type="email"
                placeholder="Enter your email"
                className="px-4 py-3 rounded-lg text-slate-900 placeholder-slate-500 flex-1 sm:flex-initial sm:min-w-64 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
              <button className="px-6 py-3 bg-white text-primary font-semibold rounded-lg hover:bg-slate-50 transition-colors">
                Subscribe
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Predictions
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Analytics
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Contact
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Terms
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Follow</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Twitter
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Discord
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-8">
            <p className="text-center text-sm text-slate-600">
              © 2026 ScorePredicted. All predictions are for entertainment purposes only.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
