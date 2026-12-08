/**
 * ESPN artwork on the prediction card — ported from the uploaded
 * `PredictionCard.assets.test.tsx`, re-targeted at this site's card and
 * feed shape. The contract is unchanged: crests and the league flag render
 * when ESPN resolved them, and long names wrap inside narrow cards; with no
 * artwork the card falls back to text and team initials, never broken images.
 */
// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PredictionCard, type Prediction } from "./PredictionCard";

const PREDICTION: Prediction = {
  id: 1,
  home_team: "Arsenal",
  away_team: "Chelsea",
  homeLogo: "https://a.espncdn.com/arsenal.png",
  awayLogo: "https://a.espncdn.com/chelsea.png",
  competition_name: "Premier League",
  leagueLogo: "https://a.espncdn.com/epl.png",
  leagueFlag: "https://a.espncdn.com/eng.png",
  competition_cluster: "England",
  federation: "England",
  season: "2026/2027",
  start_date: "2026-09-20T16:30:00.000Z",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.8, X: 3.4, "2": 2.9 },
  is_expired: false,
  market: "classic",
  result: "",
  last_update_at: "2026-09-20T10:00:00.000Z",
};

afterEach(cleanup);

describe("PredictionCard ESPN artwork", () => {
  it("renders club crests plus the league crest and flag", () => {
    render(<PredictionCard prediction={PREDICTION} />);

    const images = document.querySelectorAll("img");
    const srcs = [...images].map((img) => img.getAttribute("src"));
    expect(srcs).toContain("https://a.espncdn.com/arsenal.png");
    expect(srcs).toContain("https://a.espncdn.com/chelsea.png");
    expect(srcs).toContain("https://a.espncdn.com/epl.png");
    expect(srcs).toContain("https://a.espncdn.com/eng.png");
    expect(screen.getByText("Premier League")).toBeTruthy();
  });

  it("wraps long team names inside narrow prediction cards", () => {
    const homeTeam = "Club Atlético Independiente del Valle";
    const awayTeam = "Sporting Clube de Portugal";
    render(
      <PredictionCard
        prediction={{ ...PREDICTION, home_team: homeTeam, away_team: awayTeam }}
      />,
    );

    expect(screen.getByRole("article").className).toContain("min-w-0");
    for (const team of [homeTeam, awayTeam]) {
      const label = screen.getByText(team);
      expect(label.className).toContain("line-clamp-2");
      expect(label.className).toContain("break-words");
    }
  });

  it("renders text-only league labels when ESPN artwork is missing", () => {
    const { leagueLogo: _l, leagueFlag: _f, ...bare } = PREDICTION;
    void _l;
    void _f;
    render(
      <PredictionCard
        prediction={{ ...bare, homeLogo: "", awayLogo: "" }}
      />,
    );

    expect(document.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByText("Premier League")).toBeTruthy();
    // Initials take over for the missing crests.
    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.getByText("C")).toBeTruthy();
  });
});
