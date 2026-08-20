import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  ogImage?: string;
  faqItems?: Array<{ question: string; answer: string }>;
}

const BASE_URL = "https://dailyfreepredictions.hyper.co.ke";
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.jpg`;

function setMetaTag(name: string, content: string, property = false) {
  const attr = property ? "property" : "name";
  let meta = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute(attr, name);
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", content);
}

function setLinkTag(rel: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", rel);
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export function useSEO({
  title,
  description,
  keywords,
  canonicalUrl,
  noIndex = false,
  ogImage = DEFAULT_OG_IMAGE,
  faqItems,
}: SEOProps) {
  useEffect(() => {
    // Document title
    document.title = title;

    // Standard meta
    setMetaTag("title", title);
    setMetaTag("description", description);
    if (keywords) setMetaTag("keywords", keywords);
    setMetaTag("robots", noIndex ? "noindex, nofollow" : "index, follow");

    // Open Graph
    setMetaTag("og:title", title, true);
    setMetaTag("og:description", description, true);
    setMetaTag("og:image", ogImage, true);
    if (canonicalUrl) setMetaTag("og:url", canonicalUrl, true);

    // Twitter uses name= rather than property=.
    setMetaTag("twitter:card", "summary_large_image");
    setMetaTag("twitter:title", title);
    setMetaTag("twitter:description", description);
    setMetaTag("twitter:image", ogImage);
    if (canonicalUrl) setMetaTag("twitter:url", canonicalUrl);

    // Canonical
    if (canonicalUrl) setLinkTag("canonical", canonicalUrl);

    // Keep page-level structured data aligned with the visible content.
    let structuredData = document.getElementById(
      "page-structured-data",
    ) as HTMLScriptElement | null;
    if (!structuredData) {
      structuredData = document.createElement("script");
      structuredData.id = "page-structured-data";
      structuredData.type = "application/ld+json";
      document.head.appendChild(structuredData);
    }
    const graph: Record<string, unknown>[] = [
      {
        "@type": "WebPage",
        name: title,
        description,
        ...(canonicalUrl ? { url: canonicalUrl } : {}),
        isPartOf: { "@type": "WebSite", name: "ScorePredicted", url: BASE_URL },
      },
    ];
    if (faqItems?.length) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: faqItems.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      });
    }
    structuredData.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": graph,
    });
  }, [title, description, keywords, canonicalUrl, noIndex, ogImage, faqItems]);
}
