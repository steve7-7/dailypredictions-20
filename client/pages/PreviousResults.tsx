import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  getPredictionStatus,
  HISTORY_SOURCE_LABELS,
  sortHistoryNewest,
  summarizePredictionHistory,
  type PredictionStatus,
} from "@/lib/predictionHistory";
import {
  fetchPredictionHistory,
  type PredictionHistoryResult,
} from "@/services/predictionHistory";

type ResultFilter = "all" | "won" | "lost" | "void";

function percent(value: number | null, signed = false): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${signed && value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function profit(value: number | null): string {
  return value !== null && Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${value.toFixed(1)}u`
    : "—";
}

function date(value: string): string {
  const parsed = new Date(value);
  return !value || Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : parsed.toLocaleDateString([], {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export default function PreviousResults() {
  useSEO({
    title: "Previous Prediction Results | ScorePredicted",
    description:
      "Review settled ScorePredicted prediction rows with explicit won, lost, and void statuses, settled-sample win rate, and stake-aware ROI coverage.",
    keywords:
      "prediction results, football tips results, settled predictions, win rate tracker",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/previous-results",
  });

  const [record, setRecord] = useState<PredictionHistoryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<ResultFilter>("all");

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
          reason instanceof Error ? reason.message : "Failed to fetch results",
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

  const allMatches = useMemo(
    () => sortHistoryNewest(record?.matches ?? []),
    [record],
  );
  const allSummary = useMemo(
    () => summarizePredictionHistory(allMatches),
    [allMatches],
  );
  const matches = useMemo(
    () =>
      allMatches.filter((match) => {
        const status = getPredictionStatus(match);
        return status === "won" || status === "lost" || status === "void";
      }),
    [allMatches],
  );
  const summary = useMemo(() => summarizePredictionHistory(matches), [matches]);
  const filtered = useMemo(
    () =>
      filter === "all"
        ? matches
        : matches.filter((match) => getPredictionStatus(match) === filter),
    [matches, filter],
  );

  return (
    <div className="mx-auto max-w-7xl pb-10">
      <section
        className="mb-8 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
        aria-labelledby="page-title"
      >
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
          Settled results archive
        </p>
        <h1
          id="page-title"
          className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
        >
          Previous results
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-200">
          Won, lost, and void rows from the same public record used by Stats and
          Prediction History. Pending and unknown rows stay in the full history
          rather than being counted as losses.
        </p>
        <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
          <Link
            to="/past-predictions"
            className="text-emerald-300 hover:underline"
          >
            Open full history ({allSummary.pending} pending ·{" "}
            {allSummary.unknown} unknown)
          </Link>
          <Link to="/methodology" className="text-emerald-300 hover:underline">
            Methodology & limitations
          </Link>
        </div>
      </section>

      {loading && (
        <div
          className="flex items-center justify-center gap-3 py-20 text-white"
          role="status"
        >
          <Loader className="h-8 w-8 animate-spin text-emerald-400" /> Loading
          results…
        </div>
      )}

      {error && !loading && (
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-red-800 bg-red-950/30 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <h2 className="font-semibold text-red-200">
              Error loading results
            </h2>
            <p className="mt-1 text-sm leading-6 text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-3 text-sm text-red-300 underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {!loading && !error && record && matches.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center">
          <Trophy className="mx-auto mb-4 h-12 w-12 text-slate-400" />
          <h2 className="font-semibold text-white">No settled results yet</h2>
          <p className="mt-2 text-sm text-slate-300">
            {HISTORY_SOURCE_LABELS[record.source]} returned no won, lost, or
            void rows.
          </p>
        </div>
      )}

      {!loading && !error && record && matches.length > 0 && (
        <>
          <section className="mb-6 rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm leading-6 text-slate-300">
            Source:{" "}
            <strong className="text-white">
              {HISTORY_SOURCE_LABELS[record.source]}
            </strong>
            . These are available source rows, not a verified complete archive.
            {record.warnings.length > 0 && (
              <details className="mt-2 text-amber-200">
                <summary className="cursor-pointer font-semibold">
                  Fallback diagnostics
                </summary>
                <ul className="mt-2 list-disc pl-5 text-xs">
                  {record.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section
            className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3"
            aria-label="Settled result summary"
          >
            {[
              ["Won", summary.won.toLocaleString(), "Successful settled rows"],
              [
                "Lost",
                summary.lost.toLocaleString(),
                "Unsuccessful settled rows",
              ],
              [
                "Void",
                summary.void.toLocaleString(),
                "Excluded from win rate and ROI",
              ],
              [
                "Win rate",
                percent(summary.winRate),
                `${summary.won}/${summary.settled} settled win/loss rows`,
              ],
              [
                "Recorded profit",
                profit(summary.totalProfit),
                `${summary.profitSamples}/${summary.settled} rows with profit`,
              ],
              [
                "Flat-stake ROI",
                percent(summary.roi, true),
                `${summary.roiSamples}/${summary.roiEligible} rows with profit and stake`,
              ],
            ].map(([label, value, note]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-700 bg-slate-800/60 p-4"
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {value}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{note}</p>
              </div>
            ))}
          </section>

          <div
            className="mb-5 flex flex-wrap gap-2"
            aria-label="Result filters"
          >
            {(["all", "won", "lost", "void"] as ResultFilter[]).map((value) => {
              const count: Record<ResultFilter, number> = {
                all: matches.length,
                won: summary.won,
                lost: summary.lost,
                void: summary.void,
              };
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${filter === value ? "bg-emerald-400 text-slate-950" : "bg-slate-800 text-white"}`}
                >
                  {value} ({count[value]})
                </button>
              );
            })}
          </div>

          <section
            className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-800/50"
            aria-label="Settled prediction rows"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-300">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Match</th>
                    <th className="px-4 py-3">Pick/market</th>
                    <th className="px-4 py-3">Odds</th>
                    <th className="px-4 py-3">Score/result</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {filtered.map((match, index) => {
                    const status = getPredictionStatus(
                      match,
                    ) as PredictionStatus;
                    return (
                      <tr
                        key={
                          match.id ??
                          `${match.match_dat}-${match.home_team}-${match.away_team}-${index}`
                        }
                      >
                        <td className="px-4 py-4 text-slate-300">
                          {match.date_kind === "unavailable" ||
                          !match.match_dat ? (
                            "Date unavailable"
                          ) : (
                            <>
                              {match.date_kind === "recorded"
                                ? "Recorded"
                                : "Match"}
                              <br />
                              {date(match.match_dat)}
                            </>
                          )}
                        </td>
                        <td className="px-4 py-4 font-semibold text-white">
                          {match.home_team} vs {match.away_team || "—"}
                          <span className="block text-xs font-normal text-slate-400">
                            {[match.country, match.league]
                              .filter(Boolean)
                              .join(" · ") || "League unavailable"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-emerald-300">
                          {match.tip}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-white">
                          {match.tip_odd !== null && match.tip_odd > 1
                            ? match.tip_odd.toFixed(2)
                            : "—"}
                        </td>
                        <td className="px-4 py-4 text-white">
                          {match.result || "—"}
                        </td>
                        <td className="px-4 py-4 capitalize text-white">
                          {status}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-white">
                          {profit(match.tip_profit)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && (
              <p className="p-10 text-center text-sm text-slate-300">
                No {filter} rows in this source record.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
