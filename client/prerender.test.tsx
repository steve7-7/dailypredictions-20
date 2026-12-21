// @vitest-environment jsdom
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { act, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/App";

const execFileAsync = promisify(execFile);
const rootDir = process.cwd();
let root: Root | null = null;

/** Render in a separate process, as production server and browser are separate. */
async function renderRouteIsolated(route: string): Promise<{ html: string }> {
  const source = `
    import { createServer } from "vite";
    const vite = await createServer({
      root: process.cwd(),
      configFile: process.cwd() + "/vite.config.ts",
      mode: "production",
      appType: "custom",
      logLevel: "error",
      server: { middlewareMode: true, hmr: false }
    });
    try {
      const { renderRoute } = await vite.ssrLoadModule("/client/prerender.tsx");
      const result = await renderRoute(${JSON.stringify(route)});
      process.stdout.write(JSON.stringify(result));
    } finally {
      await vite.close();
    }
  `;
  const { stdout } = await execFileAsync(
    process.execPath,
    ["--import", "tsx", "--input-type=module", "--eval", source],
    {
      cwd: rootDir,
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      timeout: 30_000,
    },
  );
  return JSON.parse(String(stdout));
}

beforeEach(() => {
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
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => {})),
  );
});

afterEach(async () => {
  if (root) {
    const mounted = root;
    root = null;
    await act(async () => mounted.unmount());
  }
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("prerendered hydration", () => {
  it.each([
    ["/about", "Sports insight built to be clear"],
    ["/previous-results", "Previous results"],
    ["/stats", "Prediction performance"],
    ["/past-predictions", "Prediction history"],
    ["/methodology", "Prediction methodology & data limitations"],
  ])(
    "hydrates %s without recoverable React errors",
    async (route, expectedHeading) => {
      const rendered = await renderRouteIsolated(route);
      window.history.pushState({}, "", `${route}/`);
      document.body.innerHTML = '<div id="root" data-prerendered="true"></div>';
      const container = document.getElementById("root");
      if (!container) throw new Error("Missing test root");
      container.innerHTML = rendered.html;

      const errors: unknown[] = [];
      await act(async () => {
        root = hydrateRoot(container, <App />, {
          onRecoverableError: (error) => errors.push(error),
        });
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      await waitFor(
        () => {
          expect(container.querySelector("h1")?.textContent).toContain(
            expectedHeading,
          );
          expect(document.title.length).toBeGreaterThan(10);
          expect(
            document
              .querySelector('link[rel="canonical"]')
              ?.getAttribute("href"),
          ).toBe(`https://dailyfreepredictions.hyper.co.ke${route}/`);
        },
        { timeout: 5_000 },
      );
      expect(errors).toEqual([]);
    },
    40_000,
  );
});
