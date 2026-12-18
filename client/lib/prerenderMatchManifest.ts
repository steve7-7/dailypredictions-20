import { createContext } from "react";
import type { MatchManifest } from "@shared/matchManifest";
import type { Prediction } from "@/lib/prediction";

/** Build-only manifest supplied to the HTML sitemap; undefined elsewhere. */
export const PrerenderMatchManifestContext = createContext<
  MatchManifest<Prediction> | undefined
>(undefined);
