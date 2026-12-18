import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PerformanceStat } from "@/lib/performanceStats";

const AXIS_COLOR = "#94a3b8";
const GRID_COLOR = "rgba(148, 163, 184, 0.14)";

export function PerformanceCharts({ stats }: { stats: PerformanceStat[] }) {
  // This is an aggregate comparison, not an invented daily time series.
  const data = [...stats]
    .sort((a, b) => b.total_predictions - a.total_predictions)
    .slice(0, 10)
    .map((stat) => ({
      name: stat.tipster_name,
      accuracy: stat.accuracy,
      winRate: stat.win_rate,
      roi: stat.roi,
      predictions: stat.total_predictions,
    }));

  if (data.length === 0) return null;

  return (
    <section
      className="mt-8 grid gap-6 lg:grid-cols-2"
      aria-labelledby="performance-charts-title"
    >
      <div className="lg:col-span-2">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
          API aggregates
        </p>
        <h2
          id="performance-charts-title"
          className="mt-1 font-display text-2xl font-bold text-white"
        >
          Tipster comparison charts
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
          Up to ten tipsters with the most settled predictions. These are
          aggregate API results, not daily trends or forecasts; use the sample
          counts in the table when comparing percentages.
        </p>
      </div>

      <figure className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <figcaption className="mb-4">
          <h3 className="font-semibold text-white">Accuracy and win rate</h3>
          <p className="mt-1 text-xs text-slate-400">Percentage by tipster</p>
        </figcaption>
        <div
          className="h-80 w-full"
          role="img"
          aria-label="Bar chart comparing API accuracy and win rate percentages by tipster"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -18, bottom: 55 }}
            >
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis
                dataKey="name"
                stroke={AXIS_COLOR}
                tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                stroke={AXIS_COLOR}
                tick={{ fill: AXIS_COLOR, fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                contentStyle={{
                  background: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: 12,
                }}
              />
              <Legend wrapperStyle={{ paddingTop: 12 }} />
              <Bar
                name="Accuracy"
                dataKey="accuracy"
                fill="#38bdf8"
                radius={[5, 5, 0, 0]}
              />
              <Bar
                name="Win rate"
                dataKey="winRate"
                fill="#34d399"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>

      <figure className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <figcaption className="mb-4">
          <h3 className="font-semibold text-white">Return on investment</h3>
          <p className="mt-1 text-xs text-slate-400">
            API-reported ROI; positive and negative results share a zero
            baseline
          </p>
        </figcaption>
        <div
          className="h-80 w-full"
          role="img"
          aria-label="Bar chart comparing API-reported return on investment by tipster"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -18, bottom: 55 }}
            >
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis
                dataKey="name"
                stroke={AXIS_COLOR}
                tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis
                unit="%"
                stroke={AXIS_COLOR}
                tick={{ fill: AXIS_COLOR, fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                contentStyle={{
                  background: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: 12,
                }}
              />
              <ReferenceLine y={0} stroke="#64748b" />
              <Bar
                name="ROI"
                dataKey="roi"
                fill="#a78bfa"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>
    </section>
  );
}
