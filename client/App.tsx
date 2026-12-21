import "./global.css";

import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ScrollUpButton } from "@/components/ScrollUpButton";
import { CookieConsent } from "@/components/CookieConsent";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { useGoogleTagManager } from "@/hooks/useGoogleTagManager";
import { Layout } from "@/components/Layout";
const PreviousResults = lazy(() => import("./pages/PreviousResults"));
const Index = lazy(() => import("./pages/Index"));
const Stats = lazy(() => import("./pages/Stats"));
const Accumulators = lazy(() => import("./pages/Accumulators"));
const SportsPrediction = lazy(() => import("./pages/SportsPrediction"));
const BasketballPredictions = lazy(() => import("./pages/basketball"));
const NFLPredictions = lazy(() => import("./pages/nfl"));
const PredictionDetail = lazy(() => import("./pages/PredictionDetail"));
const PastPredictions = lazy(() => import("./pages/PastPredictions"));
const Diagnostics = lazy(() => import("./pages/Diagnostics"));
const LiveScores = lazy(() => import("./pages/LiveScores"));
const About = lazy(() => import("./pages/About"));
const Methodology = lazy(() => import("./pages/Methodology"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const BettingGuides = lazy(() => import("./pages/BettingGuides"));
const News = lazy(() => import("./pages/News"));
const SiteMap = lazy(() => import("./pages/SiteMap"));
const LeaguesIndex = lazy(() => import("./pages/LeaguesIndex"));
const LeagueHub = lazy(() => import("./pages/LeagueHub"));
const CalculatorsIndex = lazy(() => import("./pages/CalculatorsIndex"));
const OddsConverter = lazy(() => import("./pages/OddsConverter"));
const AccumulatorCalculator = lazy(
  () => import("./pages/AccumulatorCalculator"),
);
const GuideDetail = lazy(() => import("./pages/GuideDetail"));
const MatchPreviewsIndex = lazy(() => import("./pages/MatchPreviewsIndex"));
const MatchPreviewDetail = lazy(() => import("./pages/MatchPreviewDetail"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

export const AppContent = () => {
  useScrollToTop();
  useGoogleTagManager("GTM-NH77PDSF");

  return (
    <Layout>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/previous-results" element={<PreviousResults />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/past-predictions" element={<PastPredictions />} />
          <Route path="/live" element={<LiveScores />} />
          <Route path="/accumulators" element={<Accumulators />} />
          <Route path="/sports-prediction" element={<SportsPrediction />} />
          <Route path="/basketball" element={<BasketballPredictions />} />
          <Route path="/nfl" element={<NFLPredictions />} />
          <Route path="/sports-prediction/:id" element={<PredictionDetail />} />
          <Route path="/diagnostics" element={<Diagnostics />} />
          <Route path="/about" element={<About />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/betting-guides" element={<BettingGuides />} />
          <Route path="/betting-guides/:slug" element={<GuideDetail />} />
          <Route path="/leagues" element={<LeaguesIndex />} />
          <Route path="/leagues/:slug" element={<LeagueHub />} />
          <Route path="/calculators" element={<CalculatorsIndex />} />
          <Route
            path="/calculators/odds-converter"
            element={<OddsConverter />}
          />
          <Route
            path="/calculators/accumulator-payout"
            element={<AccumulatorCalculator />}
          />
          <Route path="/match-previews" element={<MatchPreviewsIndex />} />
          <Route
            path="/match-previews/:slug"
            element={<MatchPreviewDetail />}
          />
          <Route path="/news" element={<News />} />
          <Route path="/sitemap" element={<SiteMap />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
};

function PageLoading() {
  return (
    <div className="space-y-5" aria-label="Loading page" role="status">
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-slate-800" />
      <div className="h-5 w-1/2 animate-pulse rounded-lg bg-slate-800/80" />
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-48 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
          />
        ))}
      </div>
      <span className="sr-only">Loading page</span>
    </div>
  );
}

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppContent />
        <ScrollUpButton />
        <CookieConsent />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);
