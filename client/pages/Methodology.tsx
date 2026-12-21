import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";

const sections = [
  {
    id: "sources",
    title: "1. Data sources and fallback behavior",
    body: (
      <>
        <p>
          The public stats and history views first read rows explicitly marked{" "}
          <code>free</code> from the Supabase <code>public.predictions</code>{" "}
          table. The reader also rejects a non-free row defensively if a server
          filter or access policy is misconfigured.
        </p>
        <p>
          This client-side check is not a database security boundary.
          Restrictive row-level security must independently prevent direct
          unfiltered reads of non-free rows; policy remediation is separate from
          these views.
        </p>
        <p>
          If that source fails, the site tries the configured Supabase history
          provider and then the legacy history API. A fallback is labelled and
          earlier errors are available under “Fallback diagnostics.” A
          successful empty primary response remains empty; rows from different
          providers are not silently merged or replaced with demonstrations.
        </p>
        <p>
          Daily fixture and odds pages can use different feeds. Their presence
          does not prove that every daily pick is present in the public history
          table.
        </p>
      </>
    ),
  },
  {
    id: "timestamps",
    title: "2. Timestamps and freshness",
    body: (
      <>
        <p>
          For Supabase rows, the displayed date comes from{" "}
          <code>created_at</code>. It is the database row creation time, not a
          verified publication time, kickoff, odds-capture time, or settlement
          time. Legacy <code>match_dat</code> values retain the provider’s date
          meaning; a legacy <code>created_at</code> fallback is labelled as a
          recorded date. If neither value exists, the row shows “Date
          unavailable.”
        </p>
        <p>
          “Latest source timestamp” describes the newest available row. It is
          not a guarantee that the feed is current, complete, or independently
          audited.
        </p>
      </>
    ),
  },
  {
    id: "statuses",
    title: "3. Outcome statuses",
    body: (
      <>
        <p>Every row receives one canonical status:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Won:</strong> <code>win</code>, <code>won</code>, true, or
            an equivalent successful outcome.
          </li>
          <li>
            <strong>Lost:</strong> <code>loss</code>, <code>lost</code>, false,
            zero, or an equivalent unsuccessful outcome.
          </li>
          <li>
            <strong>Pending:</strong> unsettled, scheduled, or explicitly
            pending.
          </li>
          <li>
            <strong>Void:</strong> void, push, cancelled, or canceled.
          </li>
          <li>
            <strong>Unknown:</strong> missing, malformed, or unrecognized
            outcome information.
          </li>
        </ul>
        <p>
          String values are parsed explicitly. For example, the string{" "}
          <code>"false"</code> is a loss, not a truthy win. Pending, void, and
          unknown rows never count as losses.
        </p>
      </>
    ),
  },
  {
    id: "win-rate",
    title: "4. Win-rate formula",
    body: (
      <p>
        Win rate is <code>won ÷ (won + lost) × 100</code>. Pending, void, and
        unknown rows are excluded from both numerator and denominator. Every
        percentage is accompanied by its settled sample. If there are no settled
        win/loss rows, win rate is unavailable rather than 0%.
      </p>
    ),
  },
  {
    id: "returns",
    title: "5. Recorded profit, staking, and ROI",
    body: (
      <>
        <p>
          Supabase performance rows use a disclosed{" "}
          <strong>flat one-unit</strong>
          staking assumption. With valid decimal odds, a win records{" "}
          <code>odds − 1</code> units of profit and a loss records{" "}
          <code>−1</code>
          unit. A win without valid odds has unavailable profit rather than an
          invented return.
        </p>
        <p>
          “Recorded profit” sums available settled profit values and shows how
          many settled rows supplied them. ROI is calculated only over rows with
          both profit and a positive stake:
        </p>
        <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-emerald-200">
          ROI = sum(sample profit) ÷ sum(sample stake) × 100
        </pre>
        <p>
          Legacy rows need an explicit stake value before they enter ROI. Rows
          missing profit or stake are excluded from that calculation, and the
          ROI sample is shown beside the percentage. Pending, void, and unknown
          rows do not add ROI stake.
        </p>
        <p>
          These figures do not include closing-line value, bookmaker limits,
          taxes, commissions, slippage, or a verification that every displayed
          price was actually available to every user.
        </p>
      </>
    ),
  },
  {
    id: "value-edge",
    title: "6. “Vs market” value-edge labels",
    body: (
      <>
        <p>
          Where the prediction card shows a value-edge label, the current code
          uses:
        </p>
        <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-emerald-200">
          implied % = round(100 ÷ decimal odds){`\n`}
          edge points = round(model confidence − implied %)
        </pre>
        <p>
          The label appears when the absolute difference is at least five
          points. Raw implied probability can include bookmaker margin, and the
          feed’s confidence value is not necessarily a calibrated probability.
          This difference is <strong>not</strong> expected value, a Kelly stake,
          or a recommendation to bet.
        </p>
      </>
    ),
  },
  {
    id: "limitations",
    title: "7. Current record limitations",
    body: (
      <>
        <p>
          The present public Supabase schema does not store all fields needed
          for a complete audit. In particular, it lacks:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            verified publication, kickoff, odds-capture, closing, and settlement
            timestamps;
          </li>
          <li>
            separate market and selection fields, sport, league, and country;
          </li>
          <li>
            opening and closing prices, full-time score, and result-source
            references;
          </li>
          <li>
            tipster identity, correction history, and withdrawn-pick reasons.
          </li>
        </ul>
        <p>
          These fields remain unavailable instead of being inferred. The public
          record can therefore be small or incomplete, and its percentages are
          descriptive of the available rows only.
        </p>
        <p>
          An append-only prediction ledger, correction log, CSV export, and
          independent result verification are planned foundation work; they are
          not claimed as already completed.
        </p>
      </>
    ),
  },
  {
    id: "responsible-use",
    title: "8. Responsible use",
    body: (
      <p>
        Predictions and statistics are informational, never guarantees. Past
        performance does not guarantee future accuracy or profit. Never chase
        losses or stake money you cannot afford to lose. Follow the age
        requirements and gambling laws where you live.
      </p>
    ),
  },
];

