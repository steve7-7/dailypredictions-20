import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, RefreshCw, Trophy } from "lucide-react";
import { PredictionCard, type Prediction } from "@/components/predictions/PredictionCard";
import { useSEO } from "@/hooks/useSEO";
import { espnOddsToPredictions, fetchEspnOdds } from "@/services/espnDirect";
import { findNflLeague, nflKeywords, nflLeaguesFor, NFL_LEAGUE_TYPES, NFL_LEAGUES } from "@/lib/nflLeagues";

export default function NFL() {
  const [searchParams] = useSearchParams();
  const initialLeagueId = searchParams.get("competition") || "all";
  const initialType = searchParams.get("type");
  const initialLeague = findNflLeague(initialLeagueId);
  const keywords = useMemo(nflKeywords, []);
  useSEO({
    title: "NFL & NCAA Football Predictions, Scores and Standings | ScorePredicted",
    description: "Browse NFL and NCAA FBS football predictions, schedules, scores, results and standings across league phases and conferences.",
    keywords: keywords.join(", "),
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/nfl",
  });

  const [date, setDate] = useState("");
  const [leagueType, setLeagueType] = useState<"NFL" | "NCAA" | "all">(initialLeague?.leagueType ?? (initialType === "NFL" || initialType === "NCAA" ? initialType : "all"));
  const [leagueId, setLeagueId] = useState(initialLeagueId);
  const leagues = nflLeaguesFor(leagueType);
  const selectedLeague = findNflLeague(leagueId);
  const leagueKeyword = selectedLeague?.short.toLowerCase() ?? "";
  const keywordList = keywords;
  const chooseCoverage = (keyword: string) => {
    const term = keyword.toLowerCase();
    const match = NFL_LEAGUES.find((league) => league.name.toLowerCase() === term || league.short.toLowerCase() === term || `${league.short.toLowerCase()} scores` === term || league.keywords?.some((item) => item.toLowerCase() === term));
    if (match) {
      setLeagueType(match.leagueType);
      setLeagueId(match.id);
    } else if (term.includes("ncaa") || term.includes("college") || term.includes("cfp") || term.includes("bowl")) {
      setLeagueType("NCAA");
      setLeagueId("all");
    } else if (term.includes("nfl") || term.includes("super bowl") || term.includes("pro bowl")) {
      setLeagueType("NFL");
      setLeagueId("all");
    } else {
      setLeagueType("all");
      setLeagueId("all");
    }
  };
  const [games, setGames] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGames = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const requestedLeagues = leagueType === "all"
        ? ["football/nfl", "football/college-football"]
        : [leagueType === "NFL" ? "football/nfl" : "football/college-football"];
      const results = await Promise.all(requestedLeagues.map((league) => fetchEspnOdds({ sports: ["football"], leagues: [league], perLeague: 12, days: 10, limit: 48 })));
      const rows = results.flatMap(({ payload }) => espnOddsToPredictions(payload, "classic"));
      const selected = rows.filter((game) => {
        const stamp = Date.parse(game.start_date);
        if (!Number.isFinite(stamp) || (date && new Date(stamp).toISOString().slice(0, 10) !== date)) return false;
        if (leagueType !== "NCAA" || !selectedLeague || selectedLeague.id === "college-football-playoff" || selectedLeague.id === "bowl-games") return true;
        const competition = game.competition_name.toLowerCase();
        return competition.includes(leagueKeyword) || competition.includes(selectedLeague.upstream.toLowerCase());
      });
      setGames(selected);
      if (selected.length === 0 && results.every(({ payload }) => payload.warnings.length > 0)) setError("Football fixtures are temporarily unavailable. Please try again.");
    } catch {
      setGames([]);
      setError("We couldn't load NFL fixtures right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [date, leagueType, leagueKeyword, selectedLeague]);

  useEffect(() => { void loadGames(); }, [loadGames]);

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "NFL and NCAA FBS football competitions", itemListElement: leagues.map((league, index) => ({ "@type": "ListItem", position: index + 1, name: league.name, url: `https://dailyfreepredictions.hyper.co.ke/nfl?competition=${league.id}` })) }) }} />
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#142b22] via-[#10231c] to-[#0b1220] p-6 shadow-2xl sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-200"><Trophy className="h-3.5 w-3.5" /> Gridiron picks</span>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">NFL &amp; NCAA <span className="text-emerald-300">Football</span></h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">Explore NFL and NCAA FBS matchups, schedules, scores and predictions. Choose a competition and date to browse available games.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3" role="group" aria-label="Select football league type">
            {[{ value: "all", label: "All football" }, ...NFL_LEAGUE_TYPES].map((type) => <button key={type.value} type="button" aria-pressed={leagueType === type.value} onClick={() => { setLeagueType(type.value as "NFL" | "NCAA" | "all"); const first = type.value === "all" ? null : nflLeaguesFor(type.value as "NFL" | "NCAA")[0]; setLeagueId(first?.id ?? "all"); }} className={`rounded-lg px-4 py-2 text-sm font-bold ${leagueType === type.value ? "bg-emerald-300 text-slate-950" : "border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"}`}>{type.label}</button>)}
            <label htmlFor="nfl-competition" className="sr-only">Select competition</label>
            <select id="nfl-competition" value={leagueId} onChange={(event) => setLeagueId(event.target.value)} className="max-w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white">
              <option value="all">All competitions</option>
              {leagues.map((league) => <option key={league.id} value={league.id}>{league.name}</option>)}
            </select>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label htmlFor="nfl-date" className="sr-only">Select game date</label>
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-300"><CalendarDays className="h-4 w-4 text-emerald-300" /><input id="nfl-date" aria-label="Filter by date; leave empty for all dates" type="date" value={date} onChange={(event) => setDate(event.target.value)} className="bg-transparent text-sm text-white outline-none" /></span>
            {date && <button type="button" onClick={() => setDate("")} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:text-white">All dates</button>}
            <button type="button" onClick={() => void loadGames()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-200 disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh games</button>
            <span className="text-sm text-slate-400">{games.length} {games.length === 1 ? "game" : "games"} listed</span>
          </div>
        </div>
      </section>

      {error && <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">{error}</div>}
      {loading ? (
        <div role="status" aria-label="Loading NFL games" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />)}<span className="sr-only">Loading NFL games</span></div>
      ) : games.length ? (
        <section aria-label="NFL predictions" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{games.map((game) => <PredictionCard key={`${game.id}-${game.competition_name}`} prediction={game} />)}</section>
      ) : !error ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-6 py-12 text-center"><Trophy className="mx-auto h-8 w-8 text-slate-500" /><h2 className="mt-4 text-lg font-bold text-white">No NFL games on this date</h2><p className="mt-2 text-sm text-slate-400">Try another date to browse available fixtures.</p></div>
      ) : null}
      <section aria-labelledby="football-keywords-heading" className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h2 id="football-keywords-heading" className="text-sm font-bold text-white">Explore football coverage</h2>
        <p className="mt-1 text-xs text-slate-500">Select a topic to load its NFL or NCAA fixtures from ESPN.</p>
        <ul className="mt-3 flex flex-wrap gap-2">{keywordList.map((keyword) => <li key={keyword}><button type="button" onClick={() => chooseCoverage(keyword)} aria-label={`Show fixtures for ${keyword}`} className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300 transition hover:border-emerald-400/50 hover:bg-emerald-400/10 hover:text-emerald-200">{keyword}</button></li>)}</ul>
      </section>
      <p className="text-center text-xs text-slate-500">Predictions and odds are informational and can change. Please bet responsibly.</p>
    </div>
  );
}
