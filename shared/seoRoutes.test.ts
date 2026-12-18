// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  normalizeCanonicalUrl,
  PRERENDER_ROUTES,
  predictionCanonicalUrl,
  predictionDetailPath,
  prerenderOutputPath,
  SITE_URL,
} from "./seoRoutes";

describe("SEO route manifest", () => {
  it("uses unique static paths and safe output files", () => {
    const paths = PRERENDER_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);

    for (const route of PRERENDER_ROUTES) {
      expect(route.path).not.toContain("?");
      expect(route.path).not.toContain("..");
      expect(prerenderOutputPath(route.path)).toMatch(/\.html$/);
    }

    expect(prerenderOutputPath("/")).toBe("index.html");
    expect(prerenderOutputPath("/about")).toBe("about/index.html");
    expect(prerenderOutputPath("/about/")).toBe("about/index.html");
  });

  it("normalizes canonicals to clean paths with trailing slashes", () => {
    expect(
      normalizeCanonicalUrl(`${SITE_URL}/about/?utm_source=test#details`),
    ).toBe(`${SITE_URL}/about/`);
  });

  it("uses the same clean match path for links, files, and canonicals", () => {
    const identity = { id: 401910117, leaguePath: "basketball/nba" };
    expect(predictionDetailPath(identity)).toBe(
      "/sports-prediction/401910117/",
    );
    expect(predictionDetailPath({ id: identity.id })).toBe(
      predictionDetailPath(identity),
    );
    expect(prerenderOutputPath(predictionDetailPath(identity))).toBe(
      "sports-prediction/401910117/index.html",
    );
    expect(predictionCanonicalUrl(identity)).toBe(
      `${SITE_URL}/sports-prediction/401910117/`,
    );
  });

  it("keeps public/sitemap.xml synchronized with the manifest", () => {
    const xml = readFileSync(
      new URL("../public/sitemap.xml", import.meta.url),
      "utf8",
    );
    const actual = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g)).map(
      (match) => match[1],
    );
    const expected = PRERENDER_ROUTES.filter(
      (route) => route.includeInSitemap,
    ).map((route) =>
      normalizeCanonicalUrl(new URL(route.path, `${SITE_URL}/`).toString()),
    );

    expect(actual).toEqual(expected);
    expect(new Set(actual).size).toBe(actual.length);
    expect(actual.every((url) => !url.includes("?"))).toBe(true);
    expect(actual.some((url) => url.includes("/diagnostics"))).toBe(false);
    expect(
      actual.some((url) =>
        /\/sports-prediction\/[^/]+/.test(new URL(url).pathname),
      ),
    ).toBe(false);
  });
});
