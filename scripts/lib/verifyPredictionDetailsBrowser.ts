import assert from "node:assert/strict";
import puppeteer, {
  type Browser,
  type HTTPRequest,
  type Page,
} from "puppeteer-core";
import type { Prediction } from "../../client/lib/prediction";
import type { EspnOddsPayload, EspnOddsRow } from "../../shared/espnOdds";
import type { MatchManifest } from "../../shared/matchManifest";
import {
  predictionCanonicalUrl,
  predictionDetailPath,
  predictionLiveDetailPath,
} from "../../shared/seoRoutes";
import {
  bodyText,
  chromiumExecutable,
  waitForText,
} from "./verifyHistoryBrowser";

// Intercepted browser fixtures only. These rows are never written to the build,
// manifest, public content, or a provider and must not be treated as real matches.
const LIVE_ID = 401910117;
const LIVE_HOME = "Browser Live Alpha";
const LIVE_AWAY = "Browser Live Beta";
const LIVE_LEAGUE = "basketball/nba";
const LIVE_KICKOFF = "2026-12-20T18:00:00Z";

const LIVE_ROW: EspnOddsRow = {
  event_id: String(LIVE_ID),
  competition_id: String(LIVE_ID),
  sport: "basketball",
  league: "Browser Test Basketball",
  league_path: LIVE_LEAGUE,
  home_team: LIVE_HOME,
  away_team: LIVE_AWAY,
  home_logo: null,
  away_logo: null,
  kickoff: LIVE_KICKOFF,
  venue: "Browser Test Venue",
  home_form: null,
  away_form: null,
  home_record: null,
  away_record: null,
  odds: {
    home: 1.8,
    draw: null,
    away: 2.1,
    spread: null,
    over_under: null,
    over: null,
    under: null,
    provider: "browser-test",
  },
  is_premium: false,
};

const LIVE_PAYLOAD: EspnOddsPayload = {
  success: true,
  bookmaker: "browser-test",
  provider: "browser-test",
  oddsType: "prematch",
  leagues: [LIVE_LEAGUE],
  requestedLeagues: [LIVE_LEAGUE],
  matches: [LIVE_ROW],
  warnings: [],
  fetchedAt: "2026-12-18T12:00:00Z",
};

const LIVE_SUMMARY = {
  header: {
    id: String(LIVE_ID),
    league: { name: LIVE_ROW.league },
    competitions: [
      {
        id: String(LIVE_ID),
        date: LIVE_KICKOFF,
        status: { type: { state: "pre", description: "Scheduled" } },
        competitors: [
          { homeAway: "home", team: { displayName: LIVE_HOME } },
          { homeAway: "away", team: { displayName: LIVE_AWAY } },
        ],
      },
    ],
  },
  gameInfo: { venue: { fullName: "Browser Test Venue" } },
  pickcenter: [
    {
      homeTeamOdds: { moneyLine: -125 },
      awayTeamOdds: { moneyLine: 110 },
    },
  ],
};

const MOBILE_HOME = "Boston Celtics";
const MOBILE_AWAY = "Washington Wizards";

