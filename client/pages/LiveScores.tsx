import { useState, useEffect } from "react";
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
import { Hero3DSlider } from "@/components/Hero3DSlider";

interface Team {
  id?: number;
  name: string;
  shortName?: string;
  country?: { name: string };
  teamColors?: { primary: string; secondary: string };
}

interface TeamMedia {
  image?: string;
  logo?: string;
  imageUrl?: string;
}

interface LiveMatch {
  id: number;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: {
    current: number;
    display: number;
    period1?: number;
    period2?: number;
  };
  awayScore: {
    current: number;
    display: number;
    period1?: number;
    period2?: number;
  };
  status: {
    description: string;
    type: string;
  };
  tournament: {
    name: string;
    category?: { country?: { name: string } };
  };
  startTimestamp?: number;
  slug?: string;
}

export default function LiveScores() {
  useSEO({
    title: "Live Scores - ScorePredicted | Real-Time Match Updates",
    description:
      "Watch live football scores and match updates. Real-time data from matches happening now.",
    keywords: "live scores, live football, match updates, live results, football today",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/live",
  });

  const [matches, setMatches] = useState<LiveMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [teamLogos, setTeamLogos] = useState<Record<number, string>>({})

  const fetchLiveMatches = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/live-matches");
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const data = await response.json();
      // Transform API response to match our interface
      const transformedMatches = Array.isArray(data) ? data.map((match: any) => ({
        id: match.id,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        status: match.status,
        tournament: match.tournament,
        startTimestamp: match.startTimestamp,
        slug: match.slug,
      })) : [];
      setMatches(transformedMatches);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch live matches");
      console.error("Error fetching live matches:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveMatches();
    const interval = setInterval(fetchLiveMatches, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const inProgress = matches.filter((m) => m.status.type === "inprogress").length;
  const finished = matches.filter((m) => m.status.type === "finished").length;

  const filtered = matches.filter((m) => {
    if (filter === "inprogress") return m.status.type === "inprogress";
    if (filter === "finished") return m.status.type === "finished";
    return true;
  });

  const getStatusColor = (status: string): string => {
    if (status.includes("1st half") || status.includes("2nd half"))
      return "bg-green-500/20 text-green-300 border-green-500/30";
    if (status.includes("Halftime")) return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
    if (status === "finished") return "bg-slate-500/20 text-slate-300 border-slate-500/30";
    return "bg-slate-500/20 text-slate-300 border-slate-500/30";
  };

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
                to="/"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-green-400 hover:bg-slate-800/50 rounded-lg transition-colors"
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
                className="px-3 py-2 text-sm font-semibold text-green-400 bg-green-400/10 rounded-lg"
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
                {inProgress} live • {finished} finished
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
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=500&fit=crop",
              title: "Live Scores",
              description: "Real-time football scores from around the world",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
              title: "Instant Updates",
              description: "Scores update every 30 seconds during matches",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1505521585163-ce8079a90121?w=1200&h=500&fit=crop",
              title: "Global Coverage",
              description: "All major leagues and international competitions",
            },
          ]}
        />

        {/* Hero */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-400/10 border border-green-400/20 mb-4">
            <Zap className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium text-green-400">
              Live Matches
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-3">
            Live Scores
          </h2>
          <p className="text-lg text-slate-300 max-w-2xl">
            Real-time football scores from around the world. Scores update
            every 30 seconds.
          </p>
        </div>

        {/* Live Score Widget */}
        <LiveScoreWidget />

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
                onClick={fetchLiveMatches}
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
                  {matches.length}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  All matches
                </p>
              </div>

              <div className="bg-green-900/20 border border-green-700/50 rounded-xl p-5 hover:border-green-500 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-medium text-green-400 uppercase tracking-wide">
                    Live Now
                  </span>
                </div>
                <div className="text-3xl font-bold text-green-300">{inProgress}</div>
                <p className="text-xs text-green-400/70 mt-1">In progress</p>
              </div>

              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    Finished
                  </span>
                </div>
                <div className="text-3xl font-bold text-slate-300">{finished}</div>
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

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-6">
              {(["all", "inprogress", "finished"] as const).map((f) => (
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
                    : f === "inprogress"
                      ? `Live (${inProgress})`
                      : `Finished (${finished})`}
                </button>
              ))}
            </div>

            {/* Match Cards */}
            <div className="space-y-3">
              {filtered.map((match) => (
                <div
                  key={match.id}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-green-400/30 transition-colors"
                >
                  {/* Top row: League info and status */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                        <Globe className="w-3.5 h-3.5" />
                        {match.tournament.category?.country?.name || "International"} ·{" "}
                        {match.tournament.name}
                      </div>
                    </div>
                    <div className={`px-3 py-1.5 rounded-full text-xs font-bold border ${getStatusColor(match.status.description)}`}>
                      {match.status.description}
                    </div>
                  </div>

                  {/* Match Score */}
                  <div className="flex items-center justify-between gap-4 mb-4">
                    {/* Home Team */}
                    <div className="flex-1 text-center">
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
                        <p className="text-4xl font-bold text-white">
                          {match.homeScore.display}
                        </p>
                      </div>
                    </div>

                    {/* VS */}
                    <div className="text-slate-500 font-semibold text-sm">VS</div>

                    {/* Away Team */}
                    <div className="flex-1 text-center">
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
                        <p className="text-4xl font-bold text-white">
                          {match.awayScore.display}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Period breakdown */}
                  {(match.homeScore.period1 !== undefined || match.homeScore.period2 !== undefined) && (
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
                  )}
                </div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-16">
                <Zap className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-300 mb-2">
                  No {filter} matches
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
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/" className="hover:text-green-400 transition-colors">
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
                  <Link to="/about" className="hover:text-green-400 transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-green-400 transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/privacy" className="hover:text-green-400 transition-colors">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-green-400 transition-colors">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Follow</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a href="#" className="hover:text-green-400 transition-colors">
                    Twitter
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-green-400 transition-colors">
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
