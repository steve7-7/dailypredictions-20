export const MATCH_MANIFEST_PATH = "/match-manifest.json";
export const PRERENDERED_PREDICTION_ID = "prerendered-prediction";
export const PRERENDERED_MATCH_MANIFEST_ID = "prerendered-match-manifest";

export interface MatchManifest<TPrediction = unknown> {
  version: 1;
  generatedAt: string;
  source: "espn-odds" | "unavailable";
  matches: TPrediction[];
  warnings: string[];
}