function mobileSummary(live = false) {
  return {
    header: {
      id: String(LIVE_ID),
      league: { name: "National Basketball Association" },
      competitions: [
        {
          id: String(LIVE_ID),
          date: LIVE_KICKOFF,
          status: {
            type: live
              ? { state: "in", shortDetail: "2nd quarter · 08:42" }
              : { state: "pre", shortDetail: "12/16 - 7:00 PM EST" },
          },
          competitors: [
            {
              homeAway: "home",
              score: live ? "86" : null,
              record: [{ type: "total", summary: "18-8" }],
              team: { displayName: MOBILE_HOME },
            },
            {
              homeAway: "away",
              score: live ? "79" : null,
              record: [{ type: "total", summary: "5-20" }],
              team: { displayName: MOBILE_AWAY },
            },
          ],
        },
      ],
    },
    gameInfo: {
      venue: {
        fullName: "TD Garden",
        address: { city: "Boston", state: "MA", country: "USA" },
      },
      attendance: 19156,
    },
    predictor: {
      homeTeam: { gameProjection: "87.4" },
      awayTeam: { gameProjection: "12.6" },
    },
    pickcenter: [
      {
        spread: -11.5,
        overUnder: 217.5,
        homeTeamOdds: { moneyLine: -543 },
        awayTeamOdds: { moneyLine: 409 },
      },
    ],
    lastFiveGames: [
      {
        team: { displayName: MOBILE_HOME },
        events: [
          {
            id: "mobile-home-1",
            gameDate: "2026-12-06T00:30Z",
            atVs: "@",
            score: "117-103",
            gameResult: "W",
            opponent: { displayName: "Detroit Pistons" },
          },
          {
            id: "mobile-home-2",
            gameDate: "2026-12-03T00:30Z",
            atVs: "vs",
            score: "98-111",
            gameResult: "L",
            opponent: { displayName: "Oklahoma City Thunder" },
          },
        ],
      },
      {
        team: { displayName: MOBILE_AWAY },
        events: [
          {
            id: "mobile-away-1",
            gameDate: "2026-12-05T00:30Z",
            atVs: "@",
            score: "101-120",
            gameResult: "L",
            opponent: { displayName: "Minnesota Timberwolves" },
          },
        ],
      },
    ],
    injuries: [
      {
        team: { displayName: MOBILE_HOME },
        injuries: [
          {
            status: "Out",
            athlete: { displayName: "Derrick White" },
            details: {
              type: "Rest",
              detail: "Resting during the second half of the back-to-back",
            },
          },
          {
            status: "Questionable",
            athlete: { displayName: "Jaylen Brown" },
            details: { type: "Left knee", detail: "Left knee soreness" },
          },
        ],
      },
    ],
  };
}

function mobileStanding(
  id: string,
  name: string,
  rank: number,
  wins: number,
  losses: number,
  pct: number,
  gb: number,
) {
  return {
    team: { id, displayName: name },
    stats: [
      { name: "rank", value: rank, displayValue: String(rank) },
      { name: "wins", value: wins, displayValue: String(wins) },
      { name: "losses", value: losses, displayValue: String(losses) },
      {
        name: "winPercent",
        value: pct,
        displayValue: `${(pct * 100).toFixed(1)}%`,
      },
      { name: "gamesBehind", value: gb, displayValue: gb.toFixed(1) },
    ],
  };
}

const MOBILE_STANDINGS = {
  children: [
    {
      name: "NBA",
      entries: [
        mobileStanding("bos", MOBILE_HOME, 1, 18, 8, 0.692, 0),
        mobileStanding("okc", "Oklahoma City Thunder", 2, 17, 8, 0.68, 0.5),
        mobileStanding("wsh", MOBILE_AWAY, 15, 5, 20, 0.2, 12.5),
      ],
    },
  ],
};

function decimalPrice(value: number | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 1
    ? value
    : null;
}

function lineValue(key: string | undefined): number | null {
  if (!key) return null;
  const parsed = Number(key.slice(2));
  return Number.isFinite(parsed) ? parsed : null;
}

/** Convert a real build-manifest record back to the API shape for this test. */
function rowFromManifest(prediction: Prediction): EspnOddsRow {
  const overKey = Object.keys(prediction.odds).find((key) =>
    key.startsWith("O "),
  );
  const underKey = Object.keys(prediction.odds).find((key) =>
    key.startsWith("U "),
  );
  return {
    event_id: String(prediction.id),
    competition_id: String(prediction.id),
    sport: (prediction.sport || "soccer") as EspnOddsRow["sport"],
    league: prediction.competition_name,
    league_path: prediction.leaguePath || "",
    home_team: prediction.home_team,
    away_team: prediction.away_team,
    home_logo: prediction.homeLogo || null,
    away_logo: prediction.awayLogo || null,
    kickoff: prediction.start_date,
    venue: prediction.season || null,
    home_form: prediction.homeForm || null,
    away_form: prediction.awayForm || null,
    home_record: prediction.homeRecord || null,
    away_record: prediction.awayRecord || null,
    odds: {
      home: decimalPrice(prediction.odds["1"]),
      draw: decimalPrice(prediction.odds.X),
      away: decimalPrice(prediction.odds["2"]),
      spread: prediction.spread ?? null,
      over_under:
        lineValue(overKey) ??
        lineValue(underKey) ??
        prediction.overUnder ??
        null,
      over: overKey ? decimalPrice(prediction.odds[overKey]) : null,
      under: underKey ? decimalPrice(prediction.odds[underKey]) : null,
      provider: "browser-test",
    },
    is_premium: false,
  };
}

