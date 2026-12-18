// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stats from "./Stats";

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

describe("prediction performance stats", () => {
  it("renders API charts and an honest standings empty state without demo figures", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          {
            tipster_id: "real-1",
            tipster_name: "Real Tipster",
            total_predictions: 10,
            correct_predictions: 6,
            accuracy: 60,
            total_profit_loss: 2.5,
            roi: 5,
            win_rate: 60,
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const { container } = render(
      <MemoryRouter>
        <Stats />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Real Tipster")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/performance-stats?market=classic",
    );
    expect(screen.getByText("Tipster comparison charts")).toBeTruthy();
    expect(screen.getByText("Accuracy and win rate")).toBeTruthy();
    expect(await screen.findByText("No standings returned")).toBeTruthy();
    expect(screen.queryByText(/Arsenal Win Rate/)).toBeNull();
    expect(screen.queryByText(/Odds Movement/)).toBeNull();
    expect(screen.queryByText("+18%")).toBeNull();
    expect(screen.queryByText(/Live betting market trends/)).toBeNull();
    expect(screen.getByText(/small samples can be misleading/i)).toBeTruthy();
    expect(container.querySelector("canvas")).toBeNull();
  });
});
