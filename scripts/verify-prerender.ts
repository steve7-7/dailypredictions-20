import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import {
  normalizeCanonicalUrl,
  PRERENDER_ROUTES,
  prerenderOutputPath,
  SITE_URL,
} from "../shared/seoRoutes";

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

async function verifyRoute(routePath: string, outputPath: string) {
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
}

async function main() {
  for (const route of PRERENDER_ROUTES) {
    await verifyRoute(route.path, prerenderOutputPath(route.path));
  }

  const sitemap = await readFile(path.join(outputDir, "sitemap.xml"), "utf8");
  const actualUrls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g)).map(
    (match) => match[1],
  );
  const expectedUrls = PRERENDER_ROUTES.filter(
    (route) => route.includeInSitemap,
  ).map((route) =>
    normalizeCanonicalUrl(new URL(route.path, `${SITE_URL}/`).toString()),
  );
  assert(
    JSON.stringify(actualUrls) === JSON.stringify(expectedUrls),
    "Deployed sitemap differs from the route manifest",
  );
  assert(
    actualUrls.every((url) => !url.includes("?")),
    "Sitemap contains query URLs",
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
    `Verified ${PRERENDER_ROUTES.length} prerendered routes, ${actualUrls.length} sitemap URLs, 404.html and a ${dimensions.width}x${dimensions.height} OG image.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