function payloadFor(row: EspnOddsRow): EspnOddsPayload {
  return {
    ...LIVE_PAYLOAD,
    leagues: [row.league_path],
    requestedLeagues: [row.league_path],
    matches: [row],
    fetchedAt: new Date().toISOString(),
  };
}

async function respondJson(
  request: HTTPRequest,
  status: number,
  payload: unknown,
): Promise<void> {
  await request.respond({
    status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
    },
    body: JSON.stringify(payload),
  });
}

interface ScenarioOptions {
  emptyManifest: boolean;
  oddsPayload?: EspnOddsPayload;
  summary?: unknown;
  standings?: unknown;
}

interface Scenario {
  page: Page;
  pageErrors: Error[];
  driverErrors: Error[];
  oddsCalls: () => number;
  summaryCalls: () => number;
  waitForSummaryCompleted: (target: number) => Promise<void>;
}

async function openScenario(
  browser: Browser,
  origin: string,
  options: ScenarioOptions,
): Promise<Scenario> {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  const pageErrors: Error[] = [];
  const driverErrors: Error[] = [];
  const summaryAvailable = options.summary !== undefined;
  let oddsCalls = 0;
  let summaryCalls = 0;
  let summaryCompleted = 0;
  const summaryWaiters = new Set<() => void>();

  const notifySummaryWaiters = () => {
    for (const notify of summaryWaiters) notify();
  };

  page.on("pageerror", (error) => {
    pageErrors.push(error instanceof Error ? error : new Error(String(error)));
  });
  page.on("request", (request) => {
    void (async () => {
      const url = request.url();
      const parsed = new URL(url);
      const isSummary = parsed.pathname.endsWith("/summary");
      if (isSummary) summaryCalls += 1;

      try {
        if (parsed.origin === origin) {
          if (
            parsed.pathname === "/match-manifest.json" &&
            options.emptyManifest
          ) {
            await respondJson(request, 200, {
              version: 1,
              generatedAt: "2026-12-18T12:00:00Z",
              source: "espn-odds",
              matches: [],
              warnings: [],
            });
            return;
          }
          if (parsed.pathname === "/api/matches/odds") {
            oddsCalls += 1;
            if (options.oddsPayload) {
              await respondJson(request, 200, options.oddsPayload);
            } else {
              await respondJson(request, 404, { error: "Not found" });
            }
            return;
          }
          if (parsed.pathname === "/api/matches/summary") {
            if (summaryAvailable) {
              await respondJson(request, 200, options.summary);
            } else {
              await respondJson(request, 404, { error: "Match not found" });
            }
            return;
          }
          await request.continue();
          return;
        }

        if (parsed.hostname === "site.api.espn.com") {
          if (parsed.pathname.includes("/standings")) {
            await respondJson(
              request,
              200,
              options.standings ?? { children: [] },
            );
            return;
          }
          if (isSummary) {
            if (summaryAvailable) {
              await respondJson(request, 200, options.summary);
            } else {
              await respondJson(request, 404, { error: "Match not found" });
            }
            return;
          }
        }
        if (parsed.protocol === "data:" || parsed.protocol === "blob:") {
          await request.continue();
          return;
        }
        await request.abort("blockedbyclient");
      } finally {
        if (isSummary) {
          summaryCompleted += 1;
          notifySummaryWaiters();
        }
      }
    })().catch((error: unknown) => {
      driverErrors.push(
        error instanceof Error ? error : new Error(String(error)),
      );
    });
  });

  return {
    page,
    pageErrors,
    driverErrors,
    oddsCalls: () => oddsCalls,
    summaryCalls: () => summaryCalls,
    waitForSummaryCompleted: (target) => {
      if (summaryCompleted >= target) return Promise.resolve();
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          summaryWaiters.delete(notify);
          reject(
            new Error(
              `Timed out waiting for ${target} ESPN summary responses; received ${summaryCompleted}`,
            ),
          );
        }, 15_000);
        const notify = () => {
          if (summaryCompleted < target) return;
          clearTimeout(timer);
          summaryWaiters.delete(notify);
          resolve();
        };
        summaryWaiters.add(notify);
        notify();
      });
    },
  };
}

