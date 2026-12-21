import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import { access, readFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import type { MatchManifest } from "../shared/matchManifest";
import type { Prediction } from "../client/lib/prediction";
import { normalizeCanonicalUrl, SITE_URL } from "../shared/seoRoutes";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "../shared/editorial";
import { verifyHistoryBrowser } from "./lib/verifyHistoryBrowser";
import { verifyPredictionDetailsBrowser } from "./lib/verifyPredictionDetailsBrowser";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function availablePort(): Promise<number> {
  const listener = net.createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const address = listener.address();
  assert(
    address && typeof address === "object",
    "Could not allocate a test port",
  );
  const { port } = address;
  listener.close();
  await once(listener, "close");
  return port;
}

async function waitUntilListening(
  child: ChildProcessWithoutNullStreams,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => {
      reject(new Error(`Production server did not start. Output: ${output}`));
    }, 15_000);

    const onData = (chunk: Buffer) => {
      output += chunk.toString();
      if (output.includes("Frontend:")) {
        clearTimeout(timeout);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(
        new Error(
          `Production server exited early (${code}). Output: ${output}`,
        ),
      );
    });
  });
}

async function stop(child: ChildProcessWithoutNullStreams) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  const forceKill = setTimeout(() => child.kill("SIGKILL"), 5_000);
  child.kill("SIGTERM");
  await exited;
  clearTimeout(forceKill);
}

