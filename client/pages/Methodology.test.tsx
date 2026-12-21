// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import Methodology from "./Methodology";

afterEach(cleanup);

describe("Methodology", () => {
  it("documents formulas, source limits, and links to the inspectable record", () => {
    render(
      <MemoryRouter>
        <Methodology />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: "Prediction methodology & data limitations",
        level: 1,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "4. Win-rate formula", level: 2 }),
    ).toBeTruthy();
    expect(screen.getByText(/won ÷ \(won \+ lost\) × 100/)).toBeTruthy();
    expect(screen.getByText(/ROI = sum\(sample profit\)/)).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "7. Current record limitations",
        level: 2,
      }),
    ).toBeTruthy();
    expect(screen.getByText(/not claimed as already completed/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "View performance record" }),
    ).toHaveProperty("pathname", "/stats");
    expect(
      screen.getByRole("link", { name: "Inspect prediction history" }),
    ).toHaveProperty("pathname", "/past-predictions");
  });
});
