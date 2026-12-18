import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import {
  normalizeCanonicalUrl,
  PRERENDER_ROUTES,
  prerenderOutputPath,
  SITE_URL,
} from "../shared/seoRoutes";
import type { SEOProps } from "../client/hooks/useSEO";
import type { PrerenderedRoute } from "../client/prerender";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const outputDir = path.join(rootDir, "dist", "spa");

function serializeDocument(dom: JSDOM): string {
  return `<!doctype html>\n${dom.window.document.documentElement.outerHTML}\n`;
}

function createSitemap(): string {
  const urls = PRERENDER_ROUTES.filter((route) => route.includeInSitemap)
    .map((route) => {
      const loc = normalizeCanonicalUrl(
        new URL(route.path, `${SITE_URL}/`).toString(),
      );
      return `  <url><loc>${loc}</loc><changefreq>${route.changefreq}</changefreq></url>`;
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
  if (robots?.includes("noindex")) {
    throw new Error(`${routePath} is unexpectedly noindex`);
  }
  if (!robots?.includes("max-image-preview:large")) {
    throw new Error(`${routePath} is missing max-image-preview:large`);
  }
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
    )) as {
      renderRoute: (url: string) => Promise<PrerenderedRoute>;
    };
    const { applySEOToDocument } = (await vite.ssrLoadModule(
      "/client/hooks/useSEO.ts",
    )) as {
      applySEOToDocument: (doc: Document, seo: SEOProps) => void;
    };

    for (const route of PRERENDER_ROUTES) {
      const rendered = await renderRoute(route.path);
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
      validateRenderedRoute(route.path, doc, rendered.seo);

      const destination = path.join(outputDir, prerenderOutputPath(route.path));
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, serializeDocument(dom));
      console.log(
        `Prerendered ${route.path} -> ${prerenderOutputPath(route.path)}`,
      );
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

    const sitemap = createSitemap();
    await writeFile(path.join(outputDir, "sitemap.xml"), sitemap);
    await writeFile(path.join(rootDir, "public", "sitemap.xml"), sitemap);
    console.log("Generated 404.html and sitemap.xml");
  } finally {
    await vite.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
