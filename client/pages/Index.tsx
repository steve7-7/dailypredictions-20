import { useState } from "react";
import { TrendingUp, Calendar } from "lucide-react";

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

const SAMPLE_PREDICTIONS: Prediction[] = [
  {
    competition_cluster: "Paraguay",
    prediction: "2",
    status: "pending",
    federation: "CONMEBOL",
    is_expired: false,
    season: "2026 - Apertura",
    id: 405921,
    result: "",
    start_date: "2026-05-11T00:00:00",
    last_update_at: "2026-05-10T16:58:02.154138",
    home_team: "Sportivo Luqueno",
    competition_name: "Primera Division",
    away_team: "Libertad Asuncion",
    market: "classic",
    odds: {
      "1": 3.26,
      "2": 2.15,
      "12": 1.306,
      "X": 3.136,
      "1X": 1.622,
      "X2": 1.282,
    },
  },
  {
    competition_cluster: "Bolivia",
    prediction: "2",
    status: "pending",
    federation: "CONMEBOL",
    is_expired: false,
    season: "2026",
    id: 405902,
    result: "",
    start_date: "2026-05-11T00:30:00",
    last_update_at: "2026-05-10T16:58:02.154138",
    home_team: "Blooming Santa Cruz",
    competition_name: "Primera Division",
    away_team: "Bolivar La Paz",
    market: "classic",
    odds: {
      "1": 3.18,
      "2": 1.882,
      "12": 1.202,
      "X": 3.71,
      "1X": 1.748,
      "X2": 1.274,
    },
  },
  {
    competition_cluster: "Brazil",
    prediction: "1X",
    status: "pending",
    federation: "CONMEBOL",
    is_expired: false,
    season: "2026",
    id: 405904,
    result: "",
    start_date: "2026-05-11T00:30:00",
    last_update_at: "2026-05-10T16:58:02.154138",
    home_team: "Vasco Da Gama RJ",
    competition_name: "Serie A",
    away_team: "Atletico PR",
    market: "classic",
    odds: {
      "1": 1.862,
      "2": 4.306,
      "12": 1.306,
      "X": 3.39,
      "1X": 1.212,
      "X2": 1.908,
    },
  },
  {
    competition_cluster: "Ecuador",
    prediction: "1X",
    status: "pending",
    federation: "CONMEBOL",
    is_expired: false,
    season: "2026",
    id: 405907,
    result: "",
    start_date: "2026-05-11T00:10:00",
    last_update_at: "2026-05-10T16:58:02.154138",
    home_team: "Manta FC",
    competition_name: "Serie A",
    away_team: "Macara Ambato",
    market: "classic",
    odds: {
      "1": 2.706,
      "2": 2.584,
      "12": 1.346,
      "X": 2.984,
      "1X": 1.446,
      "X2": 1.38,
    },
  },
];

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
    default:
      return prediction;
  }
}

export default function Index() {
  const [selectedPrediction, setSelectedPrediction] = useState<number | null>(
    null
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-500">Daily Sports Predictions</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-slate-900">
                {new Date().toLocaleDateString([], {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-slate-500">
                {SAMPLE_PREDICTIONS.length} Matches Today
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

        {/* Predictions Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          {SAMPLE_PREDICTIONS.map((match) => (
            <div
              key={match.id}
              onClick={() =>
                setSelectedPrediction(
                  selectedPrediction === match.id ? null : match.id
                )
              }
              className="group cursor-pointer bg-white rounded-xl border border-slate-200 hover:border-primary/50 hover:shadow-lg transition-all duration-300 overflow-hidden"
            >
              {/* Match Header */}
              <div className="p-6 pb-4 border-b border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {match.competition_name}
                    </span>
                    <p className="text-xs text-slate-400 mt-1">{match.competition_cluster} • {match.season}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-medium">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                    {match.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-700 mt-4">
                  <div className="text-sm font-medium flex-1">{match.home_team}</div>
                  <span className="text-xs text-slate-500 px-2 whitespace-nowrap">
                    {formatTime(match.start_date)}
                  </span>
                  <div className="text-sm font-medium flex-1 text-right">{match.away_team}</div>
                </div>
              </div>

              {/* Prediction Highlight */}
              <div className="px-6 py-4 bg-gradient-to-r from-primary/5 to-secondary/5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Our Prediction:</span>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-primary text-white font-semibold text-sm">
                    <span className="w-2 h-2 rounded-full bg-white" />
                    {getPredictionLabel(match.prediction)}
                  </span>
                </div>
              </div>

              {/* Odds Preview / Expanded */}
              {selectedPrediction === match.id && (
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 animate-in fade-in duration-200">
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">
                    Available Odds
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(match.odds).map(([market, odd]) => (
                      <div
                        key={market}
                        className="bg-white p-2 rounded border border-slate-200 text-center hover:border-primary/50 transition-colors"
                      >
                        <div className="text-xs font-semibold text-slate-600">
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
              <div className="px-6 py-3 bg-white border-t border-slate-100">
                <button className="w-full text-sm font-medium text-primary hover:text-secondary transition-colors">
                  {selectedPrediction === match.id
                    ? "Hide Odds"
                    : "View Full Odds"}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Section */}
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
