import type { Prediction } from "../../client/lib/prediction";
import type { MatchManifest } from "../../shared/matchManifest";
import {
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  leagueHubPath,
  matchPreviewPath,
} from "../../shared/editorial";

export interface EditorialRouteManifest {
  manifest: MatchManifest<Prediction>;
  expectedMatches: Prediction[];
}

function cleanRoutePath(routePath: string): string {
  return routePath.length > 1 ? routePath.replace(/\/+$/, "") : routePath;
}

/** Full data is embedded; expectedMatches describes the links visible on that route. */
export function editorialManifestForRoute(
  routePath: string,
  manifest: MatchManifest<Prediction>,
): EditorialRouteManifest | null {
  const cleanPath = cleanRoutePath(routePath);
  if (cleanPath === "/sitemap") {
    return { manifest, expectedMatches: manifest.matches };
  }

  const hub = LEAGUE_HUBS.find(
    (candidate) => leagueHubPath(candidate.slug) === cleanPath,
  );
  if (hub) {
    return {
      manifest,
      expectedMatches: manifest.matches.filter(
        (match) => match.leaguePath === hub.espnLeaguePath,
      ),
    };
  }

  const preview = MATCH_PREVIEWS.find(
    (candidate) => matchPreviewPath(candidate.slug) === cleanPath,
  );
  if (preview) {
    return {
      manifest,
      expectedMatches: manifest.matches.filter(
        (match) => match.id === preview.espnEventId,
      ),
    };
  }

  return null;
}
