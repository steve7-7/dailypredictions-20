import { Link } from "react-router-dom";
import { Calculator, Trophy } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import { FOCUSED_GUIDES, focusGuidePath } from "@shared/editorial";
import {
  EditorialCard,
  EditorialHero,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

export default function BettingGuides() {
  useSEO({
    title: "Eight focused sports betting guides | ScorePredicted",
    description:
      "Learn decimal, American and fractional odds, accumulator payouts, implied probability, league research checklists and responsible bankroll records.",
    keywords:
      "betting guides, odds explained, accumulator guide, implied probability, NFL research, NBA analysis, Premier League preview",
    canonicalUrl: `${SITE_URL}/betting-guides`,
  });

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Betting education · eight focused guides"
        title="Understand the numbers before the narrative"
        intro="Practical, original guides to prices, probability, accumulators and league research. Each article links to the relevant hub or calculator and keeps market arithmetic separate from independent opinion."
      >
        <div className="flex flex-wrap gap-3">
          <Link
            to="/calculators"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" /> Open both
            calculators
          </Link>
          <Link
            to="/leagues"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-emerald-400"
          >
            <Trophy className="h-4 w-4" aria-hidden="true" /> Explore league
            hubs
          </Link>
        </div>
      </EditorialHero>

      <section aria-labelledby="focused-guide-list">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              Original education
            </p>
            <h2
              id="focused-guide-list"
              className="mt-1 font-display text-2xl font-bold text-white"
            >
              All eight guides
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            Odds · probability · accumulators · league research · responsible
            play
          </p>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {FOCUSED_GUIDES.map((guide) => (
            <EditorialCard
              key={guide.slug}
              to={focusGuidePath(guide.slug)}
              eyebrow={guide.readingTime}
              title={guide.title}
              description={guide.description}
              meta={
                guide.calculatorPath
                  ? "Includes a related interactive calculator"
                  : "Includes a practical research checklist"
              }
            />
          ))}
        </div>
      </section>
      <ResponsibleNote />
    </div>
  );
}
