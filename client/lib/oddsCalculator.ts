export type OddsFormat = "decimal" | "american" | "fractional";

export interface FractionalOdds {
  numerator: number;
  denominator: number;
  approximate: boolean;
}

export interface OddsConversion {
  decimal: number;
  american: number;
  fractional: FractionalOdds | null;
  impliedProbability: number;
}

export interface AccumulatorResult {
  combinedDecimal: number;
  totalReturn: number;
  profit: number;
  combinedImpliedProbability: number;
}

function finitePositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function decimalOdds(value: string | number): number | null {
  const parsed = typeof value === "number" ? value : Number(value.trim());
  return Number.isFinite(parsed) && parsed > 1 ? parsed : null;
}

export function americanOddsToDecimal(value: string | number): number | null {
  const parsed = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isFinite(parsed) || Math.abs(parsed) < 100 || parsed === 0) {
    return null;
  }
  const decimal = parsed > 0 ? 1 + parsed / 100 : 1 + 100 / Math.abs(parsed);
  return Number.isFinite(decimal) && decimal > 1 ? decimal : null;
}

export function fractionalOddsToDecimal(value: string): number | null {
  const match = value.trim().match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (!finitePositive(numerator) || !finitePositive(denominator)) return null;
  const decimal = 1 + numerator / denominator;
  return Number.isFinite(decimal) && decimal > 1 ? decimal : null;
}

export function parseOdds(value: string, format: OddsFormat): number | null {
  if (format === "decimal") return decimalOdds(value);
  if (format === "american") return americanOddsToDecimal(value);
  return fractionalOddsToDecimal(value);
}

/** American displays use conventional whole-number prices. */
export function decimalToAmerican(decimal: number): number | null {
  if (!Number.isFinite(decimal) || decimal <= 1) return null;
  const raw = decimal >= 2 ? (decimal - 1) * 100 : -100 / (decimal - 1);
  return Number.isFinite(raw) ? Math.round(raw) : null;
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x || 1;
}

/** Find a simple fractional display, flagging any non-exact approximation. */
export function decimalToFraction(decimal: number): FractionalOdds | null {
  if (!Number.isFinite(decimal) || decimal <= 1) return null;
  const target = decimal - 1;
  let best: { numerator: number; denominator: number; error: number } | null =
    null;

  for (let denominator = 1; denominator <= 1000; denominator += 1) {
    const numerator = Math.round(target * denominator);
    if (numerator <= 0) continue;
    const error = Math.abs(target - numerator / denominator);
    if (!best || error < best.error) best = { numerator, denominator, error };
    if (error <= 1e-10) break;
  }

  if (!best || best.error > 0.0001) return null;
  const divisor = greatestCommonDivisor(best.numerator, best.denominator);
  return {
    numerator: best.numerator / divisor,
    denominator: best.denominator / divisor,
    approximate: best.error > 1e-9,
  };
}

export function convertOdds(
  value: string,
  format: OddsFormat,
): OddsConversion | null {
  const decimal = parseOdds(value, format);
  if (decimal === null) return null;
  const american = decimalToAmerican(decimal);
  if (american === null) return null;
  return {
    decimal,
    american,
    fractional: decimalToFraction(decimal),
    impliedProbability: 100 / decimal,
  };
}

export function calculateAccumulator(
  stake: number,
  legs: number[],
): AccumulatorResult | null {
  if (
    !finitePositive(stake) ||
    legs.length < 2 ||
    legs.length > 12 ||
    legs.some((leg) => !Number.isFinite(leg) || leg <= 1)
  ) {
    return null;
  }

  const combinedDecimal = legs.reduce((total, leg) => total * leg, 1);
  const totalReturn = stake * combinedDecimal;
  if (!Number.isFinite(combinedDecimal) || !Number.isFinite(totalReturn)) {
    return null;
  }

  return {
    combinedDecimal,
    totalReturn,
    profit: totalReturn - stake,
    combinedImpliedProbability:
      legs.reduce((probability, leg) => probability / leg, 1) * 100,
  };
}
