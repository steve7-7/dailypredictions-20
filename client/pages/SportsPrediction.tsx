import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Clock3,
  Filter,
  Globe2,
  Layers,
  RefreshCw,
  Target,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { PredictionCard, type Prediction } from "@/components/predictions/PredictionCard";
import { attachPredictionAssets } from "@/services/espnAssets";
import {
  espnOddsToPredictions,
  fetchEspnOdds,
  type EspnTransport,
} from "@/services/espnDirect";
import {
  fetchPredictionsFeed,
  type PredictionsFeedSource,
} from "@/services/supabaseFeeds";

/**
 * Sports Prediction — the prediction board ported from the uploaded
 * `PredictionsList` component.
 *
 * The source component targets another codebase (auth/premium, saved picks,
 * Sure Bets and ESPN asset services that have no backend here), so this page
 * keeps its board core and rewires it to this site:
 *
 *   - data      → GET /api/predictions (market / iso_date forwarded)
 *   - router    → react-router-dom v6 (the source used `react-router` v7)
 *   - theme     → this site's slate/emerald dark theme
 *   - artwork   → ESPN crests/flags via GET /api/espn-assets (keyless proxy)
 *   - metrics   → model-vs-market read from client/lib/predictionMetrics
 *   - league chips, status filters, stats strip, controls and empty/error
 *     states follow the source component's behaviour, pinned by the adapted
 *     `SportsPrediction.board.test.tsx` / `SportsPrediction.emptyBoard.test.tsx`.
 */


const MARKET_OPTIONS = [
  { key: "classic", name: "Classic" },
  { key: "over_25", name: "Over 2.5 Goals" },
  { key: "over_35", name: "Over 3.5 Goals" },
  { key: "btts", name: "BTTS" },
  { key: "home_win", name: "Home Win" },
  { key: "away_win", name: "Away Win" },
];

const ODDS_SPORT_OPTIONS = [
  { key: "all", label: "All sports" },
  { key: "soccer", label: "Soccer" },
  { key: "basketball", label: "Basketball" },
  { key: "football", label: "Football" },
  { key: "hockey", label: "Hockey" },
  { key: "baseball", label: "Baseball" },
  { key: "tennis", label: "Tennis" },
  { key: "mma", label: "MMA" },
] as const;

const isoToday = () => new Date().toISOString().split("T")[0];

export function isFinishedPrediction(p: Prediction): boolean {
  return (
    p.is_expired ||
    !!p.result ||
    /finished|\bft\b/i.test(p.status || "")
  );
}

export function isPendingPrediction(p: Prediction): boolean {
  return !isFinishedPrediction(p);
}




