// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { clearEspnDirectCaches } from "@/services/espnDirect";

const { default: LiveScores } = await import("./LiveScores");

function stubBasketballPayload() {
  return {
    success: true,
    source: "espn",
    fetchedAt: "2026-12-16T20:00:00Z",
    leagues: [
      {
        slug: "basketball/nba",
        label: "NBA",
        leagueName: "National Basketball Association",
        events: [
          {
            id: "401910117",
            date: "2026-12-16T20:00:00Z",
            competitions: [
              {
                status: { type: { state: "in", shortDetail: "2:15 - 3rd" } },
                competitors: [
                  {
                    homeAway: "home",
                    score: "82",
                    linescores: [{ value: 28 }, { value: 26 }, { value: 28 }],
                    team: {
                      displayName: "Boston Celtics",
                      logo: "https://a.espncdn.com/bos.png",
                    },
                  },
                  {
                    homeAway: "away",
                    score: "76",
                    linescores: [{ value: 24 }, { value: 27 }, { value: 25 }],
                    team: {
                      displayName: "Washington Wizards",
                      logo: "https://a.espncdn.com/wsh.png",
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

beforeEach(() => {
  clearEspnDirectCaches();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearEspnDirectCaches();
});

describe("LiveScores basketball integration", () => {
  it("still renders ESPN basketball scores when football feeds fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href === "/api/matches/basketball") {
          return new Response(JSON.stringify(stubBasketballPayload()), {
            headers: { "content-type": "application/json" },
          });
        }
        return new Response("unavailable", { status: 503 });
      }),
    );

    render(
      <MemoryRouter initialEntries={["/live"]}>
        <LiveScores />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText("Boston Celtics")).toBeTruthy());
    expect(screen.getByText("Washington Wizards")).toBeTruthy();
    expect(screen.getByText("2:15 - 3rd")).toBeTruthy();
    expect(screen.getByText("Q1")).toBeTruthy();
    expect(screen.getByText("28 - 24")).toBeTruthy();
    expect(screen.getByText(/Football scores are temporarily unavailable/)).toBeTruthy();
  });

  it("filters cleanly between All sports, Football, and Basketball", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href === "/api/live-matches") {
          return new Response(
            JSON.stringify([
              {
                id: 101,
                homeTeam: { name: "Arsenal" },
                awayTeam: { name: "Chelsea" },
                homeScore: { current: 1, display: 1 },
                awayScore: { current: 0, display: 0 },
                status: { description: "54'", type: "inprogress" },
                tournament: { name: "Premier League" },
              },
            ]),
            { headers: { "content-type": "application/json" } },
          );
        }
        if (href === "/api/matches/basketball") {
          return new Response(JSON.stringify(stubBasketballPayload()), {
            headers: { "content-type": "application/json" },
          });
        }
        return new Response("not found", { status: 404 });
      }),
    );

    const { container } = render(
      <MemoryRouter initialEntries={["/live"]}>
        <LiveScores />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText("Boston Celtics")).toBeTruthy());
    expect(screen.getByText("Arsenal")).toBeTruthy();
    expect(container.querySelector("#ls-widget")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Basketball (1)" }));
    expect(screen.getByText("Boston Celtics")).toBeTruthy();
    expect(screen.queryByText("Arsenal")).toBeNull();
    // Football-only widget is hidden when focused on basketball.
    expect(container.querySelector("#ls-widget")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Football (1)" }));
    expect(screen.getByText("Arsenal")).toBeTruthy();
    expect(screen.queryByText("Boston Celtics")).toBeNull();
  });
});
