import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { predictionDetailPath, type Prediction } from "@/components/predictions/PredictionCard";
import { basketballKeywords, BASKETBALL_LEAGUES, BASKETBALL_REGIONS } from "@/lib/basketballLeagues";
import { nflKeywords, NFL_LEAGUES } from "@/lib/nflLeagues";
import { espnOddsToPredictions, fetchEspnOdds } from "@/services/espnDirect";

const pages = [
  ["Home", "/"], ["Today's predictions", "/"], ["Sports predictions", "/sports-prediction"],
  ["Basketball predictions", "/basketball"], ["NFL & NCAA football", "/nfl"],
  ["Previous results", "/previous-results"], ["Prediction history", "/past-predictions"],
  ["Performance statistics", "/stats"], ["Live scores", "/live"], ["Accumulators", "/accumulators"],
  ["Sports news", "/news"], ["Betting guides", "/betting-guides"], ["About", "/about"],
  ["Contact", "/contact"], ["Privacy policy", "/privacy"], ["Terms", "/terms"],
] as const;

export default function SiteMap() {
  useSEO({ title: "Site map | ScorePredicted", description: "Browse all ScorePredicted pages, leagues, competitions, regions, match predictions and keyword topics.", keywords: "site map, sports leagues, basketball competitions, NFL leagues, match predictions", canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/sitemap" });
  const [matches, setMatches] = useState<Prediction[]>([]);
  const [matchStatus, setMatchStatus] = useState("Loading available match links…");
  const regions = useMemo(() => BASKETBALL_REGIONS.map((region) => ({ region, leagues: BASKETBALL_LEAGUES.filter((league) => league.region === region) })), []);

  useEffect(() => {
    let active = true;
    void fetchEspnOdds({ sports: ["football", "basketball"], perLeague: 12, days: 10, limit: 48 })
      .then(({ payload }) => {
        if (!active) return;
        const rows = espnOddsToPredictions(payload, "classic");
        const unique = [...new Map(rows.map((row) => [String(row.id), row])).values()];
        setMatches(unique);
        setMatchStatus(unique.length ? `${unique.length} currently discoverable fixtures` : "No upcoming fixtures were returned by the match feeds.");
      })
      .catch(() => { if (active) setMatchStatus("Match links are temporarily unavailable. League and page links remain available."); });
    return () => { active = false; };
  }, []);

  return <main className="space-y-8">
    <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#14243a] to-[#0b1220] p-7 sm:p-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">Explore ScorePredicted</p>
      <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">Site map</h1>
      <p className="mt-3 max-w-3xl leading-7 text-slate-300">Browse every main page, basketball region and league, NFL and NCAA competition, available match link, and coverage keyword. Live match links reflect fixtures currently returned by ESPN feeds.</p>
      <p className="mt-3 text-sm text-slate-400" role="status">{matchStatus}</p>
    </header>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-xl font-bold text-white">All pages</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{pages.map(([label, href]) => <li key={href + label}><Link className="text-emerald-300 hover:text-emerald-200 hover:underline" to={href}>{label}</Link></li>)}</ul>
    </section>

    <section className="space-y-4">
      <div><h2 className="text-xl font-bold text-white">Basketball regions and competitions</h2><p className="mt-1 text-sm text-slate-400">Competition links open the basketball page with that competition selected.</p></div>
      {regions.map(({ region, leagues }) => <div key={region} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h3 className="font-semibold text-orange-200">{region}</h3><ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{leagues.map((league) => <li key={league.id}><Link className="text-sm text-slate-300 hover:text-orange-200 hover:underline" to={`/basketball?league=${encodeURIComponent(league.id)}`}>{league.name} <span className="text-slate-500">· {league.country}</span></Link></li>)}</ul></div>)}
    </section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-xl font-bold text-white">NFL and NCAA competitions</h2><ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{NFL_LEAGUES.map((league) => <li key={league.id}><Link className="text-sm text-slate-300 hover:text-emerald-200 hover:underline" to={`/nfl?competition=${encodeURIComponent(league.id)}&type=${league.leagueType}`}>{league.name} <span className="text-slate-500">· {league.leagueType} / {league.phase}</span></Link></li>)}</ul></section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-xl font-bold text-white">Currently available matches</h2><ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{matches.map((match) => <li key={`${match.id}-${match.leaguePath}`}><Link className="text-sm text-slate-300 hover:text-emerald-200 hover:underline" to={predictionDetailPath(match)}>{match.home_team} vs {match.away_team} <span className="text-slate-500">· {match.competition_name} · {new Date(match.start_date).toLocaleDateString()}</span></Link></li>)}</ul></section>

    <section className="grid gap-5 lg:grid-cols-2">
      <KeywordList heading="Basketball keywords" terms={basketballKeywords()} />
      <KeywordList heading="Football keywords" terms={nflKeywords()} />
    </section>
    <p className="text-xs text-slate-500">This human-readable discovery page complements the XML sitemap at <a className="text-emerald-300 hover:underline" href="/sitemap.xml">/sitemap.xml</a>. Search keywords are listed for discovery; they are not separate sitemap URLs.</p>
  </main>;
}

function KeywordList({ heading, terms }: { heading: string; terms: string[] }) {
  return <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-lg font-bold text-white">{heading}</h2><ul className="mt-3 flex flex-wrap gap-2">{terms.map((term) => <li key={term} className="rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-xs text-slate-400">{term}</li>)}</ul></section>;
}
