import { PassThrough } from "node:stream";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { AppContent } from "@/App";
import { CookieConsent } from "@/components/CookieConsent";
import { ScrollUpButton } from "@/components/ScrollUpButton";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SEOCollectorContext,
  type SEOCollector,
  type SEOProps,
} from "@/hooks/useSEO";

export interface PrerenderedRoute {
  html: string;
  seo: SEOProps | null;
}

/** Render one route with the same providers and layout as the browser app. */
export async function renderRoute(url: string): Promise<PrerenderedRoute> {
  const collector: SEOCollector = { current: null };
  const queryClient = new QueryClient();
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    const html = await new Promise<string>((resolve, reject) => {
      let firstError: unknown = null;
      const output = new PassThrough();
      let result = "";

      output.setEncoding("utf8");
      output.on("data", (chunk) => {
        result += chunk;
      });
      output.on("end", () => {
        if (firstError) reject(firstError);
        else resolve(result);
      });
      output.on("error", reject);

      const stream = renderToPipeableStream(
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <SEOCollectorContext.Provider value={collector}>
              <StaticRouter location={url}>
                <AppContent />
                <ScrollUpButton />
                <CookieConsent />
              </StaticRouter>
            </SEOCollectorContext.Provider>
          </TooltipProvider>
        </QueryClientProvider>,
        {
          onAllReady() {
            stream.pipe(output);
          },
          onShellError(error) {
            reject(error);
          },
          onError(error) {
            firstError ??= error;
          },
        },
      );

      timeout = setTimeout(() => {
        stream.abort();
        reject(new Error(`Timed out while prerendering ${url}`));
      }, 30_000);
    });

    return { html, seo: collector.current };
  } finally {
    if (timeout) clearTimeout(timeout);
    queryClient.clear();
  }
}
