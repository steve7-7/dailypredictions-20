import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calculator } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { SITE_URL } from "@shared/seoRoutes";
import { convertOdds, type OddsFormat } from "@/lib/oddsCalculator";
import {
  EditorialFaqs,
  EditorialHero,
  EditorialSections,
  ResponsibleNote,
} from "@/components/editorial/Editorial";

const EXAMPLES: Record<OddsFormat, string> = {
  decimal: "2.50",
  american: "+150 or -200",
  fractional: "5/2",
};

const FAQS = [
  {
    question: "Does implied probability include bookmaker margin?",
    answer:
      "It can. The converter simply calculates 100 ÷ decimal odds; it does not remove margin or create an independent forecast.",
  },
  {
    question: "Why is the fractional result marked approximate?",
    answer:
      "Some decimal prices do not have a simple exact fractional display. The tool flags an approximation instead of presenting it as exact.",
  },
];

const SECTIONS = [
  {
    heading: "The formulas used",
    paragraphs: [
      "Decimal to implied probability: 100 ÷ decimal odds. Positive American to decimal: 1 + American ÷ 100. Negative American to decimal: 1 + 100 ÷ the absolute American price. Fractional to decimal: 1 + numerator ÷ denominator.",
      "American output is rounded to a conventional whole-number price. Fractional output searches for a simple ratio and labels any approximation. Always use the unrounded decimal value when precision matters.",
    ],
  },
  {
    heading: "What the tool does not do",
    paragraphs: [
      "The converter does not estimate the true probability, remove bookmaker margin, recommend a stake or place a bet. Compare the same market and settlement rules before acting on any converted price.",
    ],
  },
];

function formatDecimal(value: number): string {
  return String(Number(value.toFixed(6)));
}

export default function OddsConverter() {
  const [format, setFormat] = useState<OddsFormat>("decimal");
  const [value, setValue] = useState("2.50");
  const conversion = useMemo(() => convertOdds(value, format), [format, value]);

  useSEO({
    title: "Odds converter: decimal, American, fractional and probability",
    description:
      "Convert decimal, American and fractional odds and calculate implied probability with validated inputs and clearly labelled approximations.",
    keywords:
      "odds converter, decimal to American, fractional to decimal, implied probability calculator",
    canonicalUrl: `${SITE_URL}/calculators/odds-converter`,
    faqItems: FAQS,
  });

  return (
    <div className="space-y-8">
      <EditorialHero
        eyebrow="Odds calculator"
        title="Odds converter and implied probability"
        intro="Switch between decimal, American and fractional prices. The implied percentage is market arithmetic, not an independent prediction."
      />

      <section
        aria-labelledby="odds-converter-tool"
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"
      >
        <h2
          id="odds-converter-tool"
          className="flex items-center gap-2 font-display text-2xl font-bold text-white"
        >
          <Calculator className="h-6 w-6 text-emerald-300" aria-hidden="true" />{" "}
          Convert a price
        </h2>
        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="grid gap-2 text-sm font-semibold text-slate-200">
            <label htmlFor="odds-input-format">Input format</label>
            <select
              id="odds-input-format"
              value={format}
              onChange={(event) => setFormat(event.target.value as OddsFormat)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-emerald-400"
            >
              <option value="decimal">Decimal (for example 2.50)</option>
              <option value="american">American (for example +150)</option>
              <option value="fractional">Fractional (for example 5/2)</option>
            </select>
          </div>
          <div className="grid gap-2 text-sm font-semibold text-slate-200">
            <label htmlFor="odds-value">Odds value</label>
            <input
              id="odds-value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={EXAMPLES[format]}
              inputMode={format === "fractional" ? "text" : "decimal"}
              autoComplete="off"
              aria-describedby="odds-input-help"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-emerald-400"
            />
            <span
              id="odds-input-help"
              className="text-xs font-normal text-slate-400"
            >
              Example: {EXAMPLES[format]}
            </span>
          </div>
        </form>

        <div className="mt-6" aria-live="polite">
          {conversion ? (
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-emerald-800 bg-emerald-950/20 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Decimal
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-emerald-300">
                  {formatDecimal(conversion.decimal)}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  American
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {conversion.american > 0 ? "+" : ""}
                  {conversion.american}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Fractional
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {conversion.fractional
                    ? `${conversion.fractional.numerator}/${conversion.fractional.denominator}`
                    : "Unavailable"}
                </dd>
                {conversion.fractional?.approximate ? (
                  <dd className="mt-1 text-xs text-amber-300">
                    Approximate display
                  </dd>
                ) : null}
              </div>
              <div className="rounded-xl border border-sky-800 bg-sky-950/20 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Implied probability
                </dt>
                <dd className="mt-2 text-2xl font-bold tabular-nums text-sky-300">
                  {conversion.impliedProbability.toFixed(2)}%
                </dd>
              </div>
            </dl>
          ) : (
            <p
              role="alert"
              className="rounded-xl border border-red-900 bg-red-950/20 p-4 text-sm text-red-200"
            >
              Enter a valid {format} price. Decimal odds must be above 1.00,
              American prices must be at least +100 or at most −100, and
              fractional odds need a positive numerator and denominator.
            </p>
          )}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          American output is rounded to the nearest whole price. Implied
          probability uses the parsed decimal value before display rounding.
        </p>
      </section>

      <EditorialSections sections={SECTIONS} />
      <Link
        to="/calculators/accumulator-payout"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
      >
        Next: calculate an accumulator payout{" "}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <EditorialFaqs faqs={FAQS} />
      <ResponsibleNote />
    </div>
  );
}
