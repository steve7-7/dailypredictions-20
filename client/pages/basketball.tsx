import { useCallback, useEffect, useState } from "react";
import { CalendarDays, RefreshCw, Trophy } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PredictionCard, type Prediction } from "@/components/predictions/PredictionCard";
import { useSEO } from "@/hooks/useSEO";
import { espnOddsToPredictions, fetchEspnOdds } from "@/services/espnDirect";
import { basketballKeywords, BASKETBALL_LEAGUES, BASKETBALL_REGIONS, findBasketballLeague, type BasketballRegion } from "@/lib/basketballLeagues";

export default function Basketball() {
  const [searchParams] = useSearchParams();
  const initialLeagueId = searchParams.get("league") || "all";
  const initialLeague = findBasketballLeague(initialLeagueId);
  const keywords = basketballKeywords();
  const [region, setRegion] = useState<"all" | BasketballRegion>(initialLeague?.region ?? "all");
  const [leagueId, setLeagueId] = useState(initialLeagueId);
  const [keywordMessage, setKeywordMessage] = useState("");
  const selectedLeague = findBasketballLeague(leagueId);
  const availableLeagues = region === "all" ? BASKETBALL_LEAGUES : BASKETBALL_LEAGUES.filter((league) => league.region === region);
  useSEO({
    title: "Basketball Predictions, Scores, Standings and Schedules | ScorePredicted",
    description: "Browse basketball predictions, fixtures, scores, schedules and standings across leagues worldwide.",
    keywords: keywords.join(", "),
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/basketball",
  });

  const [date, setDate] = useState("");
  const [games, setGames] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const activateKeyword = (term: string) => {
    const needle = term.toLowerCase();
    const league = BASKETBALL_LEAGUES.find((item) => item.name.toLowerCase() === needle || item.keywords?.some((keyword) => keyword.toLowerCase() === needle) || (!item.ambiguousShort && [`${item.short.toLowerCase()} scores`, `${item.short.toLowerCase()} standings`].includes(needle)));
    if (league) {
      setRegion(league.region);
      setLeagueId(league.id);
      setKeywordMessage(`Showing ESPN fixtures for ${league.name}.`);
    } else {
      setRegion("all");
      setLeagueId("all");
      setKeywordMessage(`Showing available ESPN basketball fixtures for “${term}”.`);
    }
  };

  const loadGames = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const ESPN_PATHS: Record<string, string> = { nba: "basketball/nba", wnba: "basketball/wnba", "ncaa-basketball": "basketball/mens-college-basketball", "nbl-australia": "basketball/nbl", "nba-g-league": "basketball/nba-development" };
      const path = selectedLeague ? ESPN_PATHS[selectedLeague.id] : undefined;
      const { payload } = await fetchEspnOdds({ sports: ["basketball"], ...(path ? { leagues: [path] } : {}), perLeague: 12, days: 10, limit: 48 });
      const rows = espnOddsToPredictions(payload, "classic");
      const selected = rows.filter((game) => {
        const stamp = Date.parse(game.start_date);
        if (!Number.isFinite(stamp) || (date && new Date(stamp).toISOString().slice(0, 10) !== date)) return false;
        if (selectedLeague && !path) return game.competition_name.toLowerCase().includes(selectedLeague.name.toLowerCase()) || game.competition_name.toLowerCase().includes(selectedLeague.short.toLowerCase());
        return true;
      });
      setGames(selected);
      if (selected.length === 0 && payload.warnings.length > 0) setError("Basketball fixtures are temporarily unavailable. Please try again.");
    } catch {
      setGames([]);
      setError("We couldn't load basketball fixtures right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [date, leagueId]);

  useEffect(() => { void loadGames(); }, [loadGames]);

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "Basketball leagues and competitions", itemListElement: BASKETBALL_LEAGUES.map((league, index) => ({ "@type": "ListItem", position: index + 1, name: league.name, url: `https://dailyfreepredictions.hyper.co.ke/basketball?league=${league.id}` })) }) }} />
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] via-[#0e1b2d] to-[#0b1220] p-6 shadow-2xl sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-orange-400/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-orange-200"><Trophy className="h-3.5 w-3.5" /> Courtside picks</span>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">Basketball <span className="text-orange-300">Predictions</span></h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">Explore basketball matchups, scores and available odds across global competitions. Choose a region, league or date to browse the fixtures.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label htmlFor="basketball-region" className="sr-only">Filter by region</label>
            <select id="basketball-region" value={region} onChange={(event) => { setRegion(event.target.value as "all" | BasketballRegion); setLeagueId("all"); }} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"><option value="all">All regions</option>{BASKETBALL_REGIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            <label htmlFor="basketball-league" className="sr-only">Filter by competition</label>
            <select id="basketball-league" value={leagueId} onChange={(event) => { setLeagueId(event.target.value); setKeywordMessage(""); }} className="max-w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"><option value="all">All competitions</option>{availableLeagues.map((league) => <option key={league.id} value={league.id}>{league.name} · {league.country}</option>)}</select>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label htmlFor="basketball-date" className="sr-only">Select game date</label>
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-300"><CalendarDays className="h-4 w-4 text-orange-300" /><input id="basketball-date" aria-label="Optional date filter; leave empty to show all available dates" type="date" value={date} onChange={(event) => setDate(event.target.value)} className="bg-transparent text-sm text-white outline-none" /></span>
            {date && <button type="button" onClick={() => setDate("")} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:text-white">All dates</button>}
            <button type="button" onClick={() => void loadGames()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-orange-300 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-orange-200 disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh games</button>
            <span className="text-sm text-slate-400">{games.length} {games.length === 1 ? "game" : "games"} listed</span>
          </div>
        </div>
      </section>

      {keywordMessage && <p role="status" className="text-sm text-orange-200">{keywordMessage}</p>}
      {error && <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">{error}</div>}
      {loading ? (
        <div role="status" aria-label="Loading basketball games" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />)}<span className="sr-only">Loading basketball games</span></div>
      ) : games.length ? (
        <section aria-label="Basketball predictions" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{games.map((game) => <PredictionCard key={`${game.id}-${game.competition_name}`} prediction={game} />)}</section>
      ) : !error ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-6 py-12 text-center"><Trophy className="mx-auto h-8 w-8 text-slate-500" /><h2 className="mt-4 text-lg font-bold text-white">No basketball games on this date</h2><p className="mt-2 text-sm text-slate-400">Try another date to browse available fixtures.</p></div>
      ) : null}
      <section aria-labelledby="basketball-coverage-heading" className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h2 id="basketball-coverage-heading" className="text-sm font-bold text-white">Explore basketball coverage</h2>
        <p className="mt-1 text-xs text-slate-500">Click a league or standings keyword to filter the available ESPN fixtures.</p>
        <ul className="mt-3 flex flex-wrap gap-2">{keywords.map((keyword) => <li key={keyword}><button type="button" onClick={() => activateKeyword(keyword)} className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300 transition hover:border-orange-300/50 hover:bg-orange-300/10 hover:text-orange-200">{keyword}</button></li>)}</ul>
      </section>
      <p className="text-center text-xs text-slate-500">Predictions and odds are informational and can change. Please bet responsibly.</p>
    </div>
  );
}
