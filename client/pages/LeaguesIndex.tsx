import { Link } from "react-router-dom";
import { Calculator, BookOpen } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import { LEAGUE_HUBS, leagueHubPath } from "@shared/editorial";
import {
  EditorialCard,
  EditorialHero,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

export default function LeaguesIndex() {
  useSEO({
    title: "League hubs: Premier League, NFL and NBA | ScorePredicted",
    description:
      "Explore dedicated Premier League, NFL and NBA hubs with current fixtures, real standings, match analysis, guides and calculators.",
    keywords:
      "Premier League hub, NFL hub, NBA hub, league predictions, match analysis",
    canonicalUrl: `${SITE_URL}/leagues`,
  });

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="League intelligence"
        title="Three leagues. One consistent research process."
        intro="Choose a dedicated hub for current ESPN match links, team standings, original analysis and focused guides. Every hub separates verified data from editorial opinion."
      >
        <div className="flex flex-wrap gap-3">
          <Link
            to="/betting-guides"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" /> Browse eight
            guides
          </Link>
          <Link
            to="/calculators"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-emerald-400"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" /> Open
            calculators
          </Link>
        </div>
      </EditorialHero>

      <section
        aria-labelledby="league-hub-list"
        className="grid gap-5 lg:grid-cols-3"
      >
        <h2 id="league-hub-list" className="sr-only">
          Available league hubs
        </h2>
        {LEAGUE_HUBS.map((hub) => (
          <EditorialCard
            key={hub.slug}
            to={leagueHubPath(hub.slug)}
            eyebrow="League hub"
            title={hub.name}
            description={hub.description}
            meta="Fixtures · standings · market context · preview research"
          />
        ))}
      </section>
      <ResponsibleNote />
    </div>
  );
}
