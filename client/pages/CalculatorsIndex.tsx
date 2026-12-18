import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import { CALCULATOR_ROUTES } from "@shared/editorial";
import {
  EditorialCard,
  EditorialHero,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

export default function CalculatorsIndex() {
  useSEO({
    title: "Free odds and accumulator calculators | ScorePredicted",
    description:
      "Convert decimal, American and fractional odds, calculate implied probability and estimate standard accumulator returns with clear validation.",
    keywords:
      "odds calculator, implied probability calculator, accumulator calculator, parlay payout",
    canonicalUrl: `${SITE_URL}/calculators`,
  });

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Free calculation tools"
        title="Sports betting calculators with visible assumptions"
        intro="Convert prices and inspect potential returns without hidden staking advice. Every tool validates its inputs and explains what its output does—and does not—mean."
      >
        <Link
          to="/betting-guides"
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" /> Read the
          supporting guides
        </Link>
      </EditorialHero>
      <section
        aria-labelledby="calculator-list"
        className="grid gap-5 md:grid-cols-2"
      >
        <h2 id="calculator-list" className="sr-only">
          Available calculators
        </h2>
        {CALCULATOR_ROUTES.map((calculator) => (
          <EditorialCard
            key={calculator.slug}
            to={calculator.path}
            eyebrow="Interactive tool"
            title={calculator.title}
            description={calculator.description}
            meta="Runs locally in your browser; no bet is placed"
          />
        ))}
      </section>
      <ResponsibleNote />
    </div>
  );
}
