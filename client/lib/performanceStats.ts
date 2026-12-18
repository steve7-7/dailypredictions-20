export interface PerformanceStat {
  tipster_id: string;
  tipster_name: string;
  total_predictions: number;
  correct_predictions: number;
  accuracy: number;
  total_profit_loss: number;
  roi: number;
  win_rate: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function percentage(value: unknown): value is number {
  return finite(value) && value >= 0 && value <= 100;
}

function rowsFromPayload(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return [];
  for (const key of ["data", "tipsters", "stats"]) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

/** Accept only complete numeric API rows; never fill missing values with demos. */
export function parsePerformanceStats(payload: unknown): PerformanceStat[] {
  const seen = new Set<string>();
  const rows: PerformanceStat[] = [];
  for (const value of rowsFromPayload(payload)) {
    if (!isRecord(value)) continue;
    const id =
      typeof value.tipster_id === "string" ? value.tipster_id.trim() : "";
    const name =
      typeof value.tipster_name === "string" ? value.tipster_name.trim() : "";
    if (
      !id ||
      !name ||
      seen.has(id) ||
      !finite(value.total_predictions) ||
      value.total_predictions < 0 ||
      !Number.isInteger(value.total_predictions) ||
      !finite(value.correct_predictions) ||
      value.correct_predictions < 0 ||
      value.correct_predictions > value.total_predictions ||
      !Number.isInteger(value.correct_predictions) ||
      !percentage(value.accuracy) ||
      !percentage(value.win_rate) ||
      !finite(value.total_profit_loss) ||
      !finite(value.roi)
    ) {
      continue;
    }
    seen.add(id);
    rows.push({
      tipster_id: id,
      tipster_name: name,
      total_predictions: value.total_predictions,
      correct_predictions: value.correct_predictions,
      accuracy: value.accuracy,
      total_profit_loss: value.total_profit_loss,
      roi: value.roi,
      win_rate: value.win_rate,
    });
  }
  return rows;
}
