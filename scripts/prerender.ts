import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createServer, type ViteDevServer } from "vite";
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
import type { Prediction } from "../client/lib/prediction";
import type { SEOProps } from "../client/hooks/useSEO";
import type { PrerenderedRoute } from "../client/prerender";
import type { EspnOddsPayload } from "../shared/espnOdds";
import { fetchEspnOddsForPrerender } from "../server/routes/odds";
import {
  assertCompleteFeed,
  createMatchManifest,
  serializeHydrationData,
  serializeMatchManifest,
} from "./lib/matchManifest";
import { editorialManifestForRoute } from "./lib/editorialPrerender";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const outputDir = path.join(rootDir, "dist", "spa");

type RenderRoute = (
  url: string,
  prediction?: Prediction | null,
  matchManifest?: MatchManifest<Prediction>,
) => Promise<PrerenderedRoute>;
type OddsRowMapper = (
  row: EspnOddsPayload["matches"][number],
  fetchedAt: string,
) => Prediction;

function serializeDocument(dom: JSDOM): string {
  return `<!doctype html>\n${dom.window.document.documentElement.outerHTML}\n`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function createSitemap(manifest: MatchManifest<Prediction> | null): string {
  const routes = [
    ...PRERENDER_ROUTES.filter((route) => route.includeInSitemap).map(
      (route) => ({ path: route.path, changefreq: route.changefreq }),
    ),
    ...(manifest?.matches ?? []).map((match) => ({
      path: predictionDetailPath(match),
      changefreq: "daily" as const,
    })),
  ];
  const urls = routes
    .map((route) => {
      const loc = normalizeCanonicalUrl(
        new URL(route.path, `${SITE_URL}/`).toString(),
      );
      return `  <url><loc>${escapeXml(loc)}</loc><changefreq>${route.changefreq}</changefreq></url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function getRoot(doc: Document): HTMLElement {
  const root = doc.getElementById("root");
  if (!root) throw new Error("The HTML template has no #root element");
  return root;
}

function validateRenderedRoute(
  routePath: string,
  doc: Document,
  seo: SEOProps | null,
) {
  if (!seo) throw new Error(`${routePath} did not provide SEO metadata`);
  if (!doc.querySelector("#root h1")) {
    throw new Error(`${routePath} did not prerender a visible H1`);
  }
  if ((getRoot(doc).textContent ?? "").trim().length < 100) {
    throw new Error(`${routePath} prerendered with insufficient HTML content`);
  }

  const robots = doc.head
    .querySelector('meta[name="robots"]')
    ?.getAttribute("content");
  const canonical = doc.head
    .querySelector('link[rel="canonical"]')
    ?.getAttribute("href");

  if (routePath === "/diagnostics") {
    if (!robots?.includes("noindex")) {
      throw new Error("/diagnostics must remain noindex");
    }
    if (canonical) throw new Error("/diagnostics must not declare a canonical");
    return;
  }

  const expectedCanonical = normalizeCanonicalUrl(
    new URL(routePath, `${SITE_URL}/`).toString(),
  );
  if (canonical !== expectedCanonical) {
    throw new Error(
      `${routePath} canonical mismatch: expected ${expectedCanonical}, received ${canonical}`,
    );
  }
  if (canonical?.includes("?") || canonical?.includes("#")) {
    throw new Error(`${routePath} canonical is not a clean path`);
  }
  if (robots?.includes("noindex")) {
    throw new Error(`${routePath} is unexpectedly noindex`);
  }
  if (!robots?.includes("max-image-preview:large")) {
    throw new Error(`${routePath} is missing max-image-preview:large`);
  }
}

async function loadMatchManifest(
  vite: ViteDevServer,
): Promise<MatchManifest<Prediction>> {
  let payload: EspnOddsPayload;
  const fixturePath = process.env.PRERENDER_MATCH_FIXTURE;
  if (fixturePath) {
    // Explicit local/CI test hook. Production builds never set this variable.
    console.warn(`Using test-only ESPN payload fixture: ${fixturePath}`);
    payload = JSON.parse(
      await readFile(path.resolve(rootDir, fixturePath), "utf8"),
    ) as EspnOddsPayload;
  } else {
    payload = await fetchEspnOddsForPrerender();
  }

  if (!payload || !Array.isArray(payload.matches)) {
    throw new Error("ESPN odds feed returned an invalid payload");
  }
  const { espnOddsRowToPrediction } = (await vite.ssrLoadModule(
    "/client/services/espnDirect.ts",
  )) as { espnOddsRowToPrediction: OddsRowMapper };
  const manifest = createMatchManifest(payload, espnOddsRowToPrediction);
  assertCompleteFeed(manifest);
  await writeFile(
    path.join(outputDir, MATCH_MANIFEST_PATH.slice(1)),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  console.log(
    `Generated match manifest with ${manifest.matches.length} eligible ESPN matches`,
  );
  return manifest;
}

/** Remove stale numeric match directories when prerender is run without a clean Vite build. */
async function removeStaleMatchPages(): Promise<void> {
  const boardDir = path.join(outputDir, "sports-prediction");
  let entries;
  try {
    entries = await readdir(boardDir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
      .map((entry) => rm(path.join(boardDir, entry.name), { recursive: true })),
  );
}

async function main() {
  const template = await readFile(path.join(outputDir, "index.html"), "utf8");
  const vite = await createServer({
    root: rootDir,
    configFile: path.join(rootDir, "vite.config.ts"),
    mode: "production",
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true, hmr: false },
  });

  try {
    const { renderRoute } = (await vite.ssrLoadModule(
      "/client/prerender.tsx",
    )) as { renderRoute: RenderRoute };
    const { applySEOToDocument } = (await vite.ssrLoadModule(
      "/client/hooks/useSEO.ts",
    )) as {
      applySEOToDocument: (doc: Document, seo: SEOProps) => void;
    };
    const manifest = await loadMatchManifest(vite);
    await removeStaleMatchPages();

    const writeRoute = async (
      routePath: string,
      prediction: Prediction | null = null,
      matchManifest?: MatchManifest<Prediction>,
    ) => {
      const rendered = await renderRoute(routePath, prediction, matchManifest);
      const dom = new JSDOM(template);
      const doc = dom.window.document as unknown as Document;

      applySEOToDocument(
        doc,
        rendered.seo ?? {
          title: "Missing route metadata",
          description: "Missing route metadata",
          noIndex: true,
        },
      );
      const root = getRoot(doc);
      root.innerHTML = rendered.html;
      root.setAttribute("data-prerendered", "true");
      if (prediction) {
        const hydration = doc.createElement("script");
        hydration.id = PRERENDERED_PREDICTION_ID;
        hydration.type = "application/json";
        hydration.textContent = serializeHydrationData(prediction);
        doc.body.appendChild(hydration);
      }
      if (matchManifest) {
        const hydration = doc.createElement("script");
        hydration.id = PRERENDERED_MATCH_MANIFEST_ID;
        hydration.type = "application/json";
        hydration.textContent = serializeMatchManifest(matchManifest);
        doc.body.appendChild(hydration);
      }
      validateRenderedRoute(routePath, doc, rendered.seo);

      const destination = path.join(outputDir, prerenderOutputPath(routePath));
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, serializeDocument(dom));
      console.log(
        `Prerendered ${routePath} -> ${prerenderOutputPath(routePath)}`,
      );
    };

    for (const route of PRERENDER_ROUTES) {
      const editorialManifest = editorialManifestForRoute(route.path, manifest);
      await writeRoute(route.path, null, editorialManifest?.manifest);
    }
    for (const match of manifest.matches) {
      await writeRoute(predictionDetailPath(match), match);
    }

    // A real noindex 404 document. It is intentionally not hydrated because the
    // requested unknown URL can differ from the /404 URL used to render it.
    const notFound = await renderRoute("/404");
    const notFoundDom = new JSDOM(template);
    const notFoundDoc = notFoundDom.window.document as unknown as Document;
    applySEOToDocument(
      notFoundDoc,
      notFound.seo ?? {
        title: "Page Not Found | ScorePredicted",
        description: "The requested page could not be found.",
        noIndex: true,
      },
    );
    notFoundDoc.getElementById("page-structured-data")?.remove();
    getRoot(notFoundDoc).innerHTML = notFound.html;
    await writeFile(
      path.join(outputDir, "404.html"),
      serializeDocument(notFoundDom),
    );

    const sitemap = createSitemap(manifest);
    await writeFile(path.join(outputDir, "sitemap.xml"), sitemap);
    // Only fixed routes belong in the maintained source file; match URLs are
    // build output and must never become stale tracked content.
    await writeFile(
      path.join(rootDir, "public", "sitemap.xml"),
      createSitemap(null),
    );
    console.log(
      `Generated 404.html and sitemap.xml with ${manifest.matches.length} match URLs`,
    );
  } finally {
    await vite.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
