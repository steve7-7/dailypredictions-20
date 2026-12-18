import { createContext } from "react";
import type { Prediction } from "@/lib/prediction";

/** Build-only match record supplied by the prerenderer; null in the browser. */
export const PrerenderPredictionContext = createContext<Prediction | null>(null);
