import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Calculator } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import {
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  findFocusGuide,
  focusGuidePath,
  leagueHubPath,
} from "@shared/editorial";
import {
  EditorialCard,
  EditorialFaqs,
  EditorialHero,
  EditorialSections,
  ResponsibleNote,
} from "@/components/editorial/Editorial";
import NotFound from "@/pages/NotFound";

export default function GuideDetail() {
  const { slug = "" } = useParams<{ slug: string }>();
  const guide = findFocusGuide(slug);
  const relatedHubs = useMemo(
    () =>
      LEAGUE_HUBS.filter((hub) => guide?.hubSlugs.includes(hub.slug) ?? false),
    [guide],
  );
  const relatedGuides = useMemo(
    () =>
      guide
        ? FOCUSED_GUIDES.filter(
            (candidate) =>
              candidate.slug !== guide.slug &&
              candidate.hubSlugs.some((hub) => guide.hubSlugs.includes(hub)),
          ).slice(0, 3)
        : [],
    [guide],
  );

  useSEO({
    title: guide
      ? `${guide.title} | ScorePredicted`
      : "Guide Not Found | ScorePredicted",
    description:
      guide?.description ?? "The requested betting guide does not exist.",
    keywords: guide?.keywords.join(", ") ?? "betting guide",
    canonicalUrl: guide
      ? `${SITE_URL}${focusGuidePath(guide.slug)}`
      : undefined,
    noIndex: !guide,
    faqItems: guide?.faqs,
  });

  if (!guide) return <NotFound />;

  return (
    <article className="space-y-8">
      <EditorialHero
        eyebrow={`Focused guide · ${guide.readingTime}`}
        title={guide.title}
        intro={guide.description}
      >
        <div className="flex flex-wrap gap-3">
          {relatedHubs.map((hub) => (
            <Link
              key={hub.slug}
              to={leagueHubPath(hub.slug)}
              className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:border-emerald-400"
            >
              {hub.name} hub
            </Link>
          ))}
          {guide.calculatorPath ? (
            <Link
              to={guide.calculatorPath}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" /> Open the
              calculator
            </Link>
          ) : null}
        </div>
      </EditorialHero>

      <EditorialSections sections={guide.sections} />
      <EditorialFaqs faqs={guide.faqs} />

      {relatedGuides.length ? (
        <section aria-labelledby="related-guide-list">
          <h2
            id="related-guide-list"
            className="font-display text-2xl font-bold text-white"
          >
            Continue learning
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {relatedGuides.map((candidate) => (
              <EditorialCard
                key={candidate.slug}
                to={focusGuidePath(candidate.slug)}
                eyebrow={candidate.readingTime}
                title={candidate.title}
                description={candidate.description}
              />
            ))}
          </div>
        </section>
      ) : null}

      <Link
        to="/betting-guides"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
      >
        <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" /> Back to
        all eight guides
      </Link>
      <ResponsibleNote />
    </article>
  );
}
