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
 * Single source of truth for static HTML output and the XML sitemap.
 * Query-string filters and dynamic match URLs are intentionally excluded.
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
  {
    path: "/diagnostics",
    changefreq: "never",
    includeInSitemap: false,
  },
] as const;

/** Canonical public URLs use a trailing slash, including their query string. */
export function normalizeCanonicalUrl(canonicalUrl: string): string {
  const url = new URL(canonicalUrl, `${SITE_URL}/`);
  url.hash = "";
  if (!url.pathname.endsWith("/")) url.pathname = `${url.pathname}/`;
  return url.toString();
}

export function prerenderOutputPath(path: string): string {
  const pathname = new URL(path, `${SITE_URL}/`).pathname;
  if (pathname === "/") return "index.html";
  return `${pathname.replace(/^\/+|\/+$/g, "")}/index.html`;
}