const MOBILE_ODDS = {
  ...LIVE_PAYLOAD,
  matches: [
    {
      ...LIVE_ROW,
      home_team: MOBILE_HOME,
      away_team: MOBILE_AWAY,
      league: "National Basketball Association",
      venue: "TD Garden",
      home_record: "18-8",
      away_record: "5-20",
      odds: {
        ...LIVE_ROW.odds,
        home: 1.18,
        away: 5.09,
        spread: -11.5,
        over_under: 217.5,
      },
    },
  ],
};

interface MobileLayout {
  viewport: number;
  documentWidth: number;
  bodyWidth: number;
  offender: string | null;
  homeLines: number;
  awayLines: number;
  homeWidth: number;
  awayWidth: number;
  centerAboveTeams: boolean;
  splitWords: string[];
  standingsFits: boolean;
  standingsScrolls: boolean;
  probabilitiesFit: boolean;
  recentGamesFit: boolean;
  body: string;
}

async function measureMobileLayout(page: Page): Promise<MobileLayout> {
  return page.evaluate(() => {
    const root = document.documentElement;
    const width = root.clientWidth;
    const home = document.querySelector<HTMLElement>(
      '[data-testid="matchup-home-name"]',
    );
    const away = document.querySelector<HTMLElement>(
      '[data-testid="matchup-away-name"]',
    );
    const center = document.querySelector<HTMLElement>(
      '[data-testid="matchup-center"]',
    );
    const standings = document.querySelector<HTMLElement>(
      '[data-testid="standings-scroll"]',
    );
    const probabilities = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="odd-probability"]',
      ),
    ];
    const recentGames = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="recent-game-card"]',
      ),
    ];
    const offender = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (
          style.display === "none" ||
          style.position === "fixed" ||
          style.visibility === "hidden" ||
          rect.width === 0
        )
          return false;
        if (rect.right <= width + 1 && rect.left >= -1) return false;
        let ancestor = element.parentElement;
        while (ancestor && ancestor !== document.body) {
          const overflowX = getComputedStyle(ancestor).overflowX;
          if (["auto", "scroll", "hidden", "clip"].includes(overflowX))
            return false;
          ancestor = ancestor.parentElement;
        }
        return true;
      })
      .find((element) =>
        [...element.children].every(
          (child) =>
            (child as HTMLElement).getBoundingClientRect().right <= width + 1,
        ),
      );
    const centerRect = center?.getBoundingClientRect();
    const homeRect = home?.getBoundingClientRect();
    const awayRect = away?.getBoundingClientRect();
    const splitWords = [
      home,
      away,
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="recent-opponent"]',
      ),
    ].flatMap((element) => {
      const textNode = element?.firstChild;
      if (!(textNode instanceof Text)) return [];
      const text = textNode.textContent ?? "";
      return [...text.matchAll(/\S+/g)].flatMap((match) => {
        const start = match.index ?? 0;
        const range = document.createRange();
        range.setStart(textNode, start);
        range.setEnd(textNode, start + match[0].length);
        return range.getClientRects().length > 1 ? [match[0]] : [];
      });
    });
    return {
      viewport: width,
      documentWidth: root.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      offender: offender ? `${offender.tagName}.${offender.className}` : null,
      homeLines: home
        ? Math.round(
            home.clientHeight / parseFloat(getComputedStyle(home).lineHeight),
          )
        : 0,
      awayLines: away
        ? Math.round(
            away.clientHeight / parseFloat(getComputedStyle(away).lineHeight),
          )
        : 0,
      homeWidth: homeRect?.width ?? 0,
      awayWidth: awayRect?.width ?? 0,
      centerAboveTeams:
        !!centerRect &&
        !!homeRect &&
        !!awayRect &&
        centerRect.bottom <= Math.min(homeRect.top, awayRect.top) + 1,
      splitWords,
      standingsFits:
        !!standings && standings.getBoundingClientRect().right <= width + 1,
      standingsScrolls:
        !!standings && standings.scrollWidth > standings.clientWidth,
      probabilitiesFit: probabilities.every(
        (element) =>
          element.getBoundingClientRect().width <=
          (element.parentElement?.getBoundingClientRect().width ?? 0) + 1,
      ),
      recentGamesFit: recentGames.every((element) =>
        [
          ...element.querySelectorAll<HTMLElement>(
            '[data-testid="recent-opponent"]',
          ),
        ].every(
          (child) =>
            child.scrollWidth <= child.clientWidth + 1 &&
            getComputedStyle(child).textOverflow !== "ellipsis",
        ),
      ),
      body: document.body.innerText,
    };
  });
}

