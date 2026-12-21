import { useContext, useEffect, useMemo, useState } from "react";
import type { Prediction } from "@/lib/prediction";
import { isMatchDetailPrediction } from "@/lib/predictionEligibility";
import { PrerenderMatchManifestContext } from "@/lib/prerenderMatchManifest";
import {
  MATCH_MANIFEST_PATH,
  PRERENDERED_MATCH_MANIFEST_ID,
  type MatchManifest,
} from "@shared/matchManifest";

export type PrerenderedMatchManifest = MatchManifest<Prediction>;

export type PrerenderedMatchStatus = "loading" | "ready" | "unavailable";

export interface PrerenderedMatchState {
  status: PrerenderedMatchStatus;
  matches: Prediction[];
  generatedAt: string | null;
}

const LOADING_STATE: PrerenderedMatchState = {
  status: "loading",
  matches: [],
  generatedAt: null,
};
const UNAVAILABLE_STATE: PrerenderedMatchState = {
  status: "unavailable",
  matches: [],
  generatedAt: null,
};

let manifestPromise: Promise<PrerenderedMatchManifest | null> | null = null;
let manifestValue: PrerenderedMatchManifest | null | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseManifest(value: unknown): PrerenderedMatchManifest | null {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.matches)
  ) {
    return null;
  }
  if (
    typeof value.generatedAt !== "string" ||
    !Number.isFinite(Date.parse(value.generatedAt)) ||
    (value.source !== "espn-odds" && value.source !== "unavailable")
  ) {
    return null;
  }
  return {
    version: 1,
    generatedAt: value.generatedAt,
    source: value.source,
    matches: value.matches.filter(isMatchDetailPrediction),
    warnings: Array.isArray(value.warnings)
      ? value.warnings.filter(
          (warning): warning is string => typeof warning === "string",
        )
      : [],
  };
}

function stateFromManifest(
  manifest: PrerenderedMatchManifest | null,
): PrerenderedMatchState {
  if (!manifest || manifest.source === "unavailable") {
    return UNAVAILABLE_STATE;
  }
  return {
    status: "ready",
    matches: manifest.matches,
    generatedAt: manifest.generatedAt,
  };
}

/** Null means no embedded manifest; unavailable is an explicit fail-closed state. */
function readEmbeddedManifestState(): PrerenderedMatchState | null {
  if (typeof document === "undefined") return null;
  const script = document.getElementById(PRERENDERED_MATCH_MANIFEST_ID);
  if (!script) return null;
  try {
    return stateFromManifest(
      parseManifest(JSON.parse(script.textContent ?? "")),
    );
  } catch {
    return UNAVAILABLE_STATE;
  }
}

/** Load once per browser session; no-cache revalidates the deployed manifest. */
export function loadPrerenderedMatchManifest(): Promise<PrerenderedMatchManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch(MATCH_MANIFEST_PATH, {
      headers: { Accept: "application/json" },
      cache: "no-cache",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return parseManifest(await response.json());
      })
      .then((manifest) => {
        manifestValue = manifest;
        return manifest;
      })
      .catch(() => {
        manifestValue = null;
        return null;
      });
  }
  return manifestPromise;
}

export function usePrerenderedMatches(): PrerenderedMatchState {
  const buildManifest = useContext(PrerenderMatchManifestContext);
  const embeddedState = useMemo(() => {
    if (buildManifest !== undefined) return stateFromManifest(buildManifest);
    return readEmbeddedManifestState();
  }, [buildManifest]);
  const [state, setState] = useState<PrerenderedMatchState>(
    () =>
      embeddedState ??
      (manifestValue === undefined
        ? LOADING_STATE
        : stateFromManifest(manifestValue)),
  );

  useEffect(() => {
    if (embeddedState) {
      setState(embeddedState);
      return;
    }

    let active = true;
    void loadPrerenderedMatchManifest().then((manifest) => {
      if (active) setState(stateFromManifest(manifest));
    });
    return () => {
      active = false;
    };
  }, [embeddedState]);

  return state;
}

export function useIsPrerenderedMatch(id: string | number): boolean {
  const { status, matches } = usePrerenderedMatches();
  return (
    status === "ready" &&
    matches.some((match) => String(match.id) === String(id))
  );
}

/** Test-only reset for the module-level fetch cache. */
export function clearPrerenderedMatchManifestCache(): void {
  manifestPromise = null;
  manifestValue = undefined;
}
