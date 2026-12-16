import { useState, useEffect } from "react";
import { useSEO } from "@/hooks/useSEO";
import { AlertCircle, CheckCircle } from "lucide-react";
import {
  fetchJsonWithTimeout,
  getSupabaseConfig,
  isJwtKey,
} from "@/services/supabaseClient";
import { fetchSupabasePredictionRows } from "@/services/supabaseHistory";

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
    setLoading(true);
    const diagnostics: DiagnosticResult[] = [];
    const config = getSupabaseConfig();

    // Test 1: Supabase build-time config (never exposes the key value)
    let host = config.url;
    try {
      host = new URL(config.url).host;
    } catch {
      // Keep raw string if malformed
    }
    const keyKind = isJwtKey(config.anonKey)
      ? "legacy JWT anon key"
      : config.anonKey.startsWith("sb_publishable_")
        ? "publishable key"
        : "custom key";
    diagnostics.push({
      name: "Supabase Config",
      status: config.url && config.anonKey ? "success" : "error",
      message: `Host: ${host} (URL: ${config.fromEnv.url ? "VITE env" : "default"}, key: ${config.fromEnv.anonKey ? "VITE env" : "default"}, ${keyKind})`,
    });

    // Test 2: Supabase PostgREST read (public.predictions)
    try {
      const rows = await fetchSupabasePredictionRows();
      diagnostics.push({
        name: "Supabase REST (public.predictions)",
        status: "success",
        message: `Connected — returned ${rows.length} row${rows.length === 1 ? "" : "s"}`,
      });
    } catch (err) {
      diagnostics.push({
        name: "Supabase REST (public.predictions)",
        status: "error",
        message: `${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }

    // Test 3: Supabase public Edge Function (no JWT required)
    try {
      const data = await fetchJsonWithTimeout<{ articles?: unknown[] }>(
        `${config.url}/functions/v1/sports-news?feed=premier-league&limit=1`,
        {
          headers: { Accept: "application/json" },
          timeoutMs: 8000,
          label: "Supabase Edge",
        },
      );
      const count = Array.isArray(data?.articles) ? data.articles.length : 0;
      diagnostics.push({
        name: "Supabase Edge Functions (sports-news)",
        status: "success",
        message: `Reachable — returned ${count} article${count === 1 ? "" : "s"}`,
      });
    } catch (err) {
      diagnostics.push({
        name: "Supabase Edge Functions (sports-news)",
        status: "error",
        message: `${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }

    // Test 4: Optional Express backend (not present on static GitHub Pages)
    try {
      const response = await fetch("/api/ping");
      const contentType = response.headers?.get?.("content-type") ?? "";
      if (response.ok && !/text\/html/i.test(contentType)) {
        diagnostics.push({
          name: "Express Backend (/api/*)",
          status: "success",
          message: "Express backend is running and responding",
        });
      } else {
        diagnostics.push({
          name: "Express Backend (/api/*)",
          status: "warning",
          message: `Returned ${response.status} (expected on static GitHub Pages — pages fall back to Supabase)`,
        });
      }
    } catch (err) {
      diagnostics.push({
        name: "Express Backend (/api/*)",
        status: "warning",
        message: `Unavailable: ${err instanceof Error ? err.message : "Unknown error"} (expected on static GitHub Pages)`,
      });
    }

    setResults(diagnostics);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
            Check Supabase connectivity and optional backend availability. This
            technical page is for troubleshooting and is not part of the public
            prediction record.
          </p>
        </section>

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
                    : result.status === "warning"
                      ? "bg-amber-950/30 border-amber-900/50"
                      : "bg-red-950/30 border-red-900/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.status === "success" ? (
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle
                      className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                        result.status === "warning"
                          ? "text-amber-400"
                          : "text-red-400"
                      }`}
                    />
                  )}
                  <div className="flex-1">
                    <h3
                      className={`font-semibold ${
                        result.status === "success"
                          ? "text-green-300"
                          : result.status === "warning"
                            ? "text-amber-300"
                            : "text-red-300"
                      }`}
                    >
                      {result.name}
                    </h3>
                    <p
                      className={`text-sm mt-1 ${
                        result.status === "success"
                          ? "text-green-400"
                          : result.status === "warning"
                            ? "text-amber-300/90"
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
                  • If &ldquo;Supabase REST&rdquo; returns 401 while &ldquo;Edge
                  Functions&rdquo; succeeds, check whether legacy JWT API keys
                  are disabled in Supabase → Project Settings → API Keys (or set
                  the publishable key in{" "}
                  <code>VITE_SUPABASE_ANON_KEY</code>).
                </li>
                <li>
                  • On GitHub Pages, configure optional overrides under
                  Settings → Secrets and variables → Actions → Variables (
                  <code>VITE_SUPABASE_URL</code>,{" "}
                  <code>VITE_SUPABASE_ANON_KEY</code>).
                </li>
                <li>
                  • The Express backend warning is expected on static GitHub
                  Pages hosting.
                </li>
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
      </div>
    </div>
  );
}