function assertMobileLayout(layout: MobileLayout, width: number): void {
  const label = `${width}px match layout`;
  assert.equal(layout.viewport, width, `${label} viewport`);
  assert.equal(layout.documentWidth, width, `${label} document width`);
  assert.equal(layout.bodyWidth, width, `${label} body width`);
  assert.equal(layout.offender, null, `${label} offender`);
  assert(layout.homeLines >= 1 && layout.homeLines <= 3, `${label} home name`);
  assert(layout.awayLines >= 1 && layout.awayLines <= 3, `${label} away name`);
  assert(layout.homeWidth > 90, `${label} home name width`);
  assert(layout.awayWidth > 90, `${label} away name width`);
  assert(layout.centerAboveTeams, `${label} matchup center placement`);
  assert.equal(
    layout.splitWords.length,
    0,
    `${label} split words: ${layout.splitWords.join(", ")}`,
  );
  assert(layout.standingsFits, `${label} standings containment`);
  assert(layout.standingsScrolls, `${label} standings internal scrolling`);
  assert(layout.probabilitiesFit, `${label} odds probabilities`);
  assert(layout.recentGamesFit, `${label} recent games`);
  assert(layout.body.includes("Derrick White"), `${label} injury report`);
  assert(layout.body.includes("ESPN MATCHUP PREDICTOR"), `${label} predictor`);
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

async function settleRender(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

async function waitForDetailsLink(page: Page, id: number): Promise<string> {
  await page.waitForFunction(
    (matchId) => {
      const card = document.querySelector(
        `[data-prediction-id="api-${matchId}"]`,
      );
      return [...(card?.querySelectorAll("a") ?? [])].some((anchor) =>
        anchor.textContent?.includes("View match details"),
      );
    },
    { timeout: 15_000 },
    id,
  );
  const hrefs = await page.$$eval(
    `[data-prediction-id="api-${id}"] a`,
    (anchors) =>
      anchors
        .filter((anchor) => anchor.textContent?.includes("View match details"))
        .map((anchor) => anchor.getAttribute("href") || ""),
  );
  assert.equal(hrefs.length, 1, `Expected one details link for ${id}`);
  return hrefs[0];
}

async function clickDetailsLink(page: Page, id: number): Promise<void> {
  const clicked = await page.evaluate((matchId) => {
    const card = document.querySelector(
      `[data-prediction-id="api-${matchId}"]`,
    );
    const anchor = [...(card?.querySelectorAll("a") ?? [])].find((candidate) =>
      candidate.textContent?.includes("View match details"),
    );
    if (!(anchor instanceof HTMLAnchorElement)) return false;
    anchor.click();
    return true;
  }, id);
  assert(clicked, `Details link for ${id} was not clickable`);
}

async function waitForMatch(
  page: Page,
  id: number,
  home: string,
  away: string,
): Promise<void> {
  const expectedPath = predictionDetailPath({ id }).replace(/\/+$/, "");
  await page.waitForFunction(
    (path, homeTeam, awayTeam) =>
      location.pathname.replace(/\/+$/, "") === path &&
      document.querySelector("h1")?.textContent?.trim() ===
        `${homeTeam} vs ${awayTeam}`,
    { timeout: 15_000 },
    expectedPath,
    home,
    away,
  );
}

async function metadata(page: Page): Promise<{
  canonical: string | null;
  robots: string | null;
}> {
  return page.evaluate(() => ({
    canonical:
      document.querySelector('link[rel="canonical"]')?.getAttribute("href") ??
      null,
    robots:
      document.querySelector('meta[name="robots"]')?.getAttribute("content") ??
      null,
  }));
}

async function closeScenario(scenario: Scenario, label: string): Promise<void> {
  await settleRender(scenario.page);
  assertNoBrowserErrors(scenario, label);
  await scenario.page.close();
}

/** Exercise generated and live match details in the compiled production app. */
export async function verifyPredictionDetailsBrowser(
  origin: string,
  manifest: MatchManifest<Prediction>,
): Promise<number> {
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
    const generated = manifest.matches[0];
    if (generated) {
      const scenario = await openScenario(browser, origin, {
        emptyManifest: false,
        oddsPayload: payloadFor(rowFromManifest(generated)),
      });
      try {
        const response = await scenario.page.goto(`${origin}/`, {
          waitUntil: "domcontentloaded",
          timeout: 30_000,
        });
        assert.equal(response?.status(), 200);
        const href = await waitForDetailsLink(scenario.page, generated.id);
        assert.equal(href, predictionDetailPath(generated));
        await clickDetailsLink(scenario.page, generated.id);
        await waitForMatch(
          scenario.page,
          generated.id,
          generated.home_team,
          generated.away_team,
        );
        await scenario.waitForSummaryCompleted(2);
        const meta = await metadata(scenario.page);
        assert.equal(meta.canonical, predictionCanonicalUrl(generated));
        assert(!meta.robots?.includes("noindex"));
        await closeScenario(scenario, "generated card");
        completed += 1;
      } finally {
        if (!scenario.page.isClosed()) await scenario.page.close();
      }
    }

    const livePath = predictionLiveDetailPath({
      id: LIVE_ID,
      leaguePath: LIVE_LEAGUE,
    });
    const live = await openScenario(browser, origin, {
      emptyManifest: true,
      oddsPayload: LIVE_PAYLOAD,
      summary: LIVE_SUMMARY,
    });
    try {
      await live.page.goto(`${origin}/`, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      assert.equal(
        await waitForDetailsLink(live.page, LIVE_ID),
        livePath,
        "Live card did not retain its league-qualified URL",
      );
      await clickDetailsLink(live.page, LIVE_ID);
      await waitForMatch(live.page, LIVE_ID, LIVE_HOME, LIVE_AWAY);
      await live.waitForSummaryCompleted(1);
      await waitForText(live.page, "ESPN pre-match odds · API");
      const meta = await metadata(live.page);
      assert.equal(meta.canonical, null);
      assert(meta.robots?.includes("noindex"));
      await closeScenario(live, "live card click");
      completed += 1;
    } finally {
      if (!live.page.isClosed()) await live.page.close();
    }

    const cold = await openScenario(browser, origin, {
      emptyManifest: true,
      summary: LIVE_SUMMARY,
    });
    try {
      const coldResponse = await cold.page.goto(`${origin}${livePath}`, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      assert.equal(
        coldResponse?.status(),
        404,
        "A cold live URL must use the real 404 bootstrap, not a 200 shell",
      );
      await waitForMatch(cold.page, LIVE_ID, LIVE_HOME, LIVE_AWAY);
      await cold.waitForSummaryCompleted(1);
      await waitForText(cold.page, "ESPN pre-match odds · API");
      assert.equal(cold.oddsCalls(), 0, "Cold details scanned the odds board");
      assert.equal((await metadata(cold.page)).canonical, null);
      assert((await bodyText(cold.page)).includes(LIVE_HOME));
      await settleRender(cold.page);
      assertNoBrowserErrors(cold, "cold shared URL");
      completed += 1;

      const reloadResponse = await cold.page.reload({
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      assert.equal(reloadResponse?.status(), 404);
      await waitForMatch(cold.page, LIVE_ID, LIVE_HOME, LIVE_AWAY);
      await waitForText(cold.page, "ESPN pre-match odds · API");
      assert((await bodyText(cold.page)).includes(LIVE_AWAY));
      await closeScenario(cold, "snapshot reload");
      completed += 1;
    } finally {
      if (!cold.page.isClosed()) await cold.page.close();
    }

    for (const mobile of [
      { width: 320, live: false },
      { width: 360, live: false },
      { width: 375, live: false },
      { width: 390, live: false },
      { width: 320, live: true },
    ]) {
      const label = `${mobile.width}px ${mobile.live ? "live" : "pre-match"}`;
      const scenario = await openScenario(browser, origin, {
        emptyManifest: true,
        oddsPayload: MOBILE_ODDS,
        summary: mobileSummary(mobile.live),
        standings: MOBILE_STANDINGS,
      });
      try {
        await scenario.page.setViewport({
          width: mobile.width,
          height: 900,
          deviceScaleFactor: 1,
          isMobile: true,
          hasTouch: true,
        });
        const response = await scenario.page.goto(`${origin}${livePath}`, {
          waitUntil: "domcontentloaded",
          timeout: 30_000,
        });
        assert.equal(response?.status(), 404);
        await waitForMatch(scenario.page, LIVE_ID, MOBILE_HOME, MOBILE_AWAY);
        await scenario.waitForSummaryCompleted(1);
        await waitForText(scenario.page, "Team standings");
        await scenario.page.waitForFunction(
          () =>
            document.querySelectorAll('[data-testid="recent-game-card"]')
              .length === 2 &&
            !!document.querySelector('[data-testid="standings-scroll"] table'),
          { timeout: 15_000 },
        );
        await settleRender(scenario.page);
        assertMobileLayout(
          await measureMobileLayout(scenario.page),
          mobile.width,
        );
        await closeScenario(scenario, label);
        completed += 1;
      } finally {
        if (!scenario.page.isClosed()) await scenario.page.close();
      }
    }

    const unknown = await openScenario(browser, origin, {
      emptyManifest: true,
    });
    try {
      const response = await unknown.page.goto(
        `${origin}/sports-prediction/999999/?league=basketball%2Fnba`,
        { waitUntil: "domcontentloaded", timeout: 30_000 },
      );
      assert.equal(response?.status(), 404);
      await waitForText(unknown.page, "Match not found");
      await unknown.waitForSummaryCompleted(2);
      assert(!(await bodyText(unknown.page)).includes(LIVE_HOME));
      assert((await metadata(unknown.page)).robots?.includes("noindex"));
      await closeScenario(unknown, "unknown match");
      completed += 1;
    } finally {
      if (!unknown.page.isClosed()) await unknown.page.close();
    }

    const mismatched = await openScenario(browser, origin, {
      emptyManifest: true,
      summary: { ...LIVE_SUMMARY, id: "999999" },
    });
    try {
      const response = await mismatched.page.goto(`${origin}${livePath}`, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      assert.equal(response?.status(), 404);
      await waitForText(mismatched.page, "Match not found");
      await mismatched.waitForSummaryCompleted(2);
      assert(!(await bodyText(mismatched.page)).includes(LIVE_HOME));
      assert((await metadata(mismatched.page)).robots?.includes("noindex"));
      await closeScenario(mismatched, "mismatched provider event ID");
      completed += 1;
    } finally {
      if (!mismatched.page.isClosed()) await mismatched.page.close();
    }

    const malformed = await openScenario(browser, origin, {
      emptyManifest: true,
    });
    try {
      const response = await malformed.page.goto(
        `${origin}/sports-prediction/not-a-number/?league=basketball%2Fnba`,
        { waitUntil: "domcontentloaded", timeout: 30_000 },
      );
      assert.equal(response?.status(), 404);
      await waitForText(malformed.page, "Match not found");
      assert.equal(malformed.summaryCalls(), 0);
      assert(!(await bodyText(malformed.page)).includes(LIVE_HOME));
      await closeScenario(malformed, "malformed match ID");
      completed += 1;
    } finally {
      if (!malformed.page.isClosed()) await malformed.page.close();
    }
  } finally {
    await browser.close();
  }

  return completed;
}
