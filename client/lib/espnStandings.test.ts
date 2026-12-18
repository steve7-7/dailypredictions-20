// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchEspnStandings, parseEspnStandings } from "./espnStandings";

function entry(id: string, name: string, winPercent?: Record<string, unknown>) {
  return {
    team: {
      id,
      displayName: name,
      logos: [{ href: `https://img.test/${id}.png` }],
    },
    stats: [
      { name: "rank", value: Number(id), displayValue: id },
      { name: "wins", displayValue: "18" },
      { name: "losses", displayValue: "8" },
      { name: "gamesBehind", displayValue: "0" },
      ...(winPercent ? [winPercent] : []),
    ],
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("ESPN standings", () => {
  it("uses real feed fields, converts proportions, and deduplicates teams", () => {
    const rows = parseEspnStandings({
      children: [
        {
          name: "East",
          standings: [
            {
              entries: [
                entry("1", "Boston Celtics", {
                  name: "winPercent",
                  value: 0.6923,
                  displayValue: ".692",
                }),
              ],
            },
          ],
        },
        {
          name: "West",
          standings: [
            {
              entries: [
                entry("1", "Boston Celtics"),
                entry("2", "Denver Nuggets", {
                  name: "winPercent",
                  value: 0.667,
                  displayValue: "66.7%",
                }),
                entry("3", "No Estimate FC"),
              ],
            },
          ],
        },
      ],
    });

    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      id: "1",
      rank: 1,
      team: "Boston Celtics",
      teamLogo: "https://img.test/1.png",
      group: "East",
      wins: "18",
      losses: "8",
      pct: ".692",
      gb: "0",
      winPct: 0.6923 * 100,
    });
    expect(rows[1].winPct).toBe(66.7);
    expect(rows[2]).toMatchObject({
      team: "No Estimate FC",
      pct: "—",
      winPct: null,
    });
  });

  it("parses current nested standings objects and preserves their parent groups", () => {
    const basketballRows = parseEspnStandings(
      {
        name: "National Basketball Association",
        children: [
          {
            name: "Eastern Conference",
            standings: {
              name: "overall",
              entries: [entry("15", "Milwaukee Bucks")],
            },
          },
        ],
      },
      "basketball/nba",
    );
    expect(basketballRows[0]).toMatchObject({
      team: "Milwaukee Bucks",
      group: "Eastern Conference",
    });
    expect(basketballRows[0].points).toBeUndefined();
    expect(basketballRows[0].draws).toBeUndefined();

    const soccerRows = parseEspnStandings(
      {
        children: [
          {
            name: "2026-27 English Premier League",
            standings: {
              name: "overall",
              entries: [
                {
                  team: { id: "359", displayName: "Arsenal" },
                  stats: [
                    { name: "rank", value: 1, displayValue: "1" },
                    { name: "wins", displayValue: "10" },
                    { name: "losses", displayValue: "1" },
                    { name: "ties", displayValue: "4" },
                    { name: "points", displayValue: "34" },
                  ],
                },
              ],
            },
          },
        ],
      },
      "soccer/eng.1",
    );
    expect(soccerRows[0]).toMatchObject({
      team: "Arsenal",
      group: "2026-27 English Premier League",
      rank: 1,
      wins: "10",
      losses: "1",
      draws: "4",
      points: "34",
      pct: "—",
      gb: "—",
    });
  });

  it("does not turn null or invalid win percentages into zero", () => {
    const rows = parseEspnStandings({
      entries: [
        entry("1", "Null FC", {
          name: "winPercent",
          value: null,
          displayValue: "",
        }),
        entry("2", "Invalid FC", {
          name: "winPercent",
          value: 140,
          displayValue: "140",
        }),
      ],
    });
    expect(rows.map((row) => row.winPct)).toEqual([null, null]);
  });

  it("validates league paths and surfaces upstream HTTP failures", async () => {
    const fetchMock = vi.fn(async () => new Response("no", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchEspnStandings("../invalid")).rejects.toThrow(
      "Unsupported ESPN league path",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(fetchEspnStandings("basketball/nba")).rejects.toThrow(
      "HTTP 503",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://site.api.espn.com/apis/v2/sports/basketball/nba/standings",
      expect.objectContaining({ headers: { Accept: "application/json" } }),
    );
  });
});
