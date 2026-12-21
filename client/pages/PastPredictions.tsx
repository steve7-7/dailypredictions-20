import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  History,
  Loader,
  MinusCircle,
  Search,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  getPredictionStatus,
  HISTORY_SOURCE_LABELS,
  sortHistoryNewest,
  summarizePredictionHistory,
  type HistoryMatch,
  type PredictionStatus,
} from "@/lib/predictionHistory";
import {
  fetchPredictionHistory,
  type PredictionHistoryResult,
} from "@/services/predictionHistory";

export type { HistoryMatch } from "@/lib/predictionHistory";

type FilterStatus = "all" | PredictionStatus;
const PAGE_SIZE = 50;

function formatDate(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function odds(value: number | null): string {
  return value !== null && Number.isFinite(value) && value > 1
    ? value.toFixed(2)
    : "—";
}

function profit(value: number | null): string {
  return value !== null && Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${value.toFixed(1)}u`
    : "—";
}

function percent(value: number | null, signed = false): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${signed && value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function StatusBadge({ status }: { status: PredictionStatus }) {
  const config = {
    won: {
      label: "Won",
      className: "bg-green-200 text-green-900",
      Icon: CheckCircle2,
    },
    lost: {
      label: "Lost",
      className: "bg-red-200 text-red-900",
      Icon: XCircle,
    },
    pending: {
      label: "Pending",
      className: "bg-amber-200 text-amber-900",
      Icon: Clock,
    },
    void: {
      label: "Void",
      className: "bg-slate-300 text-slate-800",
      Icon: MinusCircle,
    },
    unknown: {
      label: "Unknown",
      className: "bg-slate-200 text-slate-700",
      Icon: AlertCircle,
    },
  }[status];
  const { label, className, Icon } = config;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${className}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" /> {label}
    </span>
  );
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
    <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-white">{value}</p>
      <p className="mt-1 text-xs leading-5 text-slate-400">{note}</p>
    </div>
  );
}

function entryKey(match: HistoryMatch, index: number): string {
  return (
    match.id ??
    `${match.source ?? "history"}-${match.match_dat}-${match.home_team}-${match.away_team}-${match.tip}-${index}`
  );
}

export default function PastPredictions() {
  useSEO({
    title: "Prediction History & Settled Record | ScorePredicted",
    description:
      "Search the available public prediction record by team, league, country, pick, and outcome. Review pending, won, lost, void, and unknown rows with source coverage.",
    keywords:
      "past predictions, football tips history, previous predictions, prediction archive, settled record",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/past-predictions",
  });

  const [record, setRecord] = useState<PredictionHistoryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(1);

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
          reason instanceof Error ? reason.message : "Failed to fetch history",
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

  const matches = useMemo(
    () => sortHistoryNewest(record?.matches ?? []),
    [record],
  );
  const summary = useMemo(() => summarizePredictionHistory(matches), [matches]);

  useEffect(() => {
    setPage(1);
    setExpanded(null);
  }, [filter, search, leagueFilter, countryFilter]);

  const leagues = useMemo(
    () =>
      Array.from(
        new Set(matches.map((match) => match.league).filter(Boolean)),
      ).sort(),
    [matches],
  );
  const countries = useMemo(
    () =>
      Array.from(
        new Set(matches.map((match) => match.country).filter(Boolean)),
      ).sort(),
    [matches],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return matches.filter((match) => {
      const status = getPredictionStatus(match);
      if (filter !== "all" && status !== filter) return false;
      if (leagueFilter !== "all" && match.league !== leagueFilter) return false;
      if (countryFilter !== "all" && match.country !== countryFilter) {
        return false;
      }
      if (!query) return true;
      return [
        match.home_team,
        match.away_team,
        match.league,
        match.country,
        match.tip,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [matches, filter, leagueFilter, countryFilter, search]);

  const paginated = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = paginated.length < filtered.length;
  const counts: Record<PredictionStatus, number> = {
    won: summary.won,
    lost: summary.lost,
    pending: summary.pending,
    void: summary.void,
    unknown: summary.unknown,
  };
  const filters: FilterStatus[] = [
    "all",
    "won",
    "lost",
    "pending",
    "void",
    "unknown",
  ];
  const hasFilters =
    search ||
    leagueFilter !== "all" ||
    countryFilter !== "all" ||
    filter !== "all";

  function clearFilters() {
    setSearch("");
    setLeagueFilter("all");
    setCountryFilter("all");
    setFilter("all");
  }

  return (
    <div className="pb-10">
      <div className="mx-auto max-w-7xl">
        <section
          className="mb-8 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-10"
          aria-labelledby="page-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            Public prediction record
          </p>
          <h1
            id="page-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Prediction history
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-200">
            Search the available source rows and inspect every outcome state.
            This is not represented as a complete all-time archive; missing
            fields remain unavailable and small samples can mislead.
          </p>
          <Link
            to="/methodology"
            className="mt-5 inline-block text-sm font-semibold text-emerald-300 hover:underline"
          >
            Read the methodology and current limitations →
          </Link>
        </section>

        {loading && (
          <div
            className="flex items-center justify-center gap-3 py-20 text-white"
            role="status"
          >
            <Loader className="h-8 w-8 animate-spin text-emerald-400" />
            <span>Loading history…</span>
          </div>
        )}

        {error && !loading && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-red-800 bg-red-950/30 p-5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div>
              <h2 className="font-semibold text-red-200">
                Error loading history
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
            <History className="mx-auto mb-4 h-12 w-12 text-slate-400" />
            <h2 className="font-semibold text-white">
              No prediction history yet
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-300">
              {HISTORY_SOURCE_LABELS[record.source]} returned no public rows. No
              demonstration records have been substituted.
            </p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white"
            >
              Refresh
            </button>
          </div>
        )}

        {!loading && !error && record && matches.length > 0 && (
          <>
            <section
              className="mb-6 rounded-2xl border border-slate-700 bg-slate-900/70 p-5"
              aria-labelledby="history-source-title"
            >
              <div className="flex items-start gap-3">
                <Database className="mt-1 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <h2
                    id="history-source-title"
                    className="font-semibold text-white"
                  >
                    Source: {HISTORY_SOURCE_LABELS[record.source]}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-300">
                    {summary.total} stored public rows. Dates labelled
                    “Recorded” are row creation timestamps, not verified kickoff
                    or publication times.
                  </p>
                  {record.source === "supabase-table" && (
                    <p className="mt-1 text-sm leading-6 text-amber-200">
                      Only rows explicitly marked free are included; premium
                      rows are not part of this public view.
                    </p>
                  )}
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

            <section
              className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
              aria-label="History summary"
            >
              <SummaryCard
                label="Stored"
                value={summary.total.toLocaleString()}
                note="All rows from this source"
              />
              <SummaryCard
                label="Won"
                value={summary.won.toLocaleString()}
                note="Settled successful picks"
              />
              <SummaryCard
                label="Lost"
                value={summary.lost.toLocaleString()}
                note="Settled unsuccessful picks"
              />
              <SummaryCard
                label="Pending"
                value={summary.pending.toLocaleString()}
                note={`${summary.void} void · ${summary.unknown} unknown`}
              />
              <SummaryCard
                label="Win rate"
                value={percent(summary.winRate)}
                note={
                  summary.settled
                    ? `${summary.won}/${summary.settled} settled win/loss rows`
                    : "No settled win/loss rows"
                }
              />
              <SummaryCard
                label="Recorded profit"
                value={profit(summary.totalProfit)}
                note={`${summary.profitSamples}/${summary.settled} settled rows with profit`}
              />
              <SummaryCard
                label="Flat-stake ROI"
                value={percent(summary.roi, true)}
                note={`${summary.roiSamples}/${summary.roiEligible} settled rows with profit and stake`}
              />
              <SummaryCard
                label="Average recorded odds"
                value={
                  summary.averageOdds === null
                    ? "—"
                    : summary.averageOdds.toFixed(2)
                }
                note={`${summary.oddsSamples}/${summary.total} rows with valid decimal odds`}
              />
            </section>

            <p className="mb-6 text-sm text-slate-300">
              Latest settled streak:{" "}
              <strong className="text-white">
                {summary.currentStreak.type === "none"
                  ? "Unavailable"
                  : `${summary.currentStreak.streak} ${summary.currentStreak.type === "won" ? "W" : "L"}`}
              </strong>
              . Pending, void, and unknown rows do not break or extend it.
            </p>

            <section
              className="mb-6 space-y-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4"
              aria-label="History filters"
            >
              <div className="relative">
                <label htmlFor="history-search" className="sr-only">
                  Search prediction history
                </label>
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="history-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search team, league, country or pick…"
                  className="w-full rounded-lg border border-slate-600 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {filters.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
                      filter === value
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                    }`}
                  >
                    {value === "all"
                      ? `All (${summary.total})`
                      : `${value} (${counts[value]})`}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="text-xs text-slate-300">
                  <span className="sr-only">Filter by country</span>
                  <select
                    value={countryFilter}
                    onChange={(event) => setCountryFilter(event.target.value)}
                    className="max-w-[220px] rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="all">All countries</option>
                    {countries.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-slate-300">
                  <span className="sr-only">Filter by league</span>
                  <select
                    value={leagueFilter}
                    onChange={(event) => setLeagueFilter(event.target.value)}
                    className="max-w-[220px] rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="all">All leagues</option>
                    {leagues.map((league) => (
                      <option key={league} value={league}>
                        {league}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {hasFilters && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span>
                    Showing {filtered.length} of {summary.total} predictions
                  </span>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-emerald-300 underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>

            <div className="space-y-3">
              {paginated.map((match, index) => {
                const status = getPredictionStatus(match);
                const key = entryKey(match, index);
                const isExpanded = expanded === key;
                const fairOdds = match.fair_odd;
                const tipOdds = match.tip_odd;
                const hasValueEdge =
                  fairOdds !== null &&
                  fairOdds > 1 &&
                  tipOdds !== null &&
                  tipOdds > 1;
                const valueEdge = hasValueEdge
                  ? (tipOdds / fairOdds - 1) * 100
                  : null;
                const cardStyle =
                  status === "won"
                    ? "border-green-800 bg-green-950/20"
                    : status === "lost"
                      ? "border-red-800 bg-red-950/20"
                      : status === "pending"
                        ? "border-amber-800 bg-amber-950/20"
                        : "border-slate-700 bg-slate-800/40";

                return (
                  <article
                    key={key}
                    className={`overflow-hidden rounded-xl border ${cardStyle}`}
                  >
                    <button
                      type="button"
                      className="block w-full cursor-pointer p-5 text-left"
                      aria-expanded={isExpanded}
                      onClick={() => setExpanded(isExpanded ? null : key)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                            {(match.country || match.league) && (
                              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                {[match.country, match.league]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                            <span className="flex items-center gap-1 text-xs text-slate-400">
                              <Calendar className="h-3 w-3" />
                              {match.date_kind === "unavailable" ||
                              !match.match_dat ? (
                                "Date unavailable"
                              ) : (
                                <>
                                  {match.date_kind === "recorded"
                                    ? "Recorded"
                                    : "Match date"}{" "}
                                  {formatDate(match.match_dat)}{" "}
                                  {formatTime(match.match_dat)}
                                </>
                              )}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-white">
                              {match.home_team}
                            </span>
                            {match.away_team && (
                              <span className="text-xs font-semibold text-slate-400">
                                vs
                              </span>
                            )}
                            <span className="text-base font-bold text-white">
                              {match.away_team || "Away team unavailable"}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge status={status} />
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-700/70 pt-4 sm:grid-cols-4">
                        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                          <p className="mb-1 text-xs text-slate-400">
                            Pick/market label
                          </p>
                          <p className="text-sm font-bold leading-tight text-emerald-300">
                            {match.tip}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                          <p className="mb-1 text-xs text-slate-400">
                            Decimal odds
                          </p>
                          <p className="text-sm font-bold text-white">
                            {odds(match.tip_odd)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                          <p className="mb-1 text-xs text-slate-400">
                            Score/result
                          </p>
                          <p className="text-sm font-bold text-white">
                            {match.result || "—"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                          <p className="mb-1 text-xs text-slate-400">
                            Recorded profit
                          </p>
                          <p className="text-sm font-bold text-white">
                            {status === "pending" || status === "unknown"
                              ? "—"
                              : profit(match.tip_profit)}
                          </p>
                        </div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-700 px-5 pb-5 pt-4">
                        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          {[
                            ["Sport", match.sport || "—"],
                            ["Country", match.country || "—"],
                            ["League", match.league || "—"],
                            ["Fair odds", odds(match.fair_odd)],
                            [
                              "Stake used for ROI",
                              match.stake_units
                                ? `${match.stake_units} unit(s)`
                                : "—",
                            ],
                            ["Source record ID", match.id || "—"],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="rounded-lg border border-slate-700 bg-slate-900/60 p-3"
                            >
                              <dt className="text-xs text-slate-400">
                                {label}
                              </dt>
                              <dd className="mt-1 font-semibold text-white">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-3 text-sm text-slate-300">
                          Price/fair-odds difference:{" "}
                          <strong className="text-white">
                            {valueEdge === null
                              ? "Unavailable"
                              : `${valueEdge > 0 ? "+" : ""}${valueEdge.toFixed(1)}%`}
                          </strong>
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-xl border border-emerald-700 px-8 py-3 font-semibold text-emerald-300 hover:bg-emerald-950/30"
                >
                  Load more ({filtered.length - paginated.length} remaining)
                </button>
              </div>
            )}

            {filtered.length === 0 && (
              <div className="py-16 text-center">
                <History className="mx-auto mb-4 h-12 w-12 text-slate-400" />
                <h2 className="font-semibold text-white">No matches found</h2>
                <p className="mt-2 text-sm text-slate-300">
                  Try adjusting your search or filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white"
                >
                  Clear filters
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
