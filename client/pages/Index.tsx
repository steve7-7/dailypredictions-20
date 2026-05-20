import { useState, useEffect } from "react";
import {
  Calendar,
  AlertCircle,
  Loader,
  BarChart3,
  History,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { Hero3DSlider } from "@/components/Hero3DSlider";

interface Prediction {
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
  useSEO({
    title: "Free Daily Predictions & Today's Sure Bets - ScorePredicted | Live Matches",
    description:
      "Get free daily sports predictions and today's sure bets with live odds. View today's fixtures and live matches across multiple markets and competitions worldwide.",
    keywords:
      "free bets, today's predictions, free predictions, todays sure bets, todays fixtures, live matches, today football predictions, daily tips, football odds, expert predictions, sports betting tips today",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/",
  });

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPrediction, setSelectedPrediction] = useState<number | null>(
    null,
  );

  useEffect(() => {
    fetchPredictions();
  }, []);

  const fetchPredictions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/predictions");
      if (!response.ok) {
        throw new Error("Failed to fetch predictions");
      }
      const result = await response.json();
      const predictionsData = result.data || [];
      setPredictions(predictionsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching predictions",
      );
      console.error("Error fetching predictions:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm shadow-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between h-14">
            <Link
              to="/"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <img
                src="/sports hub.png"
                alt="ScorePredicted Logo"
                className="w-12 h-12 object-contain flex-shrink-0"
              />
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-white leading-tight">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-400">Predictions</p>
              </div>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-6 flex-1 justify-center">
              <Link
                to="/"
                className="px-3 py-2 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-blue-400 bg-blue-400/10 hover:bg-blue-400/20 rounded-lg transition-colors whitespace-nowrap"
              >
                <span className="hidden sm:inline">Today's Predictions</span>
                <span className="sm:hidden">Today</span>
              </Link>
              <Link
                to="/stats"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-blue-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Stats
              </Link>
              <Link
                to="/past-predictions"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-blue-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                History
              </Link>
            </nav>

            <div className="text-right flex-shrink-0">
              <p className="text-sm font-semibold text-slate-300 hidden sm:block">
                {new Date().toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-slate-500">
                {predictions.length} match{predictions.length !== 1 ? "es" : ""}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 3D Hero Slider */}
        <Hero3DSlider
          slides={[
            {
              id: 1,
              image:
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=500&fit=crop",
              title: "Today's Predictions",
              description: "Expert analysis for today's matches with comprehensive odds",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
              title: "Live Match Data",
              description: "Real-time updates and instant prediction changes",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&h=500&fit=crop",
              title: "Multiple Markets",
              description: "Odds and predictions across different betting markets",
            },
          ]}
        />

        {/* Hero Section */}
        <div className="mb-12" style={{ fontSize: "16px", lineHeight: "25px" }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-4">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">
              Daily Predictions
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-3">
            Today's Predictions
          </h2>
          <p className="text-lg text-slate-400 max-w-2xl">
            Expert predictions for today's matches with comprehensive odds
            across multiple markets.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <Loader className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading predictions...</p>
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
                  onClick={fetchPredictions}
                  className="text-sm font-medium text-red-400 hover:text-red-300 mt-2 underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Predictions Grid */}
        {!loading && predictions.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
            {predictions.map((match) => (
              <div
                key={match.id}
                onClick={() =>
                  setSelectedPrediction(
                    selectedPrediction === match.id ? null : match.id,
                  )
                }
                className="group cursor-pointer bg-slate-800 rounded-xl border border-slate-700 hover:border-primary/50 hover:shadow-lg transition-all duration-300 overflow-hidden"
              >
                {/* Match Header */}
                <div className="p-6 pb-4 border-b border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                        {match.competition_name}
                      </span>
                      <p className="text-xs text-slate-500 mt-1">
                        {match.competition_cluster} • {match.season}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-950/50 text-blue-300 text-xs font-medium">
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                      {match.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-200 mt-4">
                    <div className="text-sm font-medium flex-1">
                      {match.home_team}
                    </div>
                    <span className="text-xs text-slate-400 px-2 whitespace-nowrap">
                      {formatTime(match.start_date)}
                    </span>
                    <div className="text-sm font-medium flex-1 text-right">
                      {match.away_team}
                    </div>
                  </div>
                </div>

                {/* Prediction Highlight */}
                <div className="px-6 py-4 bg-gradient-to-r from-primary/10 to-secondary/10">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-300">
                      Our Prediction:
                    </span>
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-primary text-white font-semibold text-sm">
                      <span className="w-2 h-2 rounded-full bg-white" />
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
                          <div className="text-xs font-semibold text-slate-400">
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
                <div className="px-6 py-3 bg-slate-800 border-t border-slate-700">
                  <button className="w-full text-sm font-medium text-primary hover:text-secondary transition-colors">
                    {selectedPrediction === match.id
                      ? "Hide Odds"
                      : "View Full Odds"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && predictions.length === 0 && !error && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              No Predictions Available
            </h3>
            <p className="text-slate-400 mb-6">
              Check back later for today's matches
            </p>
            <button
              onClick={fetchPredictions}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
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
                  <Link to="/" className="hover:text-primary transition-colors">
                    Predictions
                  </Link>
                </li>
                <li>
                  <Link to="/stats" className="hover:text-primary transition-colors">
                    Analytics
                  </Link>
                </li>
                <li>
                  <Link to="/betting-guides" className="hover:text-primary transition-colors">
                    Betting Guides
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/about" className="hover:text-primary transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-primary transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/privacy" className="hover:text-primary transition-colors">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-primary transition-colors">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Follow</h4>
              <ul className="space-y-2 text-sm text-slate-400">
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
