// @vitest-environment jsdom
/**
 * Route smoke tests: mount the full <App> at every route and assert that
 * each page renders (lazy chunk resolved, h1 present, SEO title set) without
 * any uncaught runtime errors (window errors / unhandled rejections).
 *
 * Relative API calls are forwarded to the dev server (localhost:8080) when it
 * is running; if it is not, pages fall back to their error states, which is
 * still a valid render outcome.
 */
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { App } from "@/App";
import {
  CALCULATOR_ROUTES,
  FOCUSED_GUIDES,
  LEAGUE_HUBS,
  MATCH_PREVIEWS,
  focusGuidePath,
  leagueHubPath,
  matchPreviewPath,
} from "@shared/editorial";

const ROUTES = [
  "/",
  "/previous-results",
  "/stats",
  "/methodology",
  "/past-predictions",
  "/live",
  "/accumulators",
  "/sports-prediction",
  "/diagnostics",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/betting-guides",
  "/news",
  "/definitely-not-a-route",
  "/sports-prediction/123",
  "/leagues",
  ...LEAGUE_HUBS.map((hub) => leagueHubPath(hub.slug)),
  "/calculators",
  ...CALCULATOR_ROUTES.map((calculator) => calculator.path),
  ...FOCUSED_GUIDES.map((guide) => focusGuidePath(guide.slug)),
  "/match-previews",
  ...MATCH_PREVIEWS.map((preview) => matchPreviewPath(preview.slug)),
];

let runtimeErrors: string[];

beforeAll(() => {
  // --- Browser API polyfills (jsdom gaps) ---
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  class ObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  window.ResizeObserver = ObserverStub as unknown as typeof ResizeObserver;
  window.IntersectionObserver =
    ObserverStub as unknown as typeof IntersectionObserver;

  window.scrollTo = (() => {}) as typeof window.scrollTo;
  window.devicePixelRatio = window.devicePixelRatio || 1;

  // --- Canvas2D mock (chart.js renders into jsdom canvases) ---
  const makeContext = (canvas: HTMLCanvasElement) => {
    const base: Record<string, unknown> = { canvas };
    return new Proxy(base, {
      get(target, prop) {
        if (prop in target) return target[prop as string];
        if (typeof prop === "symbol") return undefined;
        return (..._args: unknown[]) => {
          if (prop === "measureText") {
            return {
              width: 0,
              actualBoundingBoxLeft: 0,
              actualBoundingBoxRight: 0,
              actualBoundingBoxAscent: 0,
              actualBoundingBoxDescent: 0,
            };
          }
          if (prop === "getImageData") {
            return { data: new Uint8ClampedArray(4), width: 1, height: 1 };
          }
          if (
            prop === "createLinearGradient" ||
            prop === "createRadialGradient" ||
            prop === "createConicGradient" ||
            prop === "createPattern"
          ) {
            return { addColorStop() {} };
          }
          return undefined;
        };
      },
      set(target, prop, value) {
        target[prop as string] = value;
        return true;
      },
    });
  };
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    return makeContext(this) as unknown as CanvasRenderingContext2D;
  } as unknown as typeof HTMLCanvasElement.prototype.getContext;

  // --- Ensure a <script> tag exists so the GTM bootstrap snippet can insert ---
  document.head.appendChild(document.createElement("script"));

  // --- Forward relative API calls to the running dev server when available ---
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = ((
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const raw =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (raw.startsWith("/")) {
      return realFetch(`http://localhost:8080${raw}`, init);
    }
    return realFetch(input as RequestInfo, init);
  }) as typeof globalThis.fetch;

  // --- Capture uncaught errors across tests ---
  runtimeErrors = [];
  window.addEventListener("error", (event) => {
    runtimeErrors.push(`error: ${event.message}`);
  });
  window.addEventListener("unhandledrejection", (event) => {
    runtimeErrors.push(`unhandledrejection: ${String(event.reason)}`);
  });
});

beforeEach(() => {
  runtimeErrors = [];
});

afterEach(() => {
  cleanup();
});

describe("app route smoke tests", () => {
  it.each(ROUTES)("renders %s without runtime errors", async (route) => {
    window.history.pushState({}, "", route);

    const { container } = render(<App />);

    // Suspense fallback has no h1; wait for the lazy page chunk to resolve.
    await waitFor(
      () => {
        expect(container.querySelector("h1")).toBeTruthy();
      },
      { timeout: 15_000 },
    );

    // Let page effects (SEO, fetches, analytics) settle inside act().
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    });

    expect(document.title.length).toBeGreaterThan(0);
    expect(runtimeErrors).toEqual([]);
  });
});
