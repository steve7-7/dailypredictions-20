// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PRERENDERED_MATCH_MANIFEST_ID } from "@shared/matchManifest";
import { PredictionDetailLink } from "./PredictionDetailLink";
import {
  clearPrerenderedMatchManifestCache,
  usePrerenderedMatches,
} from "@/hooks/usePrerenderedMatches";
import {
  readPredictionSnapshot,
  savePredictionSnapshot,
  type Prediction,
} from "@/lib/prediction";

const PREDICTION: Prediction = {
  id: 44,
  start_date: "2026-12-20T16:30:00Z",
  home_team: "Arsenal",
  away_team: "Chelsea",
  prediction: "1",
  status: "upcoming",
  odds: { "1": 1.8, X: 3.4, "2": 4.2 },
  competition_name: "Premier League",
  competition_cluster: "Soccer",
  federation: "UEFA",
  season: "Emirates Stadium",
  is_expired: false,
  market: "espn_odds",
  result: "",
  last_update_at: "2026-12-18T12:00:00Z",
  leaguePath: "soccer/eng.1",
};

function manifest(matches: Prediction[]): Response {
  return new Response(
    JSON.stringify({
      version: 1,
      generatedAt: "2026-12-18T12:00:00Z",
      source: "espn-odds",
      matches,
      warnings: [],
    }),
    { headers: { "content-type": "application/json" } },
  );
}

function ManifestStatus() {
  const { status } = usePrerenderedMatches();
  return <output aria-label="Manifest status">{status}</output>;
}

beforeEach(() => {
  sessionStorage.clear();
  clearPrerenderedMatchManifestCache();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  sessionStorage.clear();
  clearPrerenderedMatchManifestCache();
});

describe("PredictionDetailLink", () => {
  it("links only to the clean generated path and saves the clicked real match", async () => {
    const fetchMock = vi.fn(async () => manifest([PREDICTION]));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter>
        <PredictionDetailLink prediction={PREDICTION}>
          View match details
        </PredictionDetailLink>
        <PredictionDetailLink prediction={PREDICTION}>
          Second match link
        </PredictionDetailLink>
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", {
      name: "View match details",
    });
    expect(link.getAttribute("href")).toBe("/sports-prediction/44/");
    expect(link.getAttribute("href")).not.toContain("league=");
    expect(
      await screen.findByRole("link", { name: "Second match link" }),
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/match-manifest.json",
      expect.objectContaining({ cache: "no-cache" }),
    );

    fireEvent.click(link);
    expect(readPredictionSnapshot("44")?.home_team).toBe("Arsenal");
  });

  it("does not link an ungenerated ID even when session storage has it", async () => {
    savePredictionSnapshot(PREDICTION);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => manifest([])),
    );
    render(
      <MemoryRouter>
        <PredictionDetailLink prediction={PREDICTION}>
          View match details
        </PredictionDetailLink>
        <ManifestStatus />
      </MemoryRouter>,
    );

    expect(await screen.findByText("ready")).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: "View match details" }),
    ).toBeNull();
  });

  it("uses an embedded sitemap manifest immediately without fetching it again", async () => {
    const script = document.createElement("script");
    script.id = PRERENDERED_MATCH_MANIFEST_ID;
    script.type = "application/json";
    script.textContent = JSON.stringify(await manifest([PREDICTION]).json());
    document.body.appendChild(script);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <PredictionDetailLink prediction={PREDICTION}>
          View match details
        </PredictionDetailLink>
        <ManifestStatus />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: "View match details" }),
    ).toBeTruthy();
    expect(screen.getByText("ready")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed when the manifest cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("missing", { status: 404 })),
    );
    render(
      <MemoryRouter>
        <PredictionDetailLink prediction={PREDICTION}>
          View match details
        </PredictionDetailLink>
        <ManifestStatus />
      </MemoryRouter>,
    );

    expect(await screen.findByText("unavailable")).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: "View match details" }),
    ).toBeNull();
  });
});
