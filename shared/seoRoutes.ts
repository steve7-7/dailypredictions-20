import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "./editorial";

export const SITE_URL = "https://dailyfreepredictions.hyper.co.ke";

export type SitemapChangeFrequency =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never";

export interface PrerenderRoute {
  path: string;
  changefreq: SitemapChangeFrequency;
  includeInSitemap: boolean;
}

/**
 * Single source of truth for static HTML output and the base XML sitemap.
 * Eligible match URLs are added at build time from the generated match manifest.
 * Query-string filters are intentionally excluded.
 */
export const PRERENDER_ROUTES: readonly PrerenderRoute[] = [
  { path: "/", changefreq: "daily", includeInSitemap: true },
  {
    path: "/sports-prediction",
    changefreq: "daily",
    includeInSitemap: true,
  },
  { path: "/basketball", changefreq: "daily", includeInSitemap: true },
  { path: "/nfl", changefreq: "daily", includeInSitemap: true },
  {
    path: "/previous-results",
    changefreq: "daily",
    includeInSitemap: true,
  },
  { path: "/stats", changefreq: "weekly", includeInSitemap: true },
  { path: "/methodology", changefreq: "monthly", includeInSitemap: true },
  {
    path: "/past-predictions",
    changefreq: "daily",
    includeInSitemap: true,
  },
  { path: "/live", changefreq: "daily", includeInSitemap: true },
  { path: "/accumulators", changefreq: "daily", includeInSitemap: true },
  {
    path: "/betting-guides",
    changefreq: "monthly",
    includeInSitemap: true,
  },
  { path: "/news", changefreq: "daily", includeInSitemap: true },
  { path: "/about", changefreq: "monthly", includeInSitemap: true },
  { path: "/contact", changefreq: "monthly", includeInSitemap: true },
  { path: "/privacy", changefreq: "yearly", includeInSitemap: true },
  { path: "/terms", changefreq: "yearly", includeInSitemap: true },
  { path: "/sitemap", changefreq: "weekly", includeInSitemap: true },
  { path: "/leagues", changefreq: "weekly", includeInSitemap: true },
  ...LEAGUE_HUBS.map((hub) => ({
    path: leagueHubPath(hub.slug),
    changefreq: "daily" as const,
    includeInSitemap: true,
  })),
  { path: "/calculators", changefreq: "monthly", includeInSitemap: true },
  ...CALCULATOR_ROUTES.map((calculator) => ({
    path: calculator.path,
    changefreq: "monthly" as const,
    includeInSitemap: true,
  })),
  ...FOCUSED_GUIDES.map((guide) => ({
    path: focusGuidePath(guide.slug),
    changefreq: "monthly" as const,
    includeInSitemap: true,
  })),
  { path: "/match-previews", changefreq: "weekly", includeInSitemap: true },
  ...MATCH_PREVIEWS.map((preview) => ({
    path: matchPreviewPath(preview.slug),
    changefreq: "monthly" as const,
    includeInSitemap: true,
  })),
  {
    path: "/diagnostics",
    changefreq: "never",
    includeInSitemap: false,
  },
] as const;

/** Canonical public URLs are clean paths with a trailing slash. */
export function normalizeCanonicalUrl(canonicalUrl: string): string {
  const url = new URL(canonicalUrl, `${SITE_URL}/`);
  url.search = "";
  url.hash = "";
  if (!url.pathname.endsWith("/")) url.pathname = `${url.pathname}/`;
  return url.toString();
}

export function prerenderOutputPath(path: string): string {
  const pathname = new URL(path, `${SITE_URL}/`).pathname;
  if (pathname === "/") return "index.html";
  return `${pathname.replace(/^\/+|\/+$/g, "")}/index.html`;
}

export interface PredictionRouteIdentity {
  id: string | number;
  leaguePath?: string;
}

/** Match pages have clean static paths; league queries are not canonical URLs. */
export function predictionDetailPath(
  prediction: PredictionRouteIdentity,
): string {
  return `/sports-prediction/${encodeURIComponent(String(prediction.id))}/`;
}

/**
 * Live cards use a league query so a shared/cold URL can verify the event with
 * ESPN. These client-rendered pages stay noindex; generated pages use the
 * clean path above and remain the canonical, indexable versions.
 */
export function predictionLiveDetailPath(
  prediction: PredictionRouteIdentity,
): string {
  const path = predictionDetailPath(prediction);
  const leaguePath = prediction.leaguePath?.trim();
  return leaguePath ? `${path}?league=${encodeURIComponent(leaguePath)}` : path;
}

export function predictionCanonicalUrl(
  prediction: PredictionRouteIdentity,
): string {
  const url = new URL(predictionDetailPath(prediction), `${SITE_URL}/`);
  url.search = "";
  url.hash = "";
  return normalizeCanonicalUrl(url.toString());
}
