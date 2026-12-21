import {
  parseLegacyHistory,
  type HistoryMatch,
  type HistorySource,
} from "@/lib/predictionHistory";
import {
  fetchSupabaseBetigoloHistory,
  fetchSupabaseHistory,
} from "./supabaseHistory";
import { DEFAULT_TIMEOUT_MS, fetchJsonWithTimeout } from "./supabaseClient";

export interface PredictionHistoryResult {
  matches: HistoryMatch[];
  source: HistorySource;
  /** Earlier source failures are shown when a fallback supplied the rows. */
  warnings: string[];
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * One static-host-safe history pipeline for stats, history and results.
 * A successful empty primary source is returned honestly; it is not replaced
 * with demonstration rows or silently merged with a different provider.
 */
export async function fetchPredictionHistory(
  signal?: AbortSignal,
): Promise<PredictionHistoryResult> {
  const warnings: string[] = [];
  const attempts: Array<{
    source: HistorySource;
    label: string;
    load: () => Promise<HistoryMatch[]>;
  }> = [
    {
      source: "supabase-table",
      label: "Supabase public predictions",
      load: () => fetchSupabaseHistory(signal),
    },
    {
      source: "supabase-edge",
      label: "Supabase history provider",
      load: () => fetchSupabaseBetigoloHistory(signal),
    },
    {
      source: "express-api",
      label: "Legacy history API",
      load: async () => {
        const payload = await fetchJsonWithTimeout<unknown>(
          "/api/betigolo-history",
          {
            headers: { Accept: "application/json" },
            timeoutMs: DEFAULT_TIMEOUT_MS,
            label: "History API",
            signal,
          },
        );
        return parseLegacyHistory(payload, "express-api");
      },
    },
  ];

  for (const attempt of attempts) {
    if (signal?.aborted) {
      throw new Error("Prediction history request was aborted");
    }
    try {
      const matches = await attempt.load();
      return { matches, source: attempt.source, warnings };
    } catch (error) {
      if (signal?.aborted) throw error;
      warnings.push(`${attempt.label}: ${errorMessage(error)}`);
    }
  }

  throw new Error(
    `No prediction history source available. ${warnings.join("; ")}`,
  );
}
