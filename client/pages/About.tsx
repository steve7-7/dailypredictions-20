import { BarChart3, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";

export default function About() {
  useSEO({
    title: "About ScorePredicted | Daily Free Sports Predictions",
    description:
      "Learn about ScorePredicted's daily free predictions across football, basketball and American football leagues worldwide, our methodology and responsible betting guidance.",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/about",
  });

  return (
    <article className="mx-auto max-w-5xl">
      <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
          About ScorePredicted
        </p>
        <h1 className="font-display max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Sports insight built to be clear, useful and honest.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-white">
          We publish daily free predictions, odds context, fixtures and
          historical performance for football, basketball and American football
          — bringing the world&apos;s biggest leagues and competitions into one
          focused platform.
        </p>
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <BarChart3 className="mb-4 h-6 w-6 text-emerald-300" />
          <h2 className="font-semibold text-white">Data-led</h2>
          <p className="mt-2 text-sm leading-6 text-white">
            We present available match and market information in a format that
            is easier to compare.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <CheckCircle2 className="mb-4 h-6 w-6 text-sky-300" />
          <h2 className="font-semibold text-white">Transparent</h2>
          <p className="mt-2 text-sm leading-6 text-white">
            Our goal is to keep past picks and their outcomes visible for
            review.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <ShieldCheck className="mb-4 h-6 w-6 text-amber-300" />
          <h2 className="font-semibold text-white">Responsible</h2>
          <p className="mt-2 text-sm leading-6 text-white">
            Predictions are information, never guarantees. Responsible betting
            comes first.
          </p>
        </div>
      </div>

      <div className="mt-10 space-y-8 rounded-3xl border border-slate-800 bg-slate-900/40 p-7 sm:p-10">
        <section>
          <h2 className="font-display text-2xl font-bold text-white">
            What we offer
          </h2>
          <ul className="mt-4 grid gap-3 text-sm text-white sm:grid-cols-2">
            {[
              "Daily free predictions across football, basketball and American football",
              "Live fixtures and match updates",
              "Prediction history and performance views",
              "Market and odds comparison",
              "Accumulator ideas for research",
              "Beginner-friendly betting guides",
              "Coverage of leagues and countries on every continent",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section className="border-t border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-bold text-white">
            Sports, leagues and countries we cover
          </h2>
          <p className="mt-3 text-sm leading-7 text-white">
            Every day we publish free predictions across a wide range of
            competitions. Here is a snapshot of what you can follow on the site.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              {
                title: "Football",
                body: "Daily picks for top leagues in England, Spain, Italy, Germany and France, plus the UEFA Champions League and Europa League, with additional coverage from the USA, Netherlands, Portugal and Mexico.",
              },
              {
                title: "Basketball",
                body: "NBA, WNBA and college basketball in the United States, EuroLeague and EuroCup in Europe, domestic leagues in Spain, Turkey, Italy, Germany and France, the Basketball Africa League, plus competitions across Asia, South America and Australia.",
              },
              {
                title: "American football",
                body: "NFL regular-season and playoff matchups alongside the biggest college football conferences and postseason games.",
              },
              {
                title: "More sports and markets",
                body: "Odds and fixture context for baseball, hockey, tennis and MMA, so you can research a broader slate of events in one place.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <h3 className="font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm leading-7 text-white">
            Our reach is truly international: Europe, North and South America,
            Africa, Asia and Oceania. From the Premier League and the NBA to the
            Basketball Africa League and the Chinese Basketball Association, if
            the competition matters, you will find it covered here.
          </p>
        </section>
        <section className="border-t border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-bold text-white">
            How to use the site
          </h2>
          <p className="mt-3 text-sm leading-7 text-white">
            Start with today&apos;s board, open a match to review available
            odds, then compare the selection with the performance and history
            pages. Check the kickoff time and update timestamp before making any
            decision.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/"
              className="rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              View today&apos;s predictions
            </Link>
            <Link
              to="/stats"
              className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-white hover:border-slate-500"
            >
              Review performance
            </Link>
            <Link
              to="/methodology"
              className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-white hover:border-slate-500"
            >
              Methodology & limitations
            </Link>
          </div>
        </section>
        <section className="border-t border-slate-800 pt-8">
          <h2 className="font-display text-2xl font-bold text-white">
            Responsible betting
          </h2>
          <p className="mt-3 text-sm leading-7 text-white">
            Sports predictions involve uncertainty and can result in financial
            loss. Never chase losses, never bet more than you can afford to
            lose, and follow the laws and age requirements where you live. Past
            performance does not guarantee future results.
          </p>
        </section>
      </div>
    </article>
  );
}
