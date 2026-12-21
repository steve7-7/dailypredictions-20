import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import puppeteer, {
  type Browser,
  type HTTPRequest,
  type Page,
} from "puppeteer-core";

type Mode = "success" | "empty" | "error" | "fallback" | "premium";
type Route = "stats" | "past-predictions";

const routes: Route[] = ["stats", "past-predictions"];
const freeRows = [
  {
    id: "browser-win",
    fixture_name: "Browser Alpha vs Browser Beta",
    prediction_type: "Over 2.5 Goals",
    odd_value: 2.1,
    status: "win",
    access_level: "free",
    created_at: "2026-12-01T10:00:00Z",
  },
  {
    id: "browser-pending",
    fixture_name: "Browser Gamma vs Browser Delta",
    prediction_type: "Home win",
    odd_value: "1.85",
    status: "pending",
    access_level: "free",
    created_at: "2026-12-02T10:00:00Z",
  },
];
const legacyRows = [
  {
    id: "browser-legacy",
    match_dat: "2026-12-03T10:00:00Z",
    home_team: "Browser Legacy Alpha",
    away_team: "Browser Legacy Beta",
    tip: "Draw",
    result: "WIN",
    tip_successful: true,
    tip_profit: 1,
    stake_units: 1,
    tip_odd: 2,
    fair_odd: null,
  },
];

export function chromiumExecutable(): string {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter((value): value is string => Boolean(value));
  const executable = candidates.find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error(
      "No Chrome/Chromium executable found. Set CHROME_BIN to run the production browser verification.",
    );
  }
  return executable;
}

function corsHeaders(): Record<string, string> {
  return {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "apikey, authorization, content-type",
    "access-control-allow-methods": "GET, OPTIONS",
    "cache-control": "no-store",
  };
}

async function respondJson(
  request: HTTPRequest,
  status: number,
  payload: unknown,
): Promise<void> {
  await request.respond({
    status,
    headers: corsHeaders(),
    body: JSON.stringify(payload),
  });
}

export async function waitForText(
  page: Page,
  text: string,
  timeout = 15_000,
): Promise<void> {
  await page.waitForFunction(
    (needle) => document.body.innerText.includes(needle),
    { timeout },
    text,
  );
}

export async function bodyText(page: Page): Promise<string> {
  return page.evaluate(() => document.body.innerText);
}

interface Scenario {
  page: Page;
  setMode: (mode: Mode) => void;
  releaseTable: () => Promise<void>;
  tableSeen: () => Promise<void>;
  resetTableSeen: () => void;
  tableUrls: string[];
  pageErrors: Error[];
  driverErrors: Error[];
  counts: () => { edgeCalls: number; apiCalls: number };
}

