import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Calendar, ExternalLink, MapPin } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { usePrerenderedMatches } from "@/hooks/usePrerenderedMatches";
import { PredictionDetailLink } from "@/components/predictions/PredictionDetailLink";
import {
  EditorialFaqs,
  EditorialHero,
  EditorialSections,
  ResponsibleNote,
} from "@/components/editorial/Editorial";
import NotFound from "@/pages/NotFound";
import { americanOddsToDecimal } from "@/lib/oddsCalculator";
import { SITE_URL } from "@shared/seoRoutes";
import {
  findLeagueHub,
  findMatchPreview,
  leagueHubPath,
  matchPreviewPath,
} from "@shared/editorial";

function formatKickoff(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function MatchPreviewDetail() {
  const { slug = "" } = useParams<{ slug: string }>();
  const preview = findMatchPreview(slug);
  const hub = findLeagueHub(preview?.leagueSlug);
  const { matches } = usePrerenderedMatches();
  const generatedMatch = useMemo(
    () => matches.find((match) => match.id === preview?.espnEventId),
    [matches, preview],
  );
  const marketDecimal = useMemo(
    () => (preview ? americanOddsToDecimal(preview.marketAmerican) : null),
    [preview],
  );

  useSEO({
    title: preview
      ? `${preview.title} | ScorePredicted`
      : "Preview Not Found | ScorePredicted",
    description:
      preview?.description ??
      "The requested original match preview does not exist.",
    keywords: preview?.keywords.join(", ") ?? "match preview",
    canonicalUrl: preview
      ? `${SITE_URL}${matchPreviewPath(preview.slug)}`
      : undefined,
    noIndex: !preview,
    faqItems: preview?.faqs,
  });

  if (!preview) return <NotFound />;

  const impliedProbability = marketDecimal ? 100 / marketDecimal : null;

  return (
    <article className="space-y-8">
      <EditorialHero
        eyebrow={`Original preview · ${preview.competition}`}
        title={preview.title}
        intro={preview.description}
      >
        <div className="flex flex-wrap gap-3">
          {hub ? (
            <Link
              to={leagueHubPath(hub.slug)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-emerald-400"
            >
              {hub.name} hub{" "}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
          {generatedMatch ? (
            <PredictionDetailLink
              prediction={generatedMatch}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              Open generated match data{" "}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </PredictionDetailLink>
          ) : null}
        </div>
      </EditorialHero>

      <section
        aria-labelledby="verified-fixture"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
          Verified fixture
        </p>
        <h2
          id="verified-fixture"
          className="mt-2 font-display text-2xl font-bold text-white"
        >
          {preview.homeTeam} vs {preview.awayTeam}
        </h2>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              Competition
            </dt>
            <dd className="mt-2 font-semibold text-white">
              {preview.competition}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-500">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Kickoff
            </dt>
            <dd className="mt-2 font-semibold text-white">
              <time dateTime={preview.kickoff}>
                {formatKickoff(preview.kickoff)}
              </time>
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Venue
            </dt>
            <dd className="mt-2 font-semibold text-white">{preview.venue}</dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              ESPN event
            </dt>
            <dd className="mt-2 font-semibold tabular-nums text-white">
              {preview.espnEventId}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              Editorial published
            </dt>
            <dd className="mt-2 font-semibold text-white">
              {formatDate(preview.publishedDate)}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              Market checked
            </dt>
            <dd className="mt-2 font-semibold text-white">
              {formatDate(preview.marketCheckedDate)}
            </dd>
          </div>
        </dl>
        <p className="mt-5 rounded-xl border border-sky-900/60 bg-sky-950/20 p-4 text-sm leading-6 text-sky-100">
          {preview.statusNote}
        </p>
      </section>

      <section
        aria-labelledby="market-snapshot"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-sky-300">
          Time-checked market snapshot
        </p>
        <h2
          id="market-snapshot"
          className="mt-2 font-display text-2xl font-bold text-white"
        >
          Price arithmetic, not a ScorePredicted forecast
        </h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
            <dt className="text-xs text-slate-400">
              {preview.marketSelection} American price
            </dt>
            <dd className="mt-2 text-2xl font-bold text-white">
              {preview.marketAmerican}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
            <dt className="text-xs text-slate-400">Decimal equivalent</dt>
            <dd className="mt-2 text-2xl font-bold text-white">
              {marketDecimal?.toFixed(4) ?? "Unavailable"}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
            <dt className="text-xs text-slate-400">
              Price-implied probability
            </dt>
            <dd className="mt-2 text-2xl font-bold text-sky-300">
              {impliedProbability === null
                ? "Unavailable"
                : `${impliedProbability.toFixed(1)}%`}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
            <dt className="text-xs text-slate-400">Listed total line</dt>
            <dd className="mt-2 text-2xl font-bold text-white">
              O/U {preview.totalLine}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          Source: {preview.marketProvider}, checked on{" "}
          {formatDate(preview.marketCheckedDate)}. Prices may have moved. The
          implied percentage includes any market margin and is not an
          independent estimate.
        </p>
        <Link
          to="/calculators/odds-converter"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
        >
          Check the conversion yourself{" "}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <EditorialSections sections={preview.sections} />

      <section
        aria-labelledby="preview-sources"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
      >
        <h2
          id="preview-sources"
          className="font-display text-2xl font-bold text-white"
        >
          Sources and verification notes
        </h2>
        <ul className="mt-5 space-y-4">
          {preview.sources.map((source) => (
            <li
              key={source.url}
              className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
            >
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 font-semibold text-emerald-300 hover:text-emerald-200"
              >
                {source.label}{" "}
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {source.note}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <EditorialFaqs faqs={preview.faqs} />
      <ResponsibleNote />
    </article>
  );
}
