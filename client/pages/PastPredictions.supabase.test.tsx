// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import PastPredictions from "./PastPredictions";

const supabaseRows = [
  {
    id: "1",
    fixture_name: "Man City vs Arsenal",
    prediction_type: "Over 2.5 Goals",
    odd_value: 2.1,
    status: "win",
    access_level: "free",
    created_at: "2026-06-15T00:00:00.000Z",
  },
  {
    id: "2",
    fixture_name: "Lakers vs Warriors",
    prediction_type: "Home Win",
    odd_value: 1.85,
    status: "pending",
    access_level: "free",
    created_at: "2026-06-14T00:00:00.000Z",
  },
];

const legacyRows = [
  {
    match_dat: "2026-06-10",
    sport: "football",
    country: "England",
    league: "Premier League",
    home_team: "Chelsea",
    away_team: "Everton",
    tip: "Home Win",
    fair_odd: 1.9,
    tip_odd: 2.0,
    result: "2-0",
    tip_successful: true,
    tip_profit: 1.0,
  },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <PastPredictions />
    </MemoryRouter>,
  );
}

describe("PastPredictions Supabase source", () => {
  it("renders prediction history from Supabase rows", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("supabase.co")) {
          return {
            ok: true,
            status: 200,
            statusText: "OK",
            json: async () => supabaseRows,
          };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }),
    );

    renderPage();

    // Split fixture + mapped tip from public.predictions
    const city = await screen.findByText("Man City");
    expect(screen.getByText("Arsenal")).toBeTruthy();
    expect(screen.getByText("Over 2.5 Goals")).toBeTruthy();

    // Settled win → Won badge, profit = +(odd − 1)
    const wonCard = city.closest("article") as HTMLElement;
    expect(wonCard).toBeTruthy();
    expect(within(wonCard).getByText("Won")).toBeTruthy();
    expect(within(wonCard).getByText("+1.1u")).toBeTruthy();

    // Pending row → Pending badge (not counted as a loss)
    expect(screen.getAllByText("Pending").length).toBeGreaterThan(0);
    // Rows carry no sport → neutral fallback (expanded detail hidden by default)
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("falls back to the legacy history feed when Supabase is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("supabase.co")) {
          throw new Error("network blocked");
        }
        if (String(url).includes("betigolo-history")) {
          return {
            ok: true,
            status: 200,
            statusText: "OK",
            json: async () => legacyRows,
          };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }),
    );

    renderPage();

    const chelsea = await screen.findByText("Chelsea");
    expect(screen.getByText("Everton")).toBeTruthy();
    expect(screen.getByText("Premier League")).toBeTruthy();
    const legacyCard = chelsea.closest("article") as HTMLElement;
    expect(within(legacyCard).getByText("Won")).toBeTruthy();
  });

  it("surfaces the Supabase error when all fallbacks also fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/rest/v1/predictions")) {
          return {
            ok: false,
            status: 401,
            statusText: "Unauthorized",
            text: async () =>
              JSON.stringify({ message: "Legacy API keys are disabled" }),
          };
        }
        return {
          ok: false,
          status: 404,
          statusText: "Not Found",
          text: async () => "<!doctype html><html></html>",
        };
      }),
    );

    renderPage();

    expect(
      await screen.findByText(/Legacy API keys are disabled/),
    ).toBeTruthy();
    expect(screen.getByText(/404 Not Found/)).toBeTruthy();
  });

  it("labels a missing source date as unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => [{ ...supabaseRows[0], created_at: null }],
      })),
    );

    renderPage();

    const city = await screen.findByText("Man City");
    const card = city.closest("article") as HTMLElement;
    expect(within(card).getByText("Date unavailable")).toBeTruthy();
    expect(within(card).queryByText("Recorded")).toBeNull();
    expect(within(card).queryByText("Match date")).toBeNull();
  });

  it("renders an explicit empty state when Supabase returns zero rows", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/rest/v1/predictions")) {
          return {
            ok: true,
            status: 200,
            statusText: "OK",
            json: async () => [],
          };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }),
    );

    renderPage();

    expect(await screen.findByText("No prediction history yet")).toBeTruthy();
  });
});
