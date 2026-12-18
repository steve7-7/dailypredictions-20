import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Calculator } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { usePrerenderedMatches } from "@/hooks/usePrerenderedMatches";
import { PredictionDetailLink } from "@/components/predictions/PredictionDetailLink";
import { LeagueStandings } from "@/components/editorial/LeagueStandings";
import {
  EditorialCard,
  EditorialFaqs,
  EditorialHero,
  EditorialSections,
  ResponsibleNote,
} from "@/components/editorial/Editorial";
import NotFound from "@/pages/NotFound";
import { SITE_URL } from "@shared/seoRoutes";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  MATCH_PREVIEWS,
  findLeagueHub,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "@shared/editorial";

function selectedOutcomeLabel(match: {
  home_team: string;
  away_team: string;
  prediction: string;
}): string {
  switch (match.prediction) {
    case "1":
      return `${match.home_team} win`;
    case "2":
      return `${match.away_team} win`;
    case "X":
      return "Draw";
    default:
      return match.prediction.startsWith("O ")
        ? `Over ${match.prediction.slice(2)}`
        : match.prediction.startsWith("U ")
          ? `Under ${match.prediction.slice(2)}`
          : match.prediction;
  }
}

function formatKickoff(iso: string): string {
  return `${new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  })}`;
}

export default function LeagueHub() {
  const { slug = "" } = useParams<{ slug: string }>();
  const hub = findLeagueHub(slug);
  const { status, matches } = usePrerenderedMatches();
  const hubMatches = useMemo(
    () =>
      hub
        ? matches.filter((match) => match.leaguePath === hub.espnLeaguePath)
        : [],
    [hub, matches],
  );
  const relatedGuides = useMemo(
    () =>
      hub
        ? FOCUSED_GUIDES.filter((guide) => guide.hubSlugs.includes(hub.slug))
        : [],
    [hub],
  );
  const relatedPreviews = useMemo(
    () =>
      hub
        ? MATCH_PREVIEWS.filter((preview) => preview.leagueSlug === hub.slug)
        : [],
    [hub],
  );

  useSEO({
    title: hub
      ? `${hub.title} | ScorePredicted`
      : "League Not Found | ScorePredicted",
    description: hub?.description ?? "The requested league hub does not exist.",
    keywords: hub?.keywords.join(", ") ?? "league hub",
    canonicalUrl: hub ? `${SITE_URL}${leagueHubPath(hub.slug)}` : undefined,
    noIndex: !hub,
    faqItems: hub?.faqs,
  });

  if (!hub) return <NotFound />;

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Dedicated league hub"
        title={hub.title}
        intro={hub.intro}
      >
        <div className="flex flex-wrap gap-3">
          <Link
            to={hub.boardPath}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
          >
            {hub.boardLabel}{" "}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/match-previews"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-emerald-400"
          >
            Original match previews
          </Link>
        </div>
      </EditorialHero>

      <section
        aria-labelledby="current-match-list"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              Build manifest
            </p>
            <h2
              id="current-match-list"
              className="mt-1 font-display text-2xl font-bold text-white"
            >
              Generated {hub.shortName} match pages
            </h2>
          </div>
          {status === "ready" ? (
            <p className="text-sm text-slate-300">
              {hubMatches.length} eligible{" "}
              {hubMatches.length === 1 ? "match" : "matches"}
            </p>
          ) : null}
        </div>

        <div className="mt-5" aria-live="polite">
          {status === "loading" ? (
            <p className="text-sm text-slate-300">
              Loading the published match manifest…
            </p>
          ) : status === "unavailable" ? (
            <p className="rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-300">
              The match manifest is unavailable. No replacement fixtures or
              prices are shown; use the main board to retry the live feed.
            </p>
          ) : hubMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-300">
              No eligible {hub.shortName} matches were present in this build.
              The evergreen analysis and other league tools remain available
              below.
            </p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {hubMatches.map((match) => {
                const price = match.odds[match.prediction];
                return (
                  <li
                    key={match.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <PredictionDetailLink
                      prediction={match}
                      className="font-semibold text-white hover:text-emerald-300"
                    >
                      {match.home_team} vs {match.away_team}
                    </PredictionDetailLink>
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      <time dateTime={match.start_date}>
                        {formatKickoff(match.start_date)}
                      </time>
                    </p>
                    <p className="mt-3 text-sm text-slate-200">
                      Selected outcome:{" "}
                      <span className="font-semibold text-emerald-300">
                        {selectedOutcomeLabel(match)}
                      </span>
                      {typeof price === "number" && Number.isFinite(price) ? (
                        <span className="ml-2 tabular-nums text-white">
                          {price.toFixed(2)} decimal
                        </span>
                      ) : null}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <LeagueStandings
        leaguePath={hub.espnLeaguePath}
        leagueName={hub.shortName}
      />
      <EditorialSections sections={hub.sections} />

      <section
        aria-labelledby="hub-calculators"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <Calculator className="h-6 w-6 text-emerald-300" aria-hidden="true" />
        <h2
          id="hub-calculators"
          className="mt-3 font-display text-2xl font-bold text-white"
        >
          Inspect the numbers yourself
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {CALCULATOR_ROUTES.map((calculator) => (
            <Link
              key={calculator.slug}
              to={calculator.path}
              className="rounded-xl border border-slate-700 p-4 transition-colors hover:border-emerald-500"
            >
              <span className="font-semibold text-emerald-300">
                {calculator.title}
              </span>
              <span className="mt-2 block text-sm leading-6 text-slate-300">
                {calculator.description}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="related-guides">
        <h2
          id="related-guides"
          className="font-display text-2xl font-bold text-white"
        >
          Focused {hub.shortName} guides
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {relatedGuides.map((guide) => (
            <EditorialCard
              key={guide.slug}
              to={focusGuidePath(guide.slug)}
              eyebrow={guide.readingTime}
              title={guide.title}
              description={guide.description}
            />
          ))}
        </div>
      </section>

      {relatedPreviews.length > 0 ? (
        <section aria-labelledby="league-original-previews">
          <h2
            id="league-original-previews"
            className="font-display text-2xl font-bold text-white"
          >
            Original {hub.shortName} previews
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {relatedPreviews.map((preview) => (
              <EditorialCard
                key={preview.slug}
                to={matchPreviewPath(preview.slug)}
                eyebrow={`Published ${preview.publishedDate}`}
                title={preview.title}
                description={preview.description}
                meta={`ESPN event ${preview.espnEventId} · sources linked`}
              />
            ))}
          </div>
        </section>
      ) : null}

      <EditorialFaqs faqs={hub.faqs} />
      <ResponsibleNote />
    </div>
  );
}
