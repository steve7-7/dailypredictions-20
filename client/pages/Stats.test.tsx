// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stats from "./Stats";

const rows = [
  {
    id: "free-win",
    fixture_name: "Man City vs Arsenal",
    prediction_type: "Over 2.5 Goals",
    odd_value: 2.1,
    status: "win",
    access_level: "free",
    created_at: "2026-12-18T12:00:00.000Z",
  },
  {
    id: "free-loss",
    fixture_name: "Chelsea vs Everton",
    prediction_type: "Over 2.5 Goals",
    odd_value: 1.9,
    status: "loss",
    access_level: "free",
    created_at: "2026-12-17T12:00:00.000Z",
  },
  {
    id: "free-pending",
    fixture_name: "Lakers vs Warriors",
    prediction_type: "Over 2.5 Goals",
    odd_value: 1.85,
    status: "pending",
    access_level: "free",
    created_at: "2026-12-19T12:00:00.000Z",
  },
];

function response(payload: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    statusText: ok ? "OK" : "Error",
    headers: { get: () => "application/json" },
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  };
}

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <Stats />
    </MemoryRouter>,
  );
}

describe("prediction performance record", () => {
  it("uses free Supabase rows on static hosting and shows settled/ROI samples", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/predictions")) return response(rows);
      if (url.includes("site.api.espn.com")) return response({});
      throw new Error(`unexpected fetch: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = renderPage();

    expect(
      await screen.findByText("Record by stored pick/market label"),
    ).toBeTruthy();
    expect(screen.getByText("Supabase public predictions")).toBeTruthy();
    expect(screen.getAllByText("Over 2.5 Goals").length).toBeGreaterThan(0);
    expect(screen.getAllByText("50.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("+5.0%").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Only 2 settled win\/loss picks are available/),
    ).toBeTruthy();
    expect(screen.getByText(/1 pending · 0 void · 0 unknown/)).toBeTruthy();
    expect(screen.queryByText("Real Tipster")).toBeNull();
    expect(screen.queryByText("Tipster comparison charts")).toBeNull();
    expect(container.querySelector("canvas")).toBeNull();

    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.includes("access_level=eq.free"))).toBe(true);
    expect(urls.some((url) => url.includes("/api/performance-stats"))).toBe(
      false,
    );
    expect(await screen.findByText("No standings returned")).toBeTruthy();
  });

  it("renders an honest empty state when the public source has no rows", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/predictions")) return response([]);
      if (url.includes("site.api.espn.com")) return response({});
      throw new Error(`unexpected fetch: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage();
    expect(
      await screen.findByText("No public prediction rows yet"),
    ).toBeTruthy();
    expect(
      screen.getByText(/No demonstration figures have been substituted/),
    ).toBeTruthy();
  });

  it("surfaces source failures instead of inventing performance figures", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          response({ message: "feed unavailable" }, false, 503),
        ),
    );

    renderPage();
    expect(
      await screen.findByText("Performance record unavailable"),
    ).toBeTruthy();
    expect(
      screen.getByText(/No prediction history source available/),
    ).toBeTruthy();
    expect(screen.queryByText("Record by stored pick/market label")).toBeNull();
  });
});
