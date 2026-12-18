import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import {
  normalizeCanonicalUrl,
  PRERENDER_ROUTES,
  predictionDetailPath,
  prerenderOutputPath,
  SITE_URL,
} from "../shared/seoRoutes";
import {
  MATCH_MANIFEST_PATH,
  PRERENDERED_MATCH_MANIFEST_ID,
  PRERENDERED_PREDICTION_ID,
  type MatchManifest,
} from "../shared/matchManifest";
import { isPrediction, type Prediction } from "../client/lib/prediction";
import { editorialManifestForRoute } from "./lib/editorialPrerender";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "../shared/editorial";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const outputDir = path.join(rootDir, "dist", "spa");

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function jpegDimensions(buffer: Buffer): { width: number; height: number } {
  assert(buffer[0] === 0xff && buffer[1] === 0xd8, "OG image is not a JPEG");
  const sofMarkers = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
    0xcf,
  ]);
  let offset = 2;

  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (sofMarkers.has(marker)) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    if (marker === 0xda) break;
    offset += 2 + segmentLength;
  }

  throw new Error("Could not read OG image dimensions");
}

function validateJsonLd(doc: Document, routePath: string) {
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  assert(scripts.length > 0, `${routePath} has no structured data`);
  scripts.forEach((script, index) => {
    try {
      JSON.parse(script.textContent ?? "");
    } catch {
      throw new Error(`${routePath} has invalid JSON-LD at index ${index}`);
    }
  });
}

function sitemapUrls(sitemap: string): string[] {
  return Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g)).map(
    (match) => match[1],
  );
}

