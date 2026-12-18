import { describe, expect, it } from "vitest";
import {
  americanOddsToDecimal,
  calculateAccumulator,
  convertOdds,
  decimalToFraction,
  fractionalOddsToDecimal,
} from "./oddsCalculator";

describe("odds calculator", () => {
  it("converts decimal odds to American, fractional and implied probability", () => {
    const result = convertOdds("2.50", "decimal");
    expect(result?.decimal).toBe(2.5);
    expect(result?.american).toBe(150);
    expect(result?.fractional).toEqual({
      numerator: 3,
      denominator: 2,
      approximate: false,
    });
    expect(result?.impliedProbability).toBe(40);
  });

  it("converts negative American odds without confusing profit and return", () => {
    const decimal = americanOddsToDecimal("-270");
    expect(decimal).toBeCloseTo(1.37037037, 6);
    const result = convertOdds("-270", "american");
    expect(result?.american).toBe(-270);
    expect(result?.fractional).toEqual({
      numerator: 10,
      denominator: 27,
      approximate: false,
    });
    expect(result?.impliedProbability).toBeCloseTo(27000 / 370, 6);
  });

  it("converts fractional odds using numerator divided by denominator", () => {
    expect(fractionalOddsToDecimal("5/2")).toBe(3.5);
    const result = convertOdds("5/2", "fractional");
    expect(result?.american).toBe(250);
    expect(result?.fractional).toEqual({
      numerator: 5,
      denominator: 2,
      approximate: false,
    });
    expect(result?.impliedProbability).toBeCloseTo(28.5714, 3);
  });

  it("flags a fractional approximation instead of calling it exact", () => {
    const fraction = decimalToFraction(1.3704);
    expect(fraction?.approximate).toBe(true);
    expect(
      Math.abs(
        1.3704 - 1 - (fraction?.numerator ?? 0) / (fraction?.denominator ?? 1),
      ),
    ).toBeLessThanOrEqual(0.0001);
  });

  it.each([
    ["", "decimal"],
    ["1", "decimal"],
    ["abc", "decimal"],
    ["+99", "american"],
    ["0", "american"],
    ["5", "fractional"],
    ["1/0", "fractional"],
    ["-2/3", "fractional"],
  ] as const)("rejects invalid %s %s odds", (value, format) => {
    expect(convertOdds(value, format)).toBeNull();
  });
});

describe("accumulator calculator", () => {
  it("multiplies decimal legs and separates total return from profit", () => {
    const result = calculateAccumulator(10, [1.8, 2, 2.5]);
    expect(result?.combinedDecimal).toBeCloseTo(9);
    expect(result?.totalReturn).toBeCloseTo(90);
    expect(result?.profit).toBeCloseTo(80);
    expect(result?.combinedImpliedProbability).toBeCloseTo(11.1111, 3);
  });

  it("rejects invalid stakes, leg counts, prices and overflow", () => {
    expect(calculateAccumulator(0, [2, 2])).toBeNull();
    expect(calculateAccumulator(10, [2])).toBeNull();
    expect(calculateAccumulator(10, Array(13).fill(2))).toBeNull();
    expect(calculateAccumulator(10, [2, 1])).toBeNull();
    expect(calculateAccumulator(10, [Number.MAX_VALUE, 2])).toBeNull();
  });
});
