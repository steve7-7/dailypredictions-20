import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import { calculateAccumulator, decimalOdds } from "@/lib/oddsCalculator";
import {
  EditorialFaqs,
  EditorialHero,
  EditorialSections,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

const FAQS = [
  {
    question: "Are bookmaker bonuses included?",
    answer:
      "No. The result uses standard decimal multiplication only. Voids, bonuses, cash-out and special settlement rules are not included.",
  },
  {
    question: "Is the combined percentage a true win probability?",
    answer:
      "No. It is the product of the leg implied probabilities and does not remove margin or validate an independent forecast.",
  },
];

const SECTIONS = [
  {
    heading: "Standard accumulator arithmetic",
    paragraphs: [
      "The calculator multiplies every decimal leg price, then multiplies that combined price by your stake. Potential profit is total return minus the original stake. Two to twelve legs are accepted so the inputs remain reviewable.",
      "Under standard rules every selection must win. The tool does not model voids, pushes, related-contingency restrictions, bonuses or cash-out offers; check the bookmaker's rules for those cases.",
    ],
  },
  {
    heading: "Interpret the combined percentage carefully",
    paragraphs: [
      "The product of leg implied probabilities is shown for market comparison only. It is not a true win forecast, does not remove bookmaker margin and does not mean the accumulator is likely to succeed. Your full stake remains at risk under standard rules.",
    ],
  },
];

function formatUnits(value: number): string {
  return `${Number(value.toFixed(2)).toLocaleString("en-US", { maximumFractionDigits: 2 })} units`;
}

export default function AccumulatorCalculator() {
  const nextId = useRef(3);
  const [stake, setStake] = useState("10");
  const [legs, setLegs] = useState([
    { id: 1, value: "1.80" },
    { id: 2, value: "2.00" },
  ]);

  const result = useMemo(() => {
    const parsedStake = Number(stake);
    const parsedLegs = legs.map((leg) => decimalOdds(leg.value));
    if (parsedLegs.some((leg) => leg === null)) return null;
    return calculateAccumulator(parsedStake, parsedLegs as number[]);
  }, [legs, stake]);

  useSEO({
    title: "Accumulator payout calculator: combined odds and profit",
    description:
      "Calculate standard accumulator combined decimal odds, potential total return, profit and market-implied probability for two to twelve legs.",
    keywords:
      "accumulator calculator, parlay calculator, combined odds, accumulator payout, bet returns",
    canonicalUrl: `${SITE_URL}/calculators/accumulator-payout`,
    faqItems: FAQS,
  });

  const updateLeg = (id: number, value: string) => {
    setLegs((current) =>
      current.map((leg) => (leg.id === id ? { ...leg, value } : leg)),
    );
  };

  const addLeg = () => {
    if (legs.length >= 12) return;
    const id = nextId.current;
    nextId.current += 1;
    setLegs((current) => [...current, { id, value: "2.00" }]);
  };

  const removeLeg = (id: number) => {
    if (legs.length <= 2) return;
    setLegs((current) => current.filter((leg) => leg.id !== id));
  };

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Accumulator calculator"
        title="Accumulator payout calculator"
        intro="Enter two to twelve decimal prices and a stake in units. The tool shows standard potential returns without bonuses or hidden staking advice."
      />

      <section
        aria-labelledby="accumulator-tool"
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"
      >
        <h2
          id="accumulator-tool"
          className="font-display text-2xl font-bold text-white"
        >
          Build your calculation
        </h2>
        <form
          onSubmit={(event) => event.preventDefault()}
          className="mt-6 space-y-5"
        >
          <label className="grid max-w-sm gap-2 text-sm font-semibold text-slate-200">
            Total stake (units)
            <input
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={stake}
              onChange={(event) => setStake(event.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-emerald-400"
            />
          </label>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">
              Decimal price for each leg
            </legend>
            <div className="mt-3 space-y-3">
              {legs.map((leg, index) => (
                <div
                  key={leg.id}
                  className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3"
                >
                  <label className="grid min-w-52 flex-1 gap-2 text-sm text-slate-300">
                    Leg {index + 1} decimal odds
                    <input
                      type="number"
                      min="1.01"
                      step="0.01"
                      inputMode="decimal"
                      value={leg.value}
                      onChange={(event) =>
                        updateLeg(leg.id, event.target.value)
                      }
                      aria-label={`Leg ${index + 1} decimal odds`}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none focus:border-emerald-400"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeLeg(leg.id)}
                    disabled={legs.length <= 2}
                    aria-label={`Remove leg ${index + 1}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-300 hover:border-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                  </button>
                </div>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={addLeg}
            disabled={legs.length >= 12}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-950/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add leg (
            {legs.length}/12)
          </button>
        </form>

        <div className="mt-7" aria-live="polite">
          {result ? (
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Combined decimal
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {Number(result.combinedDecimal.toFixed(4))}
                </dd>
              </div>
              <div className="rounded-xl border border-emerald-800 bg-emerald-950/20 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Potential total return
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-emerald-300">
                  {formatUnits(result.totalReturn)}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Potential profit
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {formatUnits(result.profit)}
                </dd>
              </div>
              <div className="rounded-xl border border-sky-800 bg-sky-950/20 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Product of implied probabilities
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-sky-300">
                  {result.combinedImpliedProbability.toFixed(2)}%
                </dd>
              </div>
            </dl>
          ) : (
            <p
              role="alert"
              className="rounded-xl border border-red-900 bg-red-950/20 p-4 text-sm text-red-200"
            >
              Enter a stake above zero and between two and twelve decimal leg
              prices above 1.00. Results are hidden when any input is invalid or
              the calculation overflows.
            </p>
          )}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          Potential returns include the stake. The combined percentage is market
          arithmetic, not a true win forecast. No accumulator bonus or special
          bookmaker rule is included.
        </p>
      </section>

      <EditorialSections sections={SECTIONS} />
      <Link
        to="/betting-guides/accumulator-payouts"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
      >
        Read the accumulator payout guide{" "}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <EditorialFaqs faqs={FAQS} />
      <ResponsibleNote />
    </div>
  );
}
