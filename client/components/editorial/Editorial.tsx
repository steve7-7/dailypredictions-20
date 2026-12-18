import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { EditorialFaq, EditorialSection } from "@shared/editorial";

export function EditorialHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children?: ReactNode;
}) {
  return (
    <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#14243a] via-[#0e1b2d] to-[#0b1220] p-7 sm:p-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
        {eyebrow}
      </p>
      <h1 className="mt-3 max-w-4xl font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
        {intro}
      </p>
      {children ? <div className="mt-6">{children}</div> : null}
    </header>
  );
}

export function EditorialSections({
  sections,
}: {
  sections: EditorialSection[];
}) {
  return (
    <div className="space-y-6">
      {sections.map((section, index) => (
        <section
          key={section.heading}
          aria-labelledby={`editorial-section-${index}`}
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
        >
          <h2
            id={`editorial-section-${index}`}
            className="font-display text-2xl font-bold text-white"
          >
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 leading-7 text-slate-300">
              {paragraph}
            </p>
          ))}
          {section.bullets?.length ? (
            <ul className="mt-5 grid gap-3 text-sm leading-6 text-slate-200 sm:grid-cols-2">
              {section.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                >
                  {bullet}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}

export function EditorialFaqs({ faqs }: { faqs: EditorialFaq[] }) {
  if (!faqs.length) return null;
  return (
    <section
      aria-labelledby="editorial-faq-title"
      className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
    >
      <h2
        id="editorial-faq-title"
        className="font-display text-2xl font-bold text-white"
      >
        Common questions
      </h2>
      <div className="mt-5 space-y-5">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <h3 className="font-semibold text-emerald-200">{faq.question}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {faq.answer}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function EditorialCard({
  to,
  eyebrow,
  title,
  description,
  meta,
}: {
  to: string;
  eyebrow: string;
  title: string;
  description: string;
  meta?: string;
}) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition-colors hover:border-emerald-700">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-bold text-white">{title}</h2>
      <p className="mt-3 flex-1 text-sm leading-6 text-slate-300">
        {description}
      </p>
      {meta ? <p className="mt-3 text-xs text-slate-400">{meta}</p> : null}
      <Link
        to={to}
        aria-label={`Read more: ${title}`}
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
      >
        Read more <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </article>
  );
}

export function ResponsibleNote() {
  return (
    <aside className="mt-8 flex gap-3 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-5 text-sm leading-6 text-amber-100">
      <ShieldCheck
        className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
        aria-hidden="true"
      />
      <p>
        18+ only. Calculators and analysis explain arithmetic and context; they
        do not guarantee outcomes or make a stake affordable. Set limits, never
        chase losses, and seek local support if gambling stops being under
        control.
      </p>
    </aside>
  );
}