async function openScenario(
  browser: Browser,
  origin: string,
  route: Route,
  initialMode: Mode,
  holdTable = false,
): Promise<Scenario> {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  let mode = initialMode;
  let heldRequest: HTTPRequest | null = null;
  let notifyTable: () => void = () => {};
  let tableSeen = new Promise<void>((resolve) => {
    notifyTable = resolve;
  });
  const tableUrls: string[] = [];
  const pageErrors: Error[] = [];
  const driverErrors: Error[] = [];
  let edgeCalls = 0;
  let apiCalls = 0;

  page.on("pageerror", (error) => {
    pageErrors.push(error instanceof Error ? error : new Error(String(error)));
  });
  page.on("request", (request) => {
    void (async () => {
      const url = request.url();
      const isTable = url.includes("/rest/v1/predictions?");
      const isEdge = url.includes("/functions/v1/rapidapi");
      const isApi = url.includes("/api/betigolo-history");
      const isStandings =
        url.includes("site.api.espn.com") && url.includes("/standings");

      if (request.method() === "OPTIONS" && (isTable || isEdge)) {
        await request.respond({
          status: 204,
          headers: corsHeaders(),
          body: "",
        });
        return;
      }
      if (isStandings) {
        await respondJson(request, 200, { standings: [] });
        return;
      }
      if (isTable) {
        tableUrls.push(url);
        notifyTable();
        if (holdTable && !heldRequest) {
          heldRequest = request;
          return;
        }
        if (mode === "success") await respondJson(request, 200, freeRows);
        else if (mode === "empty") await respondJson(request, 200, []);
        else if (mode === "premium") {
          await respondJson(request, 200, [
            {
              ...freeRows[0],
              fixture_name: "Browser Premium Secret",
              access_level: "premium",
            },
          ]);
        } else {
          await respondJson(request, 503, {
            error: "Browser test table unavailable",
          });
        }
        return;
      }
      if (isEdge) {
        edgeCalls += 1;
        await respondJson(request, 503, {
          error: "Browser test edge unavailable",
        });
        return;
      }
      if (isApi) {
        apiCalls += 1;
        if (mode === "fallback") await respondJson(request, 200, legacyRows);
        else
          await respondJson(request, 503, {
            error: "Browser test API unavailable",
          });
        return;
      }

      const parsed = new URL(url);
      if (
        parsed.origin !== origin &&
        parsed.protocol !== "data:" &&
        parsed.protocol !== "blob:"
      ) {
        await request.abort("blockedbyclient");
        return;
      }
      await request.continue();
    })().catch((error: unknown) => {
      driverErrors.push(
        error instanceof Error ? error : new Error(String(error)),
      );
    });
  });

  const response = await page.goto(`${origin}/${route}/`, {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  assert(response?.status() === 200, `${route} returned ${response?.status()}`);

  return {
    page,
    setMode: (value) => {
      mode = value;
    },
    releaseTable: async () => {
      assert(heldRequest, "Expected a held table request");
      const request = heldRequest;
      heldRequest = null;
      await respondJson(request, 200, freeRows);
    },
    tableSeen: () => tableSeen,
    resetTableSeen: () => {
      tableSeen = new Promise<void>((resolve) => {
        notifyTable = resolve;
      });
    },
    tableUrls,
    pageErrors,
    driverErrors,
    counts: () => ({ edgeCalls, apiCalls }),
  };
}

function assertNoBrowserErrors(scenario: Scenario, label: string): void {
  assert(
    scenario.pageErrors.length === 0,
    `${label} browser errors: ${scenario.pageErrors.map((error) => error.message).join("; ")}`,
  );
  assert(
    scenario.driverErrors.length === 0,
    `${label} request driver errors: ${scenario.driverErrors.map((error) => error.message).join("; ")}`,
  );
}

async function closeScenario(scenario: Scenario): Promise<void> {
  await scenario.page.close();
}

/** Exercise the compiled production app, not a source-level jsdom render. */
export async function verifyHistoryBrowser(origin: string): Promise<number> {
  const browser = await puppeteer.launch({
    executablePath: chromiumExecutable(),
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  });
  let completed = 0;

  try {
    for (const route of routes) {
      const scenario = await openScenario(
        browser,
        origin,
        route,
        "success",
        true,
      );
      try {
        await scenario.tableSeen();
        const loading =
          route === "stats"
            ? "Loading the public prediction record…"
            : "Loading history…";
        assert((await bodyText(scenario.page)).includes(loading));
        await scenario.releaseTable();
        await waitForText(
          scenario.page,
          route === "stats"
            ? "Source and coverage"
            : "Source: Supabase public predictions",
        );
        const text = await bodyText(scenario.page);
        if (route === "stats") assert(text.includes("2 stored public rows"));
        else
          assert(
            text.includes("Browser Alpha") && text.includes("Browser Gamma"),
          );
        assert(!text.includes(loading));
        assert(
          scenario.tableUrls.every((url) =>
            url.includes("access_level=eq.free"),
          ),
        );
        assert.deepEqual(scenario.counts(), { edgeCalls: 0, apiCalls: 0 });
        assertNoBrowserErrors(scenario, `${route} loading/success`);
        completed += 1;
      } finally {
        await closeScenario(scenario);
      }
    }

    for (const route of routes) {
      const scenario = await openScenario(browser, origin, route, "empty");
      try {
        await waitForText(
          scenario.page,
          route === "stats"
            ? "No public prediction rows yet"
            : "No prediction history yet",
        );
        const text = await bodyText(scenario.page);
        assert(text.includes("No demonstration"));
        assert(!text.includes("Browser Alpha"));
        assert.deepEqual(scenario.counts(), { edgeCalls: 0, apiCalls: 0 });
        assertNoBrowserErrors(scenario, `${route} empty`);
        completed += 1;
      } finally {
        await closeScenario(scenario);
      }
    }

    for (const route of routes) {
      const scenario = await openScenario(browser, origin, route, "error");
      try {
        await waitForText(
          scenario.page,
          route === "stats"
            ? "Performance record unavailable"
            : "Error loading history",
        );
        assert((await bodyText(scenario.page)).includes("Try again"));
        assert.deepEqual(scenario.counts(), { edgeCalls: 1, apiCalls: 1 });
        if (route === "past-predictions") {
          scenario.resetTableSeen();
          scenario.setMode("success");
          const clicked = await scenario.page.evaluate(() => {
            const button = [...document.querySelectorAll("button")].find(
              (candidate) => candidate.textContent?.includes("Try again"),
            );
            if (!(button instanceof HTMLButtonElement)) return false;
            button.click();
            return true;
          });
          assert(clicked, "History retry button was not found");
          await waitForText(
            scenario.page,
            "Source: Supabase public predictions",
          );
          assert((await bodyText(scenario.page)).includes("Browser Alpha"));
        }
        assertNoBrowserErrors(scenario, `${route} error/retry`);
        completed += 1;
      } finally {
        await closeScenario(scenario);
      }
    }

    for (const route of routes) {
      const scenario = await openScenario(browser, origin, route, "fallback");
      try {
        await waitForText(scenario.page, "Legacy history API");
        const text = await bodyText(scenario.page);
        if (route === "stats") assert(text.includes("1 stored public row"));
        else assert(text.includes("Browser Legacy Alpha"));
        assert(text.includes("Fallback diagnostics (2)"));
        assert(
          !text.includes(
            "Only rows explicitly marked free are read from the public Supabase table",
          ),
        );
        assert.deepEqual(scenario.counts(), { edgeCalls: 1, apiCalls: 1 });
        assertNoBrowserErrors(scenario, `${route} fallback`);
        completed += 1;
      } finally {
        await closeScenario(scenario);
      }
    }

    for (const route of routes) {
      const scenario = await openScenario(browser, origin, route, "premium");
      try {
        await waitForText(
          scenario.page,
          route === "stats"
            ? "Performance record unavailable"
            : "Error loading history",
        );
        const text = await bodyText(scenario.page);
        assert(!text.includes("Browser Premium Secret"));
        assert(text.includes("not explicitly marked free"));
        assertNoBrowserErrors(scenario, `${route} premium rejection`);
        completed += 1;
      } finally {
        await closeScenario(scenario);
      }
    }
  } finally {
    await browser.close();
  }

  return completed;
}
