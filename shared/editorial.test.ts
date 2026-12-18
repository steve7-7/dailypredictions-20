import { describe, expect, it } from "vitest";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "./editorial";
import { PRERENDER_ROUTES } from "./seoRoutes";
import { americanOddsToDecimal } from "../client/lib/oddsCalculator";

describe("editorial launch collection", () => {
  it("contains three hubs, eight guides, two calculators and an original preview", () => {
    expect(LEAGUE_HUBS).toHaveLength(3);
    expect(FOCUSED_GUIDES).toHaveLength(8);
    expect(CALCULATOR_ROUTES).toHaveLength(2);
    expect(MATCH_PREVIEWS.length).toBeGreaterThanOrEqual(1);
  });

  it("uses unique slugs and registers every public path exactly once", () => {
    const paths = [
      ...LEAGUE_HUBS.map((hub) => leagueHubPath(hub.slug)),
      ...FOCUSED_GUIDES.map((guide) => focusGuidePath(guide.slug)),
      ...CALCULATOR_ROUTES.map((calculator) => calculator.path),
      ...MATCH_PREVIEWS.map((preview) => matchPreviewPath(preview.slug)),
    ];
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) {
      expect(
        PRERENDER_ROUTES.filter((route) => route.path === path),
      ).toHaveLength(1);
    }
  });

  it("keeps guide cross-references and substantive sections valid", () => {
    const hubSlugs = new Set(LEAGUE_HUBS.map((hub) => hub.slug));
    const calculatorPaths = new Set<string>(
      CALCULATOR_ROUTES.map((calculator) => calculator.path),
    );
    for (const guide of FOCUSED_GUIDES) {
      expect(guide.sections.length).toBeGreaterThanOrEqual(3);
      expect(guide.faqs.length).toBeGreaterThanOrEqual(2);
      expect(guide.hubSlugs.length).toBeGreaterThanOrEqual(1);
      for (const slug of guide.hubSlugs) expect(hubSlugs.has(slug)).toBe(true);
      if (guide.calculatorPath)
        expect(calculatorPaths.has(guide.calculatorPath)).toBe(true);
    }
    for (const hub of LEAGUE_HUBS) {
      expect(hub.sections.length).toBeGreaterThanOrEqual(3);
      expect(hub.faqs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("requires verifiable fixture, market and source fields for every preview", () => {
    for (const preview of MATCH_PREVIEWS) {
      const hub = LEAGUE_HUBS.find(
        (candidate) => candidate.slug === preview.leagueSlug,
      );
      expect(hub).toBeDefined();
      expect(preview.espnLeaguePath).toBe(hub?.espnLeaguePath);
      expect(
        Number.isSafeInteger(preview.espnEventId) && preview.espnEventId > 0,
      ).toBe(true);
      expect(Number.isFinite(Date.parse(preview.kickoff))).toBe(true);
      expect(
        Number.isFinite(Date.parse(`${preview.publishedDate}T00:00:00Z`)),
      ).toBe(true);
      expect(
        Number.isFinite(Date.parse(`${preview.marketCheckedDate}T00:00:00Z`)),
      ).toBe(true);
      expect(preview.homeTeam.trim()).not.toBe("");
      expect(preview.awayTeam.trim()).not.toBe("");
      expect(preview.homeTeam).not.toBe(preview.awayTeam);
      expect(preview.venue.trim()).not.toBe("");
      expect(preview.marketProvider.trim()).not.toBe("");
      expect(preview.marketSelection.trim()).not.toBe("");
      expect(Math.abs(preview.marketAmerican)).toBeGreaterThanOrEqual(100);
      expect(preview.totalLine).toBeGreaterThan(0);
      expect(preview.sections.length).toBeGreaterThanOrEqual(3);
      expect(preview.sources.length).toBeGreaterThanOrEqual(2);
      expect(preview.statusNote.length).toBeGreaterThan(40);
      for (const source of preview.sources)
        expect(source.url.startsWith("https://")).toBe(true);

      const decimal = americanOddsToDecimal(preview.marketAmerican);
      expect(decimal).not.toBeNull();
      expect(100 / (decimal ?? 1)).toBeGreaterThan(0);
      expect(100 / (decimal ?? 1)).toBeLessThan(100);
    }
  });

  it("contains no demonstration placeholders", () => {
    const content = JSON.stringify({
      LEAGUE_HUBS,
      FOCUSED_GUIDES,
      MATCH_PREVIEWS,
    });
    expect(content).not.toMatch(/lorem ipsum|demo team|placeholder team/i);
  });
});