export default function SportsPrediction({ basketballOnly = false }: { basketballOnly?: boolean }) {
  const pageTitle = basketballOnly ? "Basketball Predictions" : "Sports Prediction";
  useSEO({
    title: `${pageTitle} - ScorePredicted | Daily Sports Picks`,
    description: basketballOnly
      ? "Browse basketball fixtures, predictions and odds for upcoming games."
      : "Browse today's sports prediction board: fixtures, picks, odds and league filters across competitions, with finished and pending picks clearly separated.",
    keywords: basketballOnly
      ? "basketball predictions, basketball picks, NBA predictions, basketball odds"
      : "sports prediction, daily predictions, football picks, prediction board, sports betting tips",
    canonicalUrl: `https://dailyfreepredictions.hyper.co.ke/${basketballOnly ? "basketball" : "sports-prediction"}`,
  });

  const [searchParams] = useSearchParams();
  const initialMarket = searchParams.get("market") || "classic";
  const initialDate = searchParams.get("date") || isoToday();

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiFailed, setApiFailed] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [boardMode, setBoardMode] = useState<"picks" | "odds">(basketballOnly ? "odds" : "picks");
  const [selectedSport, setSelectedSport] = useState<string>(basketballOnly ? "basketball" : "all");
  const [feedSource, setFeedSource] = useState<PredictionsFeedSource | null>(null);
  const [oddsTransport, setOddsTransport] = useState<EspnTransport | undefined>(undefined);
  const requestIdRef = useRef(0);

  const [filter, setFilter] = useState<"all" | "finished" | "pending">("all");
  const [selectedLeague, setSelectedLeague] = useState("");
  const [selectedFederation, setSelectedFederation] = useState("");
  const [selectedMarket, setSelectedMarket] = useState(initialMarket);
  const [selectedDate, setSelectedDate] = useState(initialDate);

  const fetchLive = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setApiFailed(false);
    setApiError(null);
    try {
      if (boardMode === "odds") {
        const today = isoToday();
        const offsetDays = Math.round(
          (Date.parse(selectedDate) - Date.parse(today)) / 86_400_000,
        );
        const isAll = selectedSport === "all";
        const baseDays = isAll ? 3 : 4;
        const days =
          Number.isFinite(offsetDays) && offsetDays > 0
            ? Math.min(10, Math.max(baseDays, offsetDays + 1))
            : baseDays;

        const { payload, source } = await fetchEspnOdds({
          sports: [selectedSport],
          perLeague: isAll ? 4 : 6,
          days,
          limit: isAll ? 36 : 48,
        });
        if (requestId !== requestIdRef.current) return;
        if (
          payload.matches.length === 0 &&
          payload.warnings.some((w) => w.includes("ESPN scoreboard"))
        ) {
          setApiFailed(true);
          setApiError("ESPN odds feed is temporarily unavailable");
          setPredictions([]);
          setFeedSource("espn-odds");
          setOddsTransport(source);
          return;
        }
        let rows = espnOddsToPredictions(payload, selectedMarket);
        if (selectedDate && selectedDate > today) {
          rows = rows.filter((row) => {
            const parsed = Date.parse(row.start_date);
            return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === selectedDate;
          });
        }
        setPredictions(rows);
        setFeedSource("espn-odds");
        setOddsTransport(source);
        return;
      }

      const { data: rows, source, oddsSource } = await fetchPredictionsFeed({
        market: selectedMarket,
        isoDate: selectedDate || undefined,
      });
      if (requestId !== requestIdRef.current) return;
      setPredictions(rows);
      setFeedSource(source);
      setOddsTransport(oddsSource);
      // ESPN crests/flags resolve a beat later — only apply if this fetch
      // is still the list on screen.
      if (source !== "supabase-db" && source !== "espn-odds") {
        void attachPredictionAssets(rows).then((enriched) => {
          if (requestId === requestIdRef.current) {
            setPredictions((prev) => (prev === rows ? enriched : prev));
          }
        });
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setApiFailed(true);
      setApiError(err instanceof Error ? err.message : "Unknown error");
      setPredictions([]);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [boardMode, selectedSport, selectedMarket, selectedDate]);

  useEffect(() => {
    fetchLive();
  }, [fetchLive]);

  /**
   * Leagues on today's board, biggest first. Counted from the unfiltered feed
   * so the chips don't collapse to whatever the other filters left behind —
   * a count that changes when you select it is worse than no count.
   */
  const leagueBoard = useMemo<{ name: string; count: number }[]>(() => {
    const counts = new Map<string, number>();
    for (const pred of predictions) {
      const name = (pred.competition_name || "").trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [predictions]);

  // A refetch can drop the league being viewed. Clear the chip rather than
  // leave the grid held empty by a filter the reader can no longer see.
  useEffect(() => {
    if (!selectedLeague) return;
    if (!leagueBoard.some((entry) => entry.name === selectedLeague)) {
      setSelectedLeague("");
    }
  }, [leagueBoard, selectedLeague]);

  const federations = useMemo(() => {
    const names = new Set<string>();
    for (const pred of predictions) {
      const name = (pred.federation || "").trim();
      if (name) names.add(name);
    }
    return [...names].sort();
  }, [predictions]);

  const markets = useMemo(() => {
    const seen = new Map(MARKET_OPTIONS.map((m) => [m.key, m.name]));
    for (const pred of predictions) {
      const key = (pred.market || "").trim();
      if (key && key !== "espn_odds" && !seen.has(key)) seen.set(key, key);
    }
    return [...seen.entries()].map(([key, name]) => ({ key, name }));
  }, [predictions]);

  const allPredictions = useMemo<Prediction[]>(() => {
    let combined = [...predictions];

    if (filter === "finished") combined = combined.filter(isFinishedPrediction);
    if (filter === "pending") combined = combined.filter(isPendingPrediction);

    combined = combined.filter((pred) => {
      if (selectedLeague && (pred.competition_name || "").trim() !== selectedLeague) {
        return false;
      }
      if (selectedFederation && (pred.federation || "").trim() !== selectedFederation) {
        return false;
      }
      return true;
    });

    // Soonest fixtures first — the board reads top-down like a fixture list.
    combined.sort(
      (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime(),
    );
    return combined;
  }, [predictions, filter, selectedLeague, selectedFederation]);

  const finishedCount = predictions.filter(isFinishedPrediction).length;
  const pendingCount = predictions.filter(isPendingPrediction).length;
  const avgOdds = useMemo(() => {
    if (allPredictions.length === 0) return "—";
    const total = allPredictions.reduce((sum, p) => {
      const first = Object.values(p.odds || {})[0];
      return sum + (typeof first === "number" ? first : 0);
    }, 0);
    return (total / allPredictions.length).toFixed(2);
  }, [allPredictions]);

  const statusChip = (id: "all" | "finished" | "pending", label: string, count: number) => (
    <button
      key={id}
      type="button"
      onClick={() => setFilter(id)}
      aria-pressed={filter === id}
      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
        filter === id
          ? "bg-emerald-400 text-slate-950"
          : "border border-slate-700 bg-slate-900/60 text-slate-400 hover:border-slate-500 hover:text-white"
      }`}
    >
      {label}
      <span className="tabular-nums opacity-70">({count})</span>
    </button>
  );

  return (
    <div className="space-y-8">
      {/* Page hero — same gradient card language as the homepage. */}
      <section
        className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] via-[#0e1b2d] to-[#0b1220] p-6 shadow-2xl sm:p-10"
        aria-labelledby="sports-prediction-title"
      >
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
            <Target className="h-3.5 w-3.5" /> {basketballOnly ? "Basketball board" : "Daily sports board"}
          </div>
          <h1
            id="sports-prediction-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            {basketballOnly ? <>Basketball <span className="text-emerald-300">Predictions</span></> : <>Sports <span className="text-emerald-300">Prediction</span></>}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            {basketballOnly
              ? "Basketball fixtures, match predictions and available odds for upcoming games. Browse the board by date and review each matchup before making a decision."
              : "Fixtures, picks and odds across today's competitions. Filter by status, date, federation and market — finished picks stay open, pending picks are marked clearly."}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {selectedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              {predictions.length} {predictions.length === 1 ? "pick" : "picks"} on the board
            </span>
            <Link
              to="/past-predictions"
              className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-white"
            >
              Prediction history
            </Link>
          </div>
        </div>
      </section>

      {/* Stats strip — every value counted from the data already loaded. */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Showing", value: String(allPredictions.length) },
          { label: "Finished", value: String(finishedCount) },
          { label: "Pending", value: String(pendingCount) },
          { label: "Average odds", value: avgOdds },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
          >
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-bold text-white tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Controls: source toggle + status chips + date / federation / market selectors. */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by status"
          >
            <Filter className="h-4 w-4 text-slate-500" aria-hidden="true" />
            {statusChip("all", "All matches", predictions.length)}
            {statusChip("finished", "Finished", finishedCount)}
            {statusChip("pending", "Pending", pendingCount)}
          </div>
          <div
            className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-1"
            role="group"
            aria-label="Board source"
          >
            <button
              type="button"
              onClick={() => setBoardMode("picks")}
              aria-pressed={boardMode === "picks"}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                boardMode === "picks"
                  ? "bg-emerald-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Daily picks
            </button>
            <button
              type="button"
              onClick={() => setBoardMode("odds")}
              aria-pressed={boardMode === "odds"}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                boardMode === "odds"
                  ? "bg-emerald-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              ESPN odds
            </button>
          </div>
        </div>

        {(boardMode === "odds" || feedSource === "espn-odds") && (
          <div
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3"
            role="group"
            aria-label="Filter odds by sport"
          >
            {ODDS_SPORT_OPTIONS.map((sport) => {
              const active =
                (boardMode === "odds" ? selectedSport : "all") === sport.key;
              return (
                <button
                  key={sport.key}
                  type="button"
                  onClick={() => {
                    setSelectedSport(sport.key);
                    setBoardMode("odds");
                  }}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-sky-400 text-slate-950"
                      : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {sport.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="sp-date"
              className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Date
            </label>
            <input
              id="sp-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            />
          </div>
          <div>
            <label
              htmlFor="sp-federation"
              className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            >
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" /> Federation
            </label>
            <select
              id="sp-federation"
              value={selectedFederation}
              onChange={(e) => setSelectedFederation(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            >
              <option value="">All federations</option>
              {federations.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="sp-market"
              className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" /> Market
            </label>
            <select
              id="sp-market"
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            >
              {markets.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={fetchLive}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            {loading ? "Fetching…" : "Fetch matches"}
          </button>
        </div>
      </div>

      {/* Feed status banner. */}
      <div
        role="status"
        className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
          apiFailed
            ? "border-red-500/30 bg-red-500/10 text-red-300"
            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
        }`}
      >
        {apiFailed ? (
          <>
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" /> Could not reach live API
            {apiError ? `: ${apiError}` : ""}. Use Fetch matches to try again.
          </>
        ) : (
          <>
            <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" /> {predictions.length} matches
            loaded for {selectedDate}
            {feedSource === "espn-odds"
              ? ` · ESPN pre-match odds (${oddsTransport === "api" ? "via API" : "direct"}).`
              : "."}
          </>
        )}
      </div>

      {/* Leagues on the board — counts from the unfiltered feed. */}
      {leagueBoard.length > 1 && (
        <div
          role="group"
          aria-label="Leagues on the board"
          className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" /> On the board
            </p>
            <p className="text-[11px] text-slate-500">
              {predictions.length} {predictions.length === 1 ? "pick" : "picks"} across{" "}
              {leagueBoard.length} {leagueBoard.length === 1 ? "league" : "leagues"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedLeague("")}
              aria-pressed={!selectedLeague}
              aria-label={`All leagues — ${predictions.length} ${
                predictions.length === 1 ? "pick" : "picks"
              }`}
              className={`inline-flex max-w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !selectedLeague
                  ? "bg-emerald-400 text-slate-950"
                  : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500 hover:text-white"
              }`}
            >
              All leagues
              <span className="tabular-nums opacity-70">{predictions.length}</span>
            </button>
            {leagueBoard.map(({ name, count }) => {
              const active = selectedLeague === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedLeague(active ? "" : name)}
                  aria-pressed={active}
                  aria-label={`${name} — ${count} ${count === 1 ? "pick" : "picks"}`}
                  title={`${name} — ${count} ${count === 1 ? "pick" : "picks"}`}
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  <span className="truncate">{name}</span>
                  <span className="tabular-nums opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Board */}
      {loading && allPredictions.length === 0 ? (
        <div
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-live="polite"
        >
          <p className="sr-only">Loading predictions…</p>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
            />
          ))}
        </div>
      ) : allPredictions.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allPredictions.map((pred) => (
            <PredictionCard key={pred.id} prediction={pred} />
          ))}
        </div>
      ) : (
        <div
          data-testid="board-empty"
          className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-12 text-center"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-slate-700 bg-slate-800">
            <Filter className="h-8 w-8 text-slate-500" aria-hidden="true" />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-white">No matches found</h3>
          <p className="mb-4 text-sm text-slate-400">
            {apiFailed
              ? "The live API is currently unreachable. Click Fetch matches to retry."
              : "Try another date, federation, or market, then fetch again."}
          </p>
          <button
            type="button"
            onClick={fetchLive}
            disabled={loading}
            className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 disabled:opacity-50"
          >
            {loading ? "Fetching…" : "Fetch matches"}
          </button>
        </div>
      )}
    </div>
  );
}
