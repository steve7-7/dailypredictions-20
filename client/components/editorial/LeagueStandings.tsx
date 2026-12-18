import { useEffect, useId, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchEspnStandings, type EspnStandingRow } from "@/lib/espnStandings";

export function LeagueStandings({
  leaguePath,
  leagueName,
}: {
  leaguePath: string;
  leagueName: string;
}) {
  const titleId = useId();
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

  const showDraws = rows.some((row) => row.draws !== undefined);
  const showTies = rows.some((row) => row.ties !== undefined);
  const showPoints = rows.some((row) => row.points !== undefined);
  const showPct = rows.some((row) => row.pct !== "—");
  const showGb = rows.some((row) => row.gb !== "—");

  return (
    <section
      aria-labelledby={titleId}
      className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-sky-300">
            Live ESPN data
          </p>
          <h2
            id={titleId}
            className="mt-1 font-display text-2xl font-bold text-white"
          >
            {leagueName} standings
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Team records, not prediction accuracy
        </p>
      </div>

      <div className="mt-5" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="rounded-xl border border-slate-800 px-4 py-8 text-center text-sm text-slate-300">
            Loading current ESPN standings…
          </p>
        ) : error ? (
          <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-5">
            <p className="flex items-center gap-2 font-semibold text-red-200">
              <AlertCircle className="h-5 w-5" aria-hidden="true" /> Standings
              unavailable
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
          <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-300">
            ESPN returned no standings rows for this league. No table has been
            inferred.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">
                Current {leagueName} standings supplied by ESPN in feed order
              </caption>
              <thead className="bg-slate-800/70 text-xs uppercase tracking-wide text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    #
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Team
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    W
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    L
                  </th>
                  {showDraws ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      D
                    </th>
                  ) : null}
                  {showTies ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      T
                    </th>
                  ) : null}
                  {showPoints ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      PTS
                    </th>
                  ) : null}
                  {showPct ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      PCT
                    </th>
                  ) : null}
                  {showGb ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      GB
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 tabular-nums text-slate-300">
                      {row.rank ?? "—"}
                    </td>
                    <th
                      scope="row"
                      className="px-4 py-3 font-semibold text-white"
                    >
                      {row.team}
                      {row.group ? (
                        <span className="mt-1 block text-[11px] font-normal text-slate-500">
                          {row.group}
                        </span>
                      ) : null}
                    </th>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                      {row.wins}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                      {row.losses}
                    </td>
                    {showDraws ? (
                      <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                        {row.draws}
                      </td>
                    ) : null}
                    {showTies ? (
                      <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                        {row.ties}
                      </td>
                    ) : null}
                    {showPoints ? (
                      <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                        {row.points}
                      </td>
                    ) : null}
                    {showPct ? (
                      <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                        {row.pct}
                      </td>
                    ) : null}
                    {showGb ? (
                      <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                        {row.gb}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