async function main() {
  const serverPath = path.join(rootDir, "dist", "server", "node-build.mjs");
  const manifest = JSON.parse(
    await readFile(
      path.join(rootDir, "dist", "spa", "match-manifest.json"),
      "utf8",
    ),
  ) as MatchManifest<Prediction>;
  await access(serverPath);
  const port = await availablePort();
  const child = spawn(process.execPath, [serverPath], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port), NODE_ENV: "production" },
    stdio: "pipe",
  });

  try {
    await waitUntilListening(child);
    const request = async (
      route: string,
      redirect: RequestRedirect = "manual",
    ) => {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        redirect,
      });
      return { response, body: await response.text() };
    };

    const home = await request("/");
    assert(home.response.status === 200, `/ returned ${home.response.status}`);
    assert(
      home.body.includes('data-prerendered="true"'),
      "/ is not prerendered",
    );
    assert(
      home.body.includes(
        `<link rel="canonical" href="https://dailyfreepredictions.hyper.co.ke/">`,
      ),
      "/ has the wrong canonical",
    );

    const aboutRedirect = await request("/about");
    assert(
      [301, 302, 307, 308].includes(aboutRedirect.response.status),
      `/about returned ${aboutRedirect.response.status} instead of a trailing-slash redirect`,
    );
    const about = await request("/about/");
    assert(
      about.response.status === 200,
      `/about/ returned ${about.response.status}`,
    );
    assert(
      about.body.includes("https://dailyfreepredictions.hyper.co.ke/about/"),
      "/about/ has the wrong canonical",
    );
    assert(
      about.body.includes("Sports insight built to be clear"),
      "/about/ lacks prerendered content",
    );

    const recordRoutes = [
      "/stats",
      "/past-predictions",
      "/previous-results",
      "/methodology",
    ];
    for (const routePath of recordRoutes) {
      const requestPath = `${routePath}/`;
      const page = await request(requestPath);
      assert(
        page.response.status === 200,
        `${requestPath} returned ${page.response.status}`,
      );
      assert(
        page.body.includes('data-prerendered="true"'),
        `${requestPath} is not prerendered`,
      );
      const doc = new JSDOM(page.body).window.document;
      assert(
        (doc.querySelector("#root h1")?.textContent ?? "").trim().length > 5,
        `${requestPath} has no substantive H1`,
      );
      if (routePath !== "/methodology") {
        assert(
          doc.querySelector('a[href="/methodology"]'),
          `${requestPath} does not link to its methodology`,
        );
      }
      if (routePath === "/methodology") {
        const text = doc.getElementById("root")?.textContent ?? "";
        assert(
          text.includes("Win-rate formula") &&
            text.includes("Current record limitations") &&
            text.includes("not claimed as already completed"),
          "Methodology omitted its formulas or explicit limitations",
        );
      }
    }

    const board = await request("/sports-prediction/");
    assert(
      board.response.status === 200,
      `Prediction board returned ${board.response.status}`,
    );
    assert(
      board.body.includes('data-prerendered="true"'),
      "Prediction board is not prerendered",
    );

    const editorialRoutes = [
      "/leagues",
      ...LEAGUE_HUBS.map((hub) => leagueHubPath(hub.slug)),
      "/calculators",
      ...CALCULATOR_ROUTES.map((calculator) => calculator.path),
      "/betting-guides",
      ...FOCUSED_GUIDES.map((guide) => focusGuidePath(guide.slug)),
      "/match-previews",
      ...MATCH_PREVIEWS.map((preview) => matchPreviewPath(preview.slug)),
    ];
    for (const routePath of editorialRoutes) {
      const requestPath = `${routePath.replace(/\/+$/, "")}/`;
      const editorial = await request(requestPath);
      assert(
        editorial.response.status === 200,
        `${requestPath} returned ${editorial.response.status}`,
      );
      assert(
        editorial.body.includes('data-prerendered="true"'),
        `${requestPath} is not prerendered`,
      );
      const doc = new JSDOM(editorial.body).window.document;
      const expectedCanonical = normalizeCanonicalUrl(
        new URL(routePath, `${SITE_URL}/`).toString(),
      );
      assert(
        doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ===
          expectedCanonical,
        `${requestPath} has the wrong canonical`,
      );
      assert(
        (doc.querySelector("#root h1")?.textContent ?? "").trim().length > 5,
        `${requestPath} has no substantive H1`,
      );
    }

    const unknownHub = await request("/leagues/not-a-league/");
    assert(
      unknownHub.response.status === 404,
      `Unknown league hub returned ${unknownHub.response.status}`,
    );
    assert(
      unknownHub.body.includes("noindex, nofollow"),
      "Unknown league hub is not noindex",
    );

    const manifestResponse = await request("/match-manifest.json");
    assert(
      manifestResponse.response.status === 200,
      `Match manifest returned ${manifestResponse.response.status}`,
    );
    assert(
      JSON.parse(manifestResponse.body).source === "espn-odds",
      "Published match manifest does not identify its ESPN source",
    );

    const generated = manifest.matches[0];
    if (generated) {
      const matchPath = `/sports-prediction/${generated.id}/`;
      const match = await request(
        `${matchPath}?league=${encodeURIComponent(generated.leaguePath ?? "")}`,
      );
      assert(
        match.response.status === 200,
        `Generated match returned ${match.response.status}`,
      );
      const doc = new JSDOM(match.body).window.document;
      const canonical = doc
        .querySelector('link[rel="canonical"]')
        ?.getAttribute("href");
      assert(
        canonical ===
          `https://dailyfreepredictions.hyper.co.ke/sports-prediction/${generated.id}/`,
        "Generated match canonical is not its clean path",
      );
      assert(
        (doc.getElementById("root")?.textContent ?? "").includes(
          generated.home_team,
        ) &&
          (doc.getElementById("root")?.textContent ?? "").includes(
            generated.away_team,
          ),
        "Generated match does not serve its prerendered teams",
      );
      const hydration = JSON.parse(
        doc.getElementById("prerendered-prediction")?.textContent ?? "null",
      ) as Prediction;
      assert(
        hydration.id === generated.id,
        "Generated match hydration data has the wrong ID",
      );

      const htmlSitemap = await request("/sitemap/");
      assert(
        htmlSitemap.response.status === 200,
        `HTML sitemap returned ${htmlSitemap.response.status}`,
      );
      const sitemapDoc = new JSDOM(htmlSitemap.body).window.document;
      assert(
        sitemapDoc.querySelector(`a[href="${matchPath}"]`),
        "HTML sitemap does not serve the generated match link",
      );
      assert(
        sitemapDoc.getElementById("prerendered-match-manifest"),
        "HTML sitemap has no embedded manifest for hydration",
      );
    }

    const unknownMatch = await request(
      "/sports-prediction/0/?league=basketball%2Fnba",
    );
    assert(
      unknownMatch.response.status === 404,
      `Unknown match URL returned ${unknownMatch.response.status}`,
    );
    assert(
      unknownMatch.body.includes("noindex, nofollow"),
      "Unknown match URL is not noindex",
    );
    assert(
      unknownMatch.body.includes(">404</h1>"),
      "Unknown match URL did not receive 404.html",
    );
    assert(
      !unknownMatch.body.includes('rel="canonical"'),
      "Unknown match URL has a conflicting canonical",
    );

    const missing = await request("/definitely-not-a-route");
    assert(
      missing.response.status === 404,
      `Unknown route returned ${missing.response.status}`,
    );
    assert(
      missing.body.includes("noindex, nofollow"),
      "Unknown route is not noindex",
    );
    assert(
      missing.body.includes(">404</h1>"),
      "Unknown route did not receive 404.html",
    );

    const diagnostics = await request("/diagnostics/");
    assert(
      diagnostics.response.status === 200,
      "Diagnostics route is unavailable",
    );
    assert(
      diagnostics.body.includes("noindex, nofollow"),
      "Diagnostics is not noindex",
    );

    const apiMissing = await request("/api/definitely-not-a-route");
    assert(
      apiMissing.response.status === 404,
      "Unknown API route did not return 404",
    );
    assert(
      apiMissing.body.includes("API endpoint not found"),
      "Unknown API route did not return JSON",
    );

    const image = await fetch(`http://127.0.0.1:${port}/og-image.jpg`);
    assert(image.status === 200, `OG image returned ${image.status}`);
    assert(
      image.headers.get("content-type")?.includes("image/jpeg"),
      "OG image has the wrong content type",
    );
    assert((await image.arrayBuffer()).byteLength > 1_000, "OG image is empty");

    const origin = `http://127.0.0.1:${port}`;
    const historyScenarios = await verifyHistoryBrowser(origin);
    const predictionDetailScenarios = await verifyPredictionDetailsBrowser(
      origin,
      manifest,
    );
    const browserScenarios = historyScenarios + predictionDetailScenarios;
    console.log(
      `Production smoke test passed for static, ${editorialRoutes.length} editorial, ${generated ? "generated-match" : "empty-manifest"}, unknown-match/hub, 404, API and image responses, plus ${browserScenarios} compiled-app Chromium scenarios (${historyScenarios} history, ${predictionDetailScenarios} prediction-details).`,
    );
  } finally {
    await stop(child);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
