import { Link } from "react-router-dom";
import { FileCheck2 } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import {
  MATCH_PREVIEWS,
  findLeagueHub,
  matchPreviewPath,
} from "@shared/editorial";
import {
  EditorialCard,
  EditorialHero,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

export default function MatchPreviewsIndex() {
  useSEO({
    title: "Original match previews and reusable template | ScorePredicted",
    description:
      "Read sourced, original sports match previews built with verified fixture facts, labelled market arithmetic, explicit uncertainty and linked sources.",
    keywords:
      "original match previews, sports preview template, Premier League preview, match analysis",
    canonicalUrl: `${SITE_URL}/match-previews`,
  });

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Original editorial collection"
        title="Match previews with sources attached"
        intro="A persistent, reusable template for original match analysis. Every preview separates verified fixture facts, time-checked market context, editorial questions and explicit uncertainty."
      >
        <Link
          to="/leagues"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
        >
          <FileCheck2 className="h-4 w-4" aria-hidden="true" /> Explore the
          league hubs
        </Link>
      </EditorialHero>

      <section
        aria-labelledby="preview-template-anatomy"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
          Persistent template
        </p>
        <h2
          id="preview-template-anatomy"
          className="mt-2 font-display text-2xl font-bold text-white"
        >
          Five required parts of every preview
        </h2>
        <ol className="mt-5 grid gap-4 text-sm leading-6 text-slate-300 sm:grid-cols-2 lg:grid-cols-5">
          {[
            "Verified fixture and kickoff",
            "Dated market snapshot",
            "Original matchup questions",
            "Explicit uncertainty and status",
            "Linked primary sources",
          ].map((item, index) => (
            <li
              key={item}
              className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
            >
              <span className="font-display text-xl font-bold text-emerald-300">
                {index + 1}
              </span>
              <span className="mt-2 block">{item}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-sm leading-6 text-slate-400">
          Add new entries to the shared editorial collection to reuse the same
          route, metadata, source panel and verification rules. Missing facts
          stay unavailable; the template never fills them with demonstrations.
        </p>
      </section>

      <section aria-labelledby="published-preview-list">
        <h2
          id="published-preview-list"
          className="font-display text-2xl font-bold text-white"
        >
          Published original previews
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {MATCH_PREVIEWS.map((preview) => {
            const hub = findLeagueHub(preview.leagueSlug);
            return (
              <EditorialCard
                key={preview.slug}
                to={matchPreviewPath(preview.slug)}
                eyebrow={`${preview.competition} · published ${preview.publishedDate}`}
                title={preview.title}
                description={preview.description}
                meta={
                  hub
                    ? `Part of the ${hub.name} hub · ESPN event ${preview.espnEventId}`
                    : `ESPN event ${preview.espnEventId}`
                }
              />
            );
          })}
        </div>
      </section>
      <ResponsibleNote />
    </div>
  );
}
