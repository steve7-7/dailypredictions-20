import { useEffect, useState } from "react";
import { AlertCircle, Loader, RefreshCw, Trophy } from "lucide-react";
import { ODDS_LEAGUES } from "@shared/espnOdds";
import { fetchEspnStandings, type EspnStandingRow } from "@/lib/espnStandings";

const LEAGUE_NAMES: Record<string, string> = {
  "football/nfl": "NFL",
  "football/college-football": "College Football",
  "basketball/nba": "NBA",
  "basketball/wnba": "WNBA",
  "basketball/mens-college-basketball": "Men's College Basketball",
  "baseball/mlb": "MLB",
  "hockey/nhl": "NHL",
  "soccer/eng.1": "Premier League",
  "soccer/esp.1": "La Liga",
  "soccer/ita.1": "Serie A",
  "soccer/ger.1": "Bundesliga",
  "soccer/fra.1": "Ligue 1",
  "soccer/uefa.champions": "Champions League",
  "soccer/uefa.europa": "Europa League",
  "soccer/eng.2": "Championship",
  "soccer/usa.1": "MLS",
  "soccer/ned.1": "Eredivisie",
  "soccer/por.1": "Primeira Liga",
  "soccer/mex.1": "Liga MX",
  "tennis/atp": "ATP",
  "tennis/wta": "WTA",
  "mma/ufc": "UFC",
};

export function TeamStandingsPanel() {
  const [leaguePath, setLeaguePath] = useState("soccer/eng.1");
  const [rows, setRows] = useState<EspnStandingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    setRows([]);

    void fetchEspnStandings(leaguePath, controller.signal)
      .then((standings) => {
        if (active) setRows(standings);
      })
      .catch((reason: unknown) => {
        if (!active || controller.signal.aborted) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "ESPN standings could not be loaded",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [leaguePath, retry]);

  const withWinPercentage = rows.filter((row) => row.winPct !== null);

  return (
    <section
      className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"
      aria-labelledby="team-standings-title"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            <Trophy className="h-4 w-4" aria-hidden="true" /> ESPN standings
          </p>
          <h2
            id="team-standings-title"
            className="mt-1 font-display text-2xl font-bold text-white"
          >
            Team win-percentage bars
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            Bars use ESPN’s current winPercent field. Missing values are not
            estimated, and these standings are not prediction accuracy.
          </p>
        </div>
        <label className="grid gap-1 text-xs font-semibold text-slate-300">
          League
          <select
            value={leaguePath}
            onChange={(event) => setLeaguePath(event.target.value)}
            className="min-w-56 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
          >
            {ODDS_LEAGUES.map((league) => (
              <option key={league.path} value={league.path}>
                {LEAGUE_NAMES[league.path] ?? league.path}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-300">
            <Loader
              className="h-5 w-5 animate-spin text-emerald-300"
              aria-hidden="true"
            />
            Loading current ESPN standings…
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-5">
            <p className="flex items-center gap-2 font-semibold text-red-200">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
              Standings unavailable
            </p>
            <p className="mt-2 text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-800 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/30"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 px-5 py-10 text-center">
            <p className="font-semibold text-white">No standings returned</p>
            <p className="mt-2 text-sm text-slate-400">
              ESPN returned no team rows for this league, so no bars are shown.
            </p>
          </div>
        ) : withWinPercentage.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 px-5 py-10 text-center">
            <p className="font-semibold text-white">
              Win percentages unavailable
            </p>
            <p className="mt-2 text-sm text-slate-400">
              ESPN returned {rows.length} team rows without a usable winPercent
              field. No values have been inferred.
            </p>
          </div>
        ) : (
          <>
            <ul className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
              {rows.map((row) => (
                <li key={row.id} className="min-w-0">
                  <div className="mb-2 flex items-start justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-7 shrink-0 text-xs tabular-nums text-slate-500">
                        {row.rank === null ? "—" : `#${row.rank}`}
                      </span>
                      {row.teamLogo ? (
                        <img
                          src={row.teamLogo}
                          alt=""
                          width="24"
                          height="24"
                          loading="lazy"
                          className="h-6 w-6 shrink-0 object-contain"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p
                          className="truncate font-semibold text-white"
                          title={row.team}
                        >
                          {row.team}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          W {row.wins} · L {row.losses} · GB {row.gb}
                          {row.group ? ` · ${row.group}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-emerald-300">
                      {row.winPct === null
                        ? "Win % unavailable"
                        : `${row.winPct.toFixed(1)}%`}
                    </span>
                  </div>
                  {row.winPct !== null ? (
                    <div
                      className="ml-7 h-2.5 overflow-hidden rounded-full bg-slate-800"
                      role="img"
                      aria-label={`${row.team}: ${row.winPct.toFixed(1)} percent wins`}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400"
                        style={{ width: `${row.winPct}%` }}
                      />
                    </div>
                  ) : (
                    <div className="ml-7 h-2.5 rounded-full border border-dashed border-slate-800" />
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-slate-500">
              Showing {rows.length} unique teams in ESPN feed order;{" "}
              {rows.length - withWinPercentage.length} without a usable win
              percentage.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
