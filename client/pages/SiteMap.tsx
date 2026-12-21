import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { usePrerenderedMatches } from "@/hooks/usePrerenderedMatches";
import { predictionDetailPath } from "@/lib/prediction";
import {
  basketballKeywords,
  BASKETBALL_LEAGUES,
  BASKETBALL_REGIONS,
} from "@/lib/basketballLeagues";
import { nflKeywords, NFL_LEAGUES } from "@/lib/nflLeagues";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "@shared/editorial";

const pages = [
  ["Home", "/"],
  ["Today's predictions", "/"],
  ["Sports predictions", "/sports-prediction"],
  ["Basketball predictions", "/basketball"],
  ["NFL & NCAA football", "/nfl"],
  ["Previous results", "/previous-results"],
  ["Prediction history", "/past-predictions"],
  ["Performance statistics", "/stats"],
  ["Methodology & data limitations", "/methodology"],
  ["Live scores", "/live"],
  ["Accumulators", "/accumulators"],
  ["Sports news", "/news"],
  ["Betting guides", "/betting-guides"],
  ["League hubs", "/leagues"],
  ["Calculators", "/calculators"],
  ["Match previews", "/match-previews"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy policy", "/privacy"],
  ["Terms", "/terms"],
] as const;

export default function SiteMap() {
  useSEO({
    title: "Site map | ScorePredicted",
    description:
      "Browse all ScorePredicted pages, leagues, competitions, regions, match predictions and keyword topics.",
    keywords:
      "site map, sports leagues, basketball competitions, NFL leagues, match predictions",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/sitemap",
  });
  const regions = useMemo(
    () =>
      BASKETBALL_REGIONS.map((region) => ({
        region,
        leagues: BASKETBALL_LEAGUES.filter(
          (league) => league.region === region,
        ),
      })),
    [],
  );
  const { status: matchStatus, matches, generatedAt } = usePrerenderedMatches();

  return (
    <main className="space-y-8">
      <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#14243a] to-[#0b1220] p-7 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
          Explore ScorePredicted
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
          Site map
        </h1>
        <p className="mt-3 max-w-3xl leading-7 text-white">
          Browse every main page, basketball region and league, NFL and NCAA
          competition, and coverage keyword. Current fixtures and odds remain on
          the main prediction pages.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-xl font-bold text-white">All pages</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map(([label, href]) => (
            <li key={href + label}>
              <Link
                className="text-emerald-300 hover:text-emerald-200 hover:underline"
                to={href}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Basketball regions and competitions
          </h2>
          <p className="mt-1 text-sm text-white">
            Competition links open the basketball page with that competition
            selected.
          </p>
        </div>
        {regions.map(({ region, leagues }) => (
          <div
            key={region}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
          >
            <h3 className="font-semibold text-orange-200">{region}</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {leagues.map((league) => (
                <li key={league.id}>
                  <Link
                    className="text-sm text-white hover:text-orange-200 hover:underline"
                    to={`/basketball?league=${encodeURIComponent(league.id)}`}
                  >
                    {league.name}{" "}
                    <span className="text-white">· {league.country}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-xl font-bold text-white">
          NFL and NCAA competitions
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {NFL_LEAGUES.map((league) => (
            <li key={league.id}>
              <Link
                className="text-sm text-white hover:text-emerald-200 hover:underline"
                to={`/nfl?competition=${encodeURIComponent(league.id)}&type=${league.leagueType}`}
              >
                {league.name}{" "}
                <span className="text-white">
                  · {league.leagueType} / {league.phase}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
        aria-labelledby="editorial-directory-heading"
      >
        <h2
          id="editorial-directory-heading"
          className="text-xl font-bold text-white"
        >
          League hubs, focused guides, calculators and original previews
        </h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold text-emerald-200">League hubs</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {LEAGUE_HUBS.map((hub) => (
                <li key={hub.slug}>
                  <Link
                    className="text-emerald-300 hover:underline"
                    to={leagueHubPath(hub.slug)}
                  >
                    {hub.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-emerald-200">Calculators</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {CALCULATOR_ROUTES.map((calculator) => (
                <li key={calculator.slug}>
                  <Link
                    className="text-emerald-300 hover:underline"
                    to={calculator.path}
                  >
                    {calculator.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-emerald-200">
              Eight focused guides
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {FOCUSED_GUIDES.map((guide) => (
                <li key={guide.slug}>
                  <Link
                    className="text-emerald-300 hover:underline"
                    to={focusGuidePath(guide.slug)}
                  >
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-emerald-200">
              Original match previews
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {MATCH_PREVIEWS.map((preview) => (
                <li key={preview.slug}>
                  <Link
                    className="text-emerald-300 hover:underline"
                    to={matchPreviewPath(preview.slug)}
                  >
                    {preview.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
        aria-labelledby="generated-matches-heading"
      >
        <h2
          id="generated-matches-heading"
          className="text-xl font-bold text-white"
        >
          Generated current match pages
        </h2>
        <p className="mt-2 text-sm text-white">
          These links come directly from the build manifest, so every
          destination has a prerendered file and clean canonical URL.
        </p>
        {matchStatus === "loading" ? (
          <p className="mt-4 text-sm text-white" role="status">
            Loading generated match links…
          </p>
        ) : null}
        {matchStatus === "unavailable" ? (
          <p className="mt-4 text-sm text-white">
            The match manifest is unavailable, so no match links are shown. The
            prediction board remains available below.
          </p>
        ) : null}
        {matchStatus === "ready" && matches.length === 0 ? (
          <p className="mt-4 text-sm text-white">
            No eligible current ESPN matches were generated in this build.
          </p>
        ) : null}
        {matchStatus === "ready" && matches.length > 0 ? (
          <>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => (
                <li
                  key={match.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                >
                  <Link
                    className="text-sm font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
                    to={predictionDetailPath(match)}
                  >
                    {match.home_team} vs {match.away_team}
                  </Link>
                  <p className="mt-1 text-xs text-white">
                    {match.competition_name} ·{" "}
                    <time dateTime={match.start_date}>
                      {new Date(match.start_date).toISOString().slice(0, 10)}{" "}
                      UTC
                    </time>
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-white">
              {matches.length} generated matches · manifest updated{" "}
              <time dateTime={generatedAt ?? ""}>
                {generatedAt ? new Date(generatedAt).toISOString() : "unknown"}
              </time>
            </p>
          </>
        ) : null}
        <Link
          className="mt-4 inline-block text-sm text-emerald-300 hover:text-emerald-200 hover:underline"
          to="/sports-prediction/"
        >
          Browse the sports prediction board
        </Link>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <KeywordList
          heading="Basketball keywords"
          terms={basketballKeywords()}
        />
        <KeywordList heading="Football keywords" terms={nflKeywords()} />
      </section>
      <p className="text-xs text-white">
        This human-readable discovery page complements the XML sitemap at{" "}
        <a className="text-emerald-300 hover:underline" href="/sitemap.xml">
          /sitemap.xml
        </a>
        . Search keywords are listed for discovery; they are not separate
        sitemap URLs.
      </p>
    </main>
  );
}

function KeywordList({ heading, terms }: { heading: string; terms: string[] }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-lg font-bold text-white">{heading}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {terms.map((term) => (
          <li
            key={term}
            className="rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-xs text-white"
          >
            {term}
          </li>
        ))}
      </ul>
    </section>
  );
}
