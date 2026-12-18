// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OddsConverter from "./OddsConverter";
import AccumulatorCalculator from "./AccumulatorCalculator";

afterEach(cleanup);

describe("odds converter page", () => {
  it("converts the initial decimal price and validates format changes", () => {
    render(
      <MemoryRouter>
        <OddsConverter />
      </MemoryRouter>,
    );
    expect(screen.getByText("+150")).toBeTruthy();
    expect(screen.getByText("3/2")).toBeTruthy();
    expect(screen.getByText("40.00%")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Input format"), {
      target: { value: "american" },
    });
    fireEvent.change(screen.getByLabelText("Odds value"), {
      target: { value: "-200" },
    });
    expect(screen.getByText("1.5")).toBeTruthy();
    expect(screen.getByText("-200")).toBeTruthy();
    expect(screen.getByText("1/2")).toBeTruthy();
    expect(screen.getByText("66.67%")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Odds value"), {
      target: { value: "+99" },
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "Enter a valid american price",
    );
  });

  it("accepts fractional input", () => {
    render(
      <MemoryRouter>
        <OddsConverter />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Input format"), {
      target: { value: "fractional" },
    });
    fireEvent.change(screen.getByLabelText("Odds value"), {
      target: { value: "5/2" },
    });
    expect(screen.getByText("3.5")).toBeTruthy();
    expect(screen.getByText("+250")).toBeTruthy();
    expect(screen.getByText("5/2")).toBeTruthy();
    expect(screen.getByText("28.57%")).toBeTruthy();
  });
});

describe("accumulator calculator page", () => {
  it("adds, updates and removes legs while recalculating returns", () => {
    render(
      <MemoryRouter>
        <AccumulatorCalculator />
      </MemoryRouter>,
    );
    expect(screen.getByText("3.6")).toBeTruthy();
    expect(screen.getByText("36 units")).toBeTruthy();
    expect(screen.getByText("26 units")).toBeTruthy();
    expect(screen.getByText("27.78%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Add leg/ }));
    fireEvent.change(screen.getByLabelText("Leg 3 decimal odds"), {
      target: { value: "2.50" },
    });
    expect(screen.getByText("9")).toBeTruthy();
    expect(screen.getByText("90 units")).toBeTruthy();
    expect(screen.getByText("80 units")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Remove leg 3" }));
    expect(screen.getByText("36 units")).toBeTruthy();
  });

  it("hides results for an invalid leg or stake", () => {
    render(
      <MemoryRouter>
        <AccumulatorCalculator />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Leg 1 decimal odds"), {
      target: { value: "1" },
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "Enter a stake above zero",
    );
    expect(screen.queryByText("Potential total return")).toBeNull();

    fireEvent.change(screen.getByLabelText("Leg 1 decimal odds"), {
      target: { value: "1.80" },
    });
    fireEvent.change(screen.getByLabelText("Total stake (units)"), {
      target: { value: "0" },
    });
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Potential total return")).toBeNull();
  });
});
