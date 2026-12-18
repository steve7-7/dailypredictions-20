import { ArrowRight } from "lucide-react";

export interface Slide {
  id: number;
  image: string;
  title: string;
  description: string;
}

interface Hero3DSliderProps {
  slides?: Slide[];
}

const defaultSlides: Slide[] = [
  {
    id: 1,
    image:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=500&fit=crop",
    title: "Odds-based match analysis",
    description:
      "Explore ESPN prices, implied probabilities, form and venue context",
  },
  {
    id: 2,
    image:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
    title: "Current match context",
    description: "ESPN fixtures, prices, form and venue data",
  },
];

/**
 * Kept under the existing name for compatibility with older pages. The old
 * carousel rendered every remote image and animated a 3D stack. Rendering one
 * lightweight, accessible banner is faster and easier to scan on mobile.
 */
export const Hero3DSlider = ({ slides = defaultSlides }: Hero3DSliderProps) => {
  const slide = slides[0] ?? defaultSlides[0];

  return (
    <section
      className="relative mb-8 min-h-56 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 sm:min-h-64"
      aria-label={slide.title}
    >
      <img
        src={slide.image}
        alt=""
        width="1200"
        height="500"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover opacity-45"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07101d] via-[#0b1525]/90 to-[#0b1525]/40" />
      <div className="relative flex min-h-56 items-end p-6 sm:min-h-64 sm:p-9">
        <div className="max-w-xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            ScorePredicted insight
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {slide.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
            {slide.description}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white">
            Explore the data <ArrowRight className="h-4 w-4 text-emerald-300" />
          </span>
        </div>
      </div>
    </section>
  );
};
