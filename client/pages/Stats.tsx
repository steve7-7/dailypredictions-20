import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Database,
  Loader,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { TeamStandingsPanel } from "@/components/stats/TeamStandingsPanel";
import {
  HISTORY_SOURCE_LABELS,
  summarizeByMarket,
  summarizePredictionHistory,
} from "@/lib/predictionHistory";
import {
  fetchPredictionHistory,
  type PredictionHistoryResult,
} from "@/services/predictionHistory";

function percent(value: number | null, signed = false): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${signed && value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function units(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}u`;
}

function timestamp(value: string | null): string {
  if (!value) return "No dated source rows";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid source timestamp";
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function SummaryCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5">
      <p className="text-sm font-medium text-slate-300">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-white">{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-400">{note}</p>
    </div>
  );
}

export default function Stats() {
  useSEO({
    title: "Prediction Record & Performance Stats | ScorePredicted",
    description:
      "Review the available ScorePredicted prediction record with settled samples, pending picks, win rate, recorded profit, ROI coverage, sources, and methodology.",
    keywords:
      "prediction statistics, prediction history, win rate sample, betting ROI, sports prediction record",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/stats",
  });

  const [record, setRecord] = useState<PredictionHistoryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    setRecord(null);

    fetchPredictionHistory(controller.signal)
      .then((result) => {
        if (active) setRecord(result);
      })
      .catch((reason: unknown) => {
        if (!active || controller.signal.aborted) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "Prediction performance could not be loaded",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retry]);

  const matches = useMemo(() => record?.matches ?? [], [record]);
  const summary = useMemo(() => summarizePredictionHistory(matches), [matches]);
  const markets = useMemo(() => summarizeByMarket(matches), [matches]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section
          className="mb-8 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="stats-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
            Public prediction record
          </p>
          <h1
            id="stats-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Prediction performance
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-200">
            Review the available stored picks alongside their settled sample,
            pending states, source coverage, and staking assumptions. Missing
            data is shown as unavailable—not zero—and past performance never
            guarantees a future result.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/past-predictions"
              className="rounded-xl bg-blue-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-blue-300"
            >
              Inspect individual picks
            </Link>
            <Link
              to="/methodology"
              className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:border-slate-400"
            >
              Read methodology & limitations
            </Link>
          </div>
        </section>

        {loading && (
          <div
            className="flex items-center justify-center gap-3 py-16 text-white"
            role="status"
            aria-live="polite"
          >
            <Loader className="h-7 w-7 animate-spin text-blue-400" />
            <span>Loading the public prediction record…</span>
          </div>
        )}

        {error && !loading && (
          <div className="mb-8 rounded-xl border border-red-900/60 bg-red-950/30 p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div>
                <h2 className="font-semibold text-red-200">
                  Performance record unavailable
                </h2>
                <p className="mt-1 text-sm leading-6 text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-red-300 underline"
                >
                  <RefreshCw className="h-4 w-4" /> Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && record && matches.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center">
            <BarChart3 className="mx-auto mb-4 h-12 w-12 text-slate-400" />
            <h2 className="text-lg font-semibold text-white">
              No public prediction rows yet
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-300">
              {HISTORY_SOURCE_LABELS[record.source]} returned an empty record.
              No demonstration figures have been substituted.
            </p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        )}

        {!loading && !error && record && matches.length > 0 && (
          <>
            <section
              className="mb-6 rounded-2xl border border-slate-700 bg-slate-900/70 p-5"
              aria-labelledby="source-coverage-title"
            >
              <div className="flex items-start gap-3">
                <Database className="mt-1 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <h2
                    id="source-coverage-title"
                    className="font-semibold text-white"
                  >
                    Source and coverage
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-300">
                    <strong className="text-white">
                      {HISTORY_SOURCE_LABELS[record.source]}
                    </strong>{" "}
                    · {summary.total} stored public row
                    {summary.total === 1 ? "" : "s"} · Latest source timestamp:{" "}
                    {timestamp(summary.latestTimestamp)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-amber-200">
                    This is the available source record, not a verified complete
                    all-time archive.
                    {record.source === "supabase-table" &&
                      " Only rows explicitly marked free are read from the public Supabase table."}
                  </p>
                  {record.warnings.length > 0 && (
                    <details className="mt-3 text-sm text-amber-200">
                      <summary className="cursor-pointer font-semibold">
                        Fallback diagnostics ({record.warnings.length})
                      </summary>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5">
                        {record.warnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            </section>

            <section aria-label="Prediction record summary">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <SummaryCard
                  label="Stored public picks"
                  value={summary.total.toLocaleString()}
                  note="Every row returned by the selected source"
                />
                <SummaryCard
                  label="Settled win/loss sample"
                  value={summary.settled.toLocaleString()}
                  note={`${summary.won} won · ${summary.lost} lost`}
                />
                <SummaryCard
                  label="Win rate"
                  value={percent(summary.winRate)}
                  note={
                    summary.settled > 0
                      ? `${summary.won} wins ÷ ${summary.settled} settled picks; pending, void and unknown excluded`
                      : "No settled win/loss rows"
                  }
                />
                <SummaryCard
                  label="Unresolved / other states"
                  value={(
                    summary.pending +
                    summary.void +
                    summary.unknown
                  ).toLocaleString()}
                  note={`${summary.pending} pending · ${summary.void} void · ${summary.unknown} unknown`}
                />
                <SummaryCard
                  label="Recorded profit"
                  value={units(summary.totalProfit)}
                  note={`${summary.profitSamples} of ${summary.settled} settled rows have profit data`}
                />
                <SummaryCard
                  label="Flat-stake ROI"
                  value={percent(summary.roi, true)}
                  note={
                    summary.roiSamples > 0
                      ? `${summary.roiSamples} of ${summary.roiEligible} settled rows · ${summary.totalStaked.toFixed(1)} units staked in this sample`
                      : "No settled rows with both profit and stake data"
                  }
                />
              </div>
              {summary.settled < 30 && (
                <p className="mt-4 rounded-xl border border-amber-800/60 bg-amber-950/20 p-4 text-sm leading-6 text-amber-200">
                  Only {summary.settled} settled win/loss pick
                  {summary.settled === 1 ? " is" : "s are"} available. This
                  sample is too small to support a reliable long-term accuracy
                  or profitability conclusion.
                </p>
              )}
            </section>

            <section
              className="mt-8 overflow-hidden rounded-2xl border border-slate-700 bg-slate-800/50"
              aria-labelledby="market-record-title"
            >
              <div className="border-b border-slate-700 p-5">
                <h2
                  id="market-record-title"
                  className="text-xl font-bold text-white"
                >
                  Record by stored pick/market label
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-300">
                  The current public table does not separate market from
                  selection, so these groups use its prediction label exactly as
                  stored.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-300">
                    <tr>
                      <th className="px-5 py-3">Pick/market</th>
                      <th className="px-4 py-3">Stored</th>
                      <th className="px-4 py-3">Won</th>
                      <th className="px-4 py-3">Lost</th>
                      <th className="px-4 py-3">Pending</th>
                      <th className="px-4 py-3">Void / unknown</th>
                      <th className="px-4 py-3">Win rate</th>
                      <th className="px-5 py-3">ROI sample</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {markets.map(({ label, summary: market }) => (
                      <tr key={label} className="text-slate-200">
                        <th className="px-5 py-4 font-semibold text-white">
                          {label}
                        </th>
                        <td className="px-4 py-4 tabular-nums">
                          {market.total}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-emerald-300">
                          {market.won}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-red-300">
                          {market.lost}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-amber-300">
                          {market.pending}
                        </td>
                        <td className="px-4 py-4 tabular-nums">
                          {market.void} / {market.unknown}
                        </td>
                        <td className="px-4 py-4 tabular-nums">
                          {percent(market.winRate)}
                          <span className="block text-xs text-slate-400">
                            n={market.settled}
                          </span>
                        </td>
                        <td className="px-5 py-4 tabular-nums">
                          {percent(market.roi, true)}
                          <span className="block text-xs text-slate-400">
                            {market.roiSamples}/{market.roiEligible} with stake
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section
              className="mt-8 grid gap-4 md:grid-cols-3"
              aria-label="How to read these statistics"
            >
              {[
                {
                  title: "Win rate",
                  body: "Wins divided by settled win/loss rows only. Pending, void, and unknown outcomes remain visible but never count as losses.",
                },
                {
                  title: "Profit and ROI",
                  body: "Supabase rows use a disclosed one-unit stake. ROI includes only rows with both profit and stake data; its sample is shown beside the percentage.",
                },
                {
                  title: "Unavailable data",
                  body: "Missing odds, scores, fair prices, timestamps, or results are not estimated. Review the methodology before comparing these figures with other sites.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-700 bg-slate-800/50 p-5"
                >
                  <h2 className="font-semibold text-white">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {item.body}
                  </p>
                </div>
              ))}
            </section>
          </>
        )}

        <TeamStandingsPanel />
      </div>
    </main>
  );
}