export default function Methodology() {
  useSEO({
    title: "Prediction Methodology & Data Limitations | ScorePredicted",
    description:
      "Read ScorePredicted's prediction history sources, outcome statuses, win-rate and ROI formulas, value-edge definition, timestamps, and current data limitations.",
    keywords:
      "prediction methodology, betting statistics methodology, ROI formula, win rate sample, prediction data limitations",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/methodology",
  });

  return (
    <article className="mx-auto max-w-5xl pb-12">
      <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
          Methodology · Version 1 · 2026-12-18
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Prediction methodology & data limitations
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-slate-200">
          This page explains how the current public history and performance
          views transform source rows into statuses and aggregates. It is a
          product specification for those views, not an independent audit or a
          claim that the underlying record is complete.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/stats"
            className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"
          >
            View performance record
          </Link>
          <Link
            to="/past-predictions"
            className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-slate-400"
          >
            Inspect prediction history
          </Link>
        </div>
      </header>

      <nav
        className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
        aria-label="Methodology sections"
      >
        <h2 className="font-semibold text-white">On this page</h2>
        <ol className="mt-3 grid gap-2 text-sm text-emerald-300 sm:grid-cols-2">
          {sections.map((section) => (
            <li key={section.id}>
              <a className="hover:underline" href={`#${section.id}`}>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-6 space-y-6">
        {sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-24 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
          >
            <h2 className="font-display text-2xl font-bold text-white">
              {section.title}
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-slate-200">
              {section.body}
            </div>
          </section>
        ))}
      </div>

      <footer className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-7 text-slate-300">
        <h2 className="font-semibold text-white">Change log</h2>
        <p className="mt-2">
          <strong className="text-white">2026-12-18 · Version 1:</strong>{" "}
          documented the free-only public reader, canonical outcome statuses,
          settled-sample win rate, stake-aware ROI coverage, source timestamps,
          and the existing value-edge calculation.
        </p>
      </footer>
    </article>
  );
}