async function verifyRoute(
  routePath: string,
  outputPath: string,
  prediction?: Prediction,
  expectedManifest?: MatchManifest<Prediction>,
  expectedMatchHrefs?: string[],
) {
  const html = await readFile(path.join(outputDir, outputPath), "utf8");
  const doc = new JSDOM(html).window.document as unknown as Document;
  const root = doc.getElementById("root");
  const isDiagnostics = routePath === "/diagnostics";
  const expectedCanonical = normalizeCanonicalUrl(
    new URL(routePath, `${SITE_URL}/`).toString(),
  );

  assert(
    root?.getAttribute("data-prerendered") === "true",
    `${routePath} is not marked prerendered`,
  );
  assert(doc.querySelector("#root h1"), `${routePath} has no rendered H1`);
  assert(
    (root?.textContent ?? "").trim().length > 100,
    `${routePath} has thin prerendered HTML`,
  );
  assert(doc.title.length > 10, `${routePath} has no useful title`);
  assert(
    (
      doc.querySelector('meta[name="description"]')?.getAttribute("content") ??
      ""
    ).length > 20,
    `${routePath} has no useful description`,
  );
  assert(
    doc.querySelectorAll('meta[name="description"]').length === 1,
    `${routePath} has duplicate descriptions`,
  );
  assert(
    doc.querySelectorAll('meta[name="robots"]').length === 1,
    `${routePath} has duplicate robots tags`,
  );
  assert(
    doc.querySelectorAll('meta[property="og:title"]').length === 1,
    `${routePath} has duplicate OG titles`,
  );
  assert(
    doc.querySelectorAll('meta[name="twitter:title"]').length === 1,
    `${routePath} has duplicate Twitter titles`,
  );
  assert(
    doc.querySelectorAll('meta[property^="twitter:"]').length === 0,
    `${routePath} has legacy Twitter property tags`,
  );

  const robots =
    doc.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";
  const canonicals = doc.querySelectorAll('link[rel="canonical"]');
  if (isDiagnostics) {
    assert(robots.includes("noindex"), "/diagnostics is not noindex");
    assert(
      canonicals.length === 0,
      "/diagnostics unexpectedly has a canonical",
    );
  } else {
    assert(!robots.includes("noindex"), `${routePath} is unexpectedly noindex`);
    assert(
      robots.includes("max-image-preview:large"),
      `${routePath} lacks large image previews`,
    );
    assert(
      canonicals.length === 1,
      `${routePath} does not have exactly one canonical`,
    );
    assert(
      canonicals[0].getAttribute("href") === expectedCanonical,
      `${routePath} has the wrong canonical`,
    );
    assert(
      !expectedCanonical.includes("?") && !expectedCanonical.includes("#"),
      `${routePath} canonical is not path-only`,
    );
    assert(
      doc.querySelector('meta[property="og:url"]')?.getAttribute("content") ===
        expectedCanonical,
      `${routePath} has a conflicting og:url`,
    );
    assert(
      doc.querySelector('meta[name="twitter:url"]')?.getAttribute("content") ===
        expectedCanonical,
      `${routePath} has a conflicting twitter:url`,
    );
  }

  assert(
    doc.querySelector('meta[property="og:image"]')?.getAttribute("content") ===
      `${SITE_URL}/og-image.jpg`,
    `${routePath} has the wrong OG image`,
  );
  validateJsonLd(doc, routePath);

  const manifestHydration = doc.querySelectorAll(
    `#${PRERENDERED_MATCH_MANIFEST_ID}`,
  );
  if (expectedManifest) {
    assert(
      manifestHydration.length === 1,
      `${routePath} does not have exactly one embedded match manifest`,
    );
    assert(
      manifestHydration[0].getAttribute("type") === "application/json",
      `${routePath} manifest hydration has the wrong type`,
    );
    const embeddedManifest = JSON.parse(
      manifestHydration[0].textContent ?? "",
    ) as unknown;
    assert(
      JSON.stringify(embeddedManifest) === JSON.stringify(expectedManifest),
      `${routePath} embedded manifest differs from match-manifest.json`,
    );
    const actualHrefs = Array.from(doc.querySelectorAll("a[href]"))
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => /^\/sports-prediction\/\d+\/$/.test(href))
      .sort();
    const expectedHrefs = (
      expectedMatchHrefs ??
      expectedManifest.matches.map((match) => predictionDetailPath(match))
    ).sort();
    assert(
      JSON.stringify(actualHrefs) === JSON.stringify(expectedHrefs),
      `${routePath} static match links differ from the manifest`,
    );
  } else {
    assert(
      manifestHydration.length === 0,
      `${routePath} has an unexpected embedded match manifest`,
    );
  }

  const hydration = doc.querySelectorAll(`#${PRERENDERED_PREDICTION_ID}`);
  if (!prediction) {
    assert(hydration.length === 0, `${routePath} has unexpected match data`);
    return;
  }
  assert(
    hydration.length === 1,
    `${routePath} does not have exactly one hydration record`,
  );
  assert(
    hydration[0].getAttribute("type") === "application/json",
    `${routePath} hydration record has the wrong type`,
  );
  const embedded = JSON.parse(hydration[0].textContent ?? "") as unknown;
  assert(
    JSON.stringify(embedded) === JSON.stringify(prediction),
    `${routePath} hydration data differs from the manifest`,
  );
  const text = root?.textContent ?? "";
  assert(
    text.includes(prediction.home_team) && text.includes(prediction.away_team),
    `${routePath} does not contain its real team names`,
  );
}

async function readManifest(): Promise<MatchManifest<Prediction>> {
  const parsed = JSON.parse(
    await readFile(path.join(outputDir, MATCH_MANIFEST_PATH.slice(1)), "utf8"),
  ) as MatchManifest<Prediction>;
  assert(parsed.version === 1, "Unsupported match manifest version");
  assert(
    parsed.source === "espn-odds",
    "Match manifest has no real feed source",
  );
  assert(
    Number.isFinite(Date.parse(parsed.generatedAt)),
    "Match manifest has an invalid generation time",
  );
  assert(Array.isArray(parsed.matches), "Match manifest has no matches array");
  assert(
    Array.isArray(parsed.warnings),
    "Match manifest has no warnings array",
  );
  const ids = new Set<string>();
  for (const match of parsed.matches) {
    assert(
      isPrediction(match),
      "Match manifest contains an invalid prediction",
    );
    const id = String(match.id);
    assert(!ids.has(id), `Duplicate match manifest ID ${id}`);
    ids.add(id);
    assert(
      /^\d+$/.test(id) && String(Number(id)) === id,
      `Match ${id} does not have a canonical numeric ESPN ID`,
    );
    const pickPrice = match.odds[match.prediction];
    assert(
      typeof pickPrice === "number" &&
        Number.isFinite(pickPrice) &&
        pickPrice > 1,
      `Match ${id} has no real price for its displayed pick`,
    );
  }
  return parsed;
}

