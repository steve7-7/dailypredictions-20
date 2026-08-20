import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import { AlertCircle, CheckCircle, TrendingUp } from "lucide-react";

interface DiagnosticResult {
  name: string;
  status: "success" | "error" | "warning";
  message: string;
}

export default function Diagnostics() {
  useSEO({
    title: "System Diagnostics - ScorePredicted",
    description:
      "System diagnostics and API health checks for the ScorePredicted prediction platform.",
    noIndex: true,
  });

  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    runDiagnostics();
  }, []);

  const runDiagnostics = async () => {
    const diagnostics: DiagnosticResult[] = [];

    // Test 1: Backend connectivity
    try {
      const response = await fetch("/api/ping");
      if (response.ok) {
        diagnostics.push({
          name: "Backend Server",
          status: "success",
          message: "Backend is running and responding",
        });
      } else {
        diagnostics.push({
          name: "Backend Server",
          status: "error",
          message: `Server returned ${response.status}`,
        });
      }
    } catch (err) {
      diagnostics.push({
        name: "Backend Server",
        status: "error",
        message: `Cannot connect to backend: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }

    // Test 2: Environment variables
    try {
      const response = await fetch("/api/debug/env");
      if (response.ok) {
        const data = await response.json();
        if (data.hasApiKey) {
          diagnostics.push({
            name: "API Key (RAPIDAPI_KEY)",
            status: "success",
            message: "API key is configured",
          });
        } else {
          diagnostics.push({
            name: "API Key (RAPIDAPI_KEY)",
            status: "error",
            message: "API key is NOT configured in environment",
          });
        }
      }
    } catch (err) {
      diagnostics.push({
        name: "Environment Check",
        status: "error",
        message: `Cannot check environment: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }

    // Test 3: Performance stats endpoint
    try {
      const response = await fetch("/api/performance-stats?market=classic");
      if (response.ok) {
        const data = await response.json();
        diagnostics.push({
          name: "Performance Stats API",
          status: "success",
          message: `API is responding with data (${JSON.stringify(data).length} bytes)`,
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        diagnostics.push({
          name: "Performance Stats API",
          status: "error",
          message: `API returned ${response.status}: ${errorData.error || response.statusText}`,
        });
      }
    } catch (err) {
      diagnostics.push({
        name: "Performance Stats API",
        status: "error",
        message: `Cannot fetch stats: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }

    setResults(diagnostics);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between h-14">
            <Link
              to="/"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-slate-900" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-white leading-tight">
                  ScorePredicted
                </h1>
                <p className="text-xs text-slate-400">Predictions</p>
              </div>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-6 flex-1 justify-center">
              <Link
                to="/"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-cyan-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Today
              </Link>
              <Link
                to="/stats"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-cyan-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                Stats
              </Link>
              <Link
                to="/past-predictions"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-cyan-400 hover:bg-slate-800/50 rounded-lg transition-colors"
              >
                History
              </Link>
            </nav>

            <div className="flex-shrink-0">
              <p className="text-xs text-slate-400">Diagnostics</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section
          className="mb-8 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#12243a] to-[#0b1220] p-7 sm:p-9"
          aria-labelledby="diagnostics-title"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-cyan-300">
            System tools
          </p>
          <h1
            id="diagnostics-title"
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
          >
            System diagnostics
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            Check backend connectivity and API configuration. This technical
            page is for troubleshooting and is not part of the public prediction
            record.
          </p>
        </section>

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">
            System Diagnostics
          </h2>
          <p className="text-slate-300">
            Check backend connectivity and API configuration
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block">
              <div className="w-8 h-8 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="mt-4 text-slate-400">Running diagnostics...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.map((result) => (
              <div
                key={result.name}
                className={`p-4 rounded-lg border ${
                  result.status === "success"
                    ? "bg-green-950/30 border-green-900/50"
                    : "bg-red-950/30 border-red-900/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.status === "success" ? (
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <h3
                      className={`font-semibold ${
                        result.status === "success"
                          ? "text-green-300"
                          : "text-red-300"
                      }`}
                    >
                      {result.name}
                    </h3>
                    <p
                      className={`text-sm mt-1 ${
                        result.status === "success"
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {result.message}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            <div className="mt-8 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
              <h3 className="font-semibold text-white mb-2">Next Steps</h3>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>
                  • If "API Key" shows error, ensure RAPIDAPI_KEY is set in your
                  Netlify/Vercel environment variables
                </li>
                <li>
                  • If "Performance Stats API" shows error, check browser
                  console for detailed error messages
                </li>
                <li>• Run diagnostics again after making changes</li>
              </ul>
            </div>

            <button
              onClick={runDiagnostics}
              className="mt-6 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
            >
              Run Again
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
