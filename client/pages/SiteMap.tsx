import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { basketballKeywords, BASKETBALL_LEAGUES, BASKETBALL_REGIONS } from "@/lib/basketballLeagues";
import { nflKeywords, NFL_LEAGUES } from "@/lib/nflLeagues";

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
  const regions = useMemo(() => BASKETBALL_REGIONS.map((region) => ({ region, leagues: BASKETBALL_LEAGUES.filter((league) => league.region === region) })), []);

  return <main className="space-y-8">
    <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#14243a] to-[#0b1220] p-7 sm:p-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">Explore ScorePredicted</p>
      <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">Site map</h1>
      <p className="mt-3 max-w-3xl leading-7 text-white">Browse every main page, basketball region and league, NFL and NCAA competition, and coverage keyword. Current fixtures and odds remain on the main prediction pages.</p>
    </header>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-xl font-bold text-white">All pages</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{pages.map(([label, href]) => <li key={href + label}><Link className="text-emerald-300 hover:text-emerald-200 hover:underline" to={href}>{label}</Link></li>)}</ul>
    </section>

    <section className="space-y-4">
      <div><h2 className="text-xl font-bold text-white">Basketball regions and competitions</h2><p className="mt-1 text-sm text-white">Competition links open the basketball page with that competition selected.</p></div>
      {regions.map(({ region, leagues }) => <div key={region} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h3 className="font-semibold text-orange-200">{region}</h3><ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{leagues.map((league) => <li key={league.id}><Link className="text-sm text-white hover:text-orange-200 hover:underline" to={`/basketball?league=${encodeURIComponent(league.id)}`}>{league.name} <span className="text-white">· {league.country}</span></Link></li>)}</ul></div>)}
    </section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-xl font-bold text-white">NFL and NCAA competitions</h2><ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{NFL_LEAGUES.map((league) => <li key={league.id}><Link className="text-sm text-white hover:text-emerald-200 hover:underline" to={`/nfl?competition=${encodeURIComponent(league.id)}&type=${league.leagueType}`}>{league.name} <span className="text-white">· {league.leagueType} / {league.phase}</span></Link></li>)}</ul></section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-xl font-bold text-white">Current matches and odds</h2><p className="mt-2 text-sm text-white">Compare fixtures, prices and match context directly on the prediction board. Individual match-detail URLs are not published on the static host.</p><Link className="mt-4 inline-block text-sm text-emerald-300 hover:text-emerald-200 hover:underline" to="/sports-prediction/">Browse the sports prediction board</Link></section>

    <section className="grid gap-5 lg:grid-cols-2">
      <KeywordList heading="Basketball keywords" terms={basketballKeywords()} />
      <KeywordList heading="Football keywords" terms={nflKeywords()} />
    </section>
    <p className="text-xs text-white">This human-readable discovery page complements the XML sitemap at <a className="text-emerald-300 hover:underline" href="/sitemap.xml">/sitemap.xml</a>. Search keywords are listed for discovery; they are not separate sitemap URLs.</p>
  </main>;
}

function KeywordList({ heading, terms }: { heading: string; terms: string[] }) {
  return <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="text-lg font-bold text-white">{heading}</h2><ul className="mt-3 flex flex-wrap gap-2">{terms.map((term) => <li key={term} className="rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-xs text-white">{term}</li>)}</ul></section>;
}