async function verifyMatchDirectories(manifest: MatchManifest<Prediction>) {
  let entries;
  try {
    entries = await readdir(path.join(outputDir, "sports-prediction"), {
      withFileTypes: true,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") entries = [];
    else throw error;
  }
  const actual = entries
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const expected = manifest.matches.map((match) => String(match.id)).sort();
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    "Generated match directories differ from the manifest (possible stale pages)",
  );
}

async function verifyEditorialCollection(manifest: MatchManifest<Prediction>) {
  assert(
    LEAGUE_HUBS.length === 3,
    "The launch requires exactly three league hubs",
  );
  assert(
    FOCUSED_GUIDES.length === 8,
    "The launch requires exactly eight focused guides",
  );
  assert(
    CALCULATOR_ROUTES.length === 2,
    "The launch requires exactly two calculators",
  );
  assert(
    MATCH_PREVIEWS.length >= 1,
    "The reusable preview collection needs an original example",
  );

  const routePaths = PRERENDER_ROUTES.map((route) => route.path);
  assert(
    new Set(routePaths).size === routePaths.length,
    "Duplicate paths exist in the prerender manifest",
  );

  const routeKey = (value: string) => {
    const pathname = new URL(value, `${SITE_URL}/`).pathname;
    return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  };
  const knownPaths = new Set([
    ...routePaths.map(routeKey),
    ...manifest.matches.map((match) => routeKey(predictionDetailPath(match))),
  ]);
  const descriptors = [
    ...LEAGUE_HUBS.map((hub) => ({
      path: leagueHubPath(hub.slug),
      title: hub.title,
      sections: hub.sections,
    })),
    ...FOCUSED_GUIDES.map((guide) => ({
      path: focusGuidePath(guide.slug),
      title: guide.title,
      sections: guide.sections,
    })),
    ...MATCH_PREVIEWS.map((preview) => ({
      path: matchPreviewPath(preview.slug),
      title: preview.title,
      sections: preview.sections,
    })),
    ...CALCULATOR_ROUTES.map((calculator) => ({
      path: calculator.path,
      title: calculator.title,
      sections: [],
    })),
  ];

  for (const descriptor of descriptors) {
    const html = await readFile(
      path.join(outputDir, prerenderOutputPath(descriptor.path)),
      "utf8",
    );
    const doc = new JSDOM(html).window.document as unknown as Document;
    const text = doc.getElementById("root")?.textContent ?? "";
    const heading = doc.querySelector("#root h1")?.textContent?.trim() ?? "";
    assert(
      doc.title.length > 10,
      `${descriptor.path} has a generic or missing title`,
    );
    assert(
      heading.includes(descriptor.title),
      `${descriptor.path} has an unexpected H1: ${heading}`,
    );
    assert(text.length > 500, `${descriptor.path} has thin editorial content`);
    assert(
      !/lorem ipsum|demo team|placeholder team/i.test(text),
      `${descriptor.path} contains demonstration copy`,
    );
    for (const section of descriptor.sections) {
      assert(
        text.includes(section.heading),
        `${descriptor.path} is missing section: ${section.heading}`,
      );
    }
    if (
      CALCULATOR_ROUTES.some(
        (calculator) => calculator.path === descriptor.path,
      )
    ) {
      assert(
        doc.querySelector("form"),
        `${descriptor.path} has no interactive form`,
      );
    }

    for (const anchor of Array.from(doc.querySelectorAll("a[href]"))) {
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const url = new URL(href, `${SITE_URL}/`);
      if (url.pathname.startsWith("/api/") || path.extname(url.pathname))
        continue;
      assert(
        knownPaths.has(routeKey(url.pathname)),
        `${descriptor.path} links to an unknown internal route: ${href}`,
      );
    }
  }

  for (const preview of MATCH_PREVIEWS) {
    const html = await readFile(
      path.join(outputDir, prerenderOutputPath(matchPreviewPath(preview.slug))),
      "utf8",
    );
    const doc = new JSDOM(html).window.document as unknown as Document;
    const text = doc.getElementById("root")?.textContent ?? "";
    const hrefs = Array.from(doc.querySelectorAll("a[href]")).map((anchor) =>
      anchor.getAttribute("href"),
    );
    assert(
      text.includes(preview.statusNote),
      `${preview.slug} lacks its dated status note`,
    );
    assert(
      text.includes(String(preview.espnEventId)),
      `${preview.slug} lacks its ESPN event identity`,
    );
    for (const source of preview.sources) {
      assert(
        hrefs.includes(source.url),
        `${preview.slug} lacks source link: ${source.label}`,
      );
    }
  }
}

async function main() {
  const manifest = await readManifest();
  for (const route of PRERENDER_ROUTES) {
    const editorialManifest = editorialManifestForRoute(route.path, manifest);
    await verifyRoute(
      route.path,
      prerenderOutputPath(route.path),
      undefined,
      editorialManifest?.manifest,
      editorialManifest?.expectedMatches.map((match) =>
        predictionDetailPath(match),
      ),
    );
  }
  for (const match of manifest.matches) {
    const routePath = predictionDetailPath(match);
    await verifyRoute(routePath, prerenderOutputPath(routePath), match);
  }
  await verifyMatchDirectories(manifest);
  await verifyEditorialCollection(manifest);

  const baseUrls = PRERENDER_ROUTES.filter(
    (route) => route.includeInSitemap,
  ).map((route) =>
    normalizeCanonicalUrl(new URL(route.path, `${SITE_URL}/`).toString()),
  );
  const expectedUrls = [
    ...baseUrls,
    ...manifest.matches.map((match) =>
      normalizeCanonicalUrl(
        new URL(predictionDetailPath(match), `${SITE_URL}/`).toString(),
      ),
    ),
  ];
  const actualUrls = sitemapUrls(
    await readFile(path.join(outputDir, "sitemap.xml"), "utf8"),
  );
  assert(
    JSON.stringify(actualUrls) === JSON.stringify(expectedUrls),
    "Deployed sitemap differs from the base routes and match manifest",
  );
  assert(
    actualUrls.every((url) => !url.includes("?") && !url.includes("#")),
    "Sitemap contains non-path canonical URLs",
  );
  const publicUrls = sitemapUrls(
    await readFile(path.join(rootDir, "public", "sitemap.xml"), "utf8"),
  );
  assert(
    JSON.stringify(publicUrls) === JSON.stringify(baseUrls),
    "Source sitemap differs from the maintained base routes",
  );

  const notFoundDoc = new JSDOM(
    await readFile(path.join(outputDir, "404.html"), "utf8"),
  ).window.document;
  assert(
    notFoundDoc.querySelector("#root h1")?.textContent === "404",
    "404.html has no 404 heading",
  );
  assert(
    notFoundDoc
      .querySelector('meta[name="robots"]')
      ?.getAttribute("content")
      ?.includes("noindex"),
    "404.html is not noindex",
  );
  assert(
    !notFoundDoc.querySelector('link[rel="canonical"]'),
    "404.html has a canonical",
  );
  assert(
    !notFoundDoc.querySelector("#root")?.hasAttribute("data-prerendered"),
    "404.html must not be hydrated",
  );

  const image = await readFile(path.join(outputDir, "og-image.jpg"));
  const dimensions = jpegDimensions(image);
  assert(
    dimensions.width === 1200 && dimensions.height === 630,
    `Unexpected OG dimensions: ${dimensions.width}x${dimensions.height}`,
  );

  console.log(
    `Verified ${PRERENDER_ROUTES.length + manifest.matches.length} prerendered routes (${manifest.matches.length} matches), ${actualUrls.length} sitemap URLs, ${LEAGUE_HUBS.length} hubs, ${FOCUSED_GUIDES.length} guides, ${CALCULATOR_ROUTES.length} calculators, ${MATCH_PREVIEWS.length} original previews, editorial links, manifest/hydration consistency, 404.html and a ${dimensions.width}x${dimensions.height} OG image.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
