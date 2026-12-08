import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useSEO } from "@/hooks/useSEO";

const NotFound = () => {
  useSEO({
    title: "Page Not Found - ScorePredicted | 404",
    description:
      "The page you are looking for doesn't exist. Return to ScorePredicted for daily football predictions and expert tips.",
    noIndex: true,
  });

  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
        Error 404
      </p>
      <h1 className="font-display text-5xl font-bold tracking-tight text-white">
        404
      </h1>
      <p className="mt-3 text-lg text-slate-400">Oops! Page not found</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300"
      >
        Return to Home
      </Link>
    </div>
  );
};

export default NotFound;
