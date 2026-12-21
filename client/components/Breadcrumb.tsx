import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "@shared/editorial";

interface BreadcrumbItem {
  label: string;
  path: string;
}

export function Breadcrumb() {
  const location = useLocation();

  const pathMap: Record<string, string> = {
    "/": "Home",
    "/sports-prediction": "Sports Prediction",
    "/stats": "Stats",
    "/methodology": "Methodology",
    "/past-predictions": "History",
    "/previous-results": "Results",
    "/live": "Live Matches",
    "/accumulators": "Accumulators",
    "/diagnostics": "Diagnostics",
    "/about": "About",
    "/contact": "Contact",
    "/privacy": "Privacy",
    "/terms": "Terms",
    "/betting-guides": "Betting Guides",
    "/news": "News",
    "/leagues": "League Hubs",
    "/calculators": "Calculators",
    "/match-previews": "Match Previews",
  };

  const editorialPathMap: Record<string, string> = {
    ...Object.fromEntries(
      LEAGUE_HUBS.map((hub) => [leagueHubPath(hub.slug), hub.name]),
    ),
    ...Object.fromEntries(
      FOCUSED_GUIDES.map((guide) => [focusGuidePath(guide.slug), guide.title]),
    ),
    ...Object.fromEntries(
      MATCH_PREVIEWS.map((preview) => [
        matchPreviewPath(preview.slug),
        preview.title,
      ]),
    ),
    ...Object.fromEntries(
      CALCULATOR_ROUTES.map((calculator) => [
        calculator.path,
        calculator.title,
      ]),
    ),
  };

  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    const paths = location.pathname.split("/").filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [{ label: "Home", path: "/" }];

    let currentPath = "";
    paths.forEach((path) => {
      currentPath += `/${path}`;
      const label =
        pathMap[currentPath] ||
        editorialPathMap[currentPath] ||
        path.charAt(0).toUpperCase() + path.slice(1);
      breadcrumbs.push({ label, path: currentPath });
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  // Don't show breadcrumb on home page
  if (location.pathname === "/") {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 flex min-w-0 max-w-full items-center gap-1.5 overflow-hidden text-sm sm:gap-2"
    >
      <Link
        to="/"
        className="flex shrink-0 items-center gap-1 text-xs text-slate-400 transition-colors hover:text-emerald-300 sm:text-sm"
      >
        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden whitespace-nowrap text-xs min-[360px]:inline sm:text-sm">
          Home
        </span>
      </Link>

      {breadcrumbs.slice(1).map((item, index) => {
        const current = index === breadcrumbs.length - 2;
        return (
          <div
            key={item.path}
            className={`flex items-center gap-1.5 sm:gap-2 ${
              current ? "min-w-0 flex-1" : "shrink-0"
            }`}
          >
            <ChevronRight
              className="h-4 w-4 shrink-0 text-slate-600"
              aria-hidden="true"
            />
            {current ? (
              <span
                title={item.label}
                className="min-w-0 truncate text-xs font-semibold text-emerald-300 sm:text-sm"
              >
                {item.label}
              </span>
            ) : (
              <Link
                to={item.path}
                className="whitespace-nowrap text-xs text-slate-400 transition-colors hover:text-emerald-300 sm:text-sm"
              >
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
