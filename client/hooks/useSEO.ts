import { createContext, useContext, useEffect } from "react";
import { normalizeCanonicalUrl, SITE_URL } from "@shared/seoRoutes";

export { normalizeCanonicalUrl } from "@shared/seoRoutes";

export interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  ogImage?: string;
  faqItems?: Array<{ question: string; answer: string }>;
}

export interface SEOCollector {
  current: SEOProps | null;
}

/**
 * Used only by the build-time renderer to collect the matched route's metadata.
 * The browser app does not install this provider.
 */
export const SEOCollectorContext = createContext<SEOCollector | null>(null);

export const BASE_URL = SITE_URL;
export const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.jpg`;

const INDEXABLE_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

function setMetaTag(
  doc: Document,
  name: string,
  content: string,
  property = false,
) {
  const attr = property ? "property" : "name";
  const selector = `meta[${attr}="${name}"]`;
  let meta = doc.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) {
    meta = doc.createElement("meta");
    meta.setAttribute(attr, name);
    doc.head.appendChild(meta);
  }
  meta.setAttribute("content", content);

  // Keep legacy/duplicate variants from leaving conflicting metadata behind.
  doc.head
    .querySelectorAll<HTMLMetaElement>(selector)
    .forEach((item, index) => {
      if (index > 0) item.remove();
    });

  const alternateAttr = property ? "name" : "property";
  doc.head
    .querySelectorAll<HTMLMetaElement>(`meta[${alternateAttr}="${name}"]`)
    .forEach((item) => item.remove());
}

function removeMetaTag(doc: Document, name: string, property = false) {
  const attr = property ? "property" : "name";
  doc.head
    .querySelectorAll<HTMLMetaElement>(`meta[${attr}="${name}"]`)
    .forEach((item) => item.remove());
}

function setLinkTag(doc: Document, rel: string, href: string) {
  let link = doc.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = doc.createElement("link");
    link.setAttribute("rel", rel);
    doc.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function removeLinkTag(doc: Document, rel: string) {
  doc.head
    .querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`)
    .forEach((item) => item.remove());
}

/** Apply the same metadata during browser navigation and build-time rendering. */
export function applySEOToDocument(
  doc: Document,
  {
    title,
    description,
    keywords,
    canonicalUrl,
    noIndex = false,
    ogImage = DEFAULT_OG_IMAGE,
    faqItems,
  }: SEOProps,
) {
  const canonical = canonicalUrl
    ? normalizeCanonicalUrl(canonicalUrl)
    : undefined;
  const image = new URL(ogImage, `${BASE_URL}/`).toString();

  doc.title = title;

  setMetaTag(doc, "title", title);
  setMetaTag(doc, "description", description);
  if (keywords) setMetaTag(doc, "keywords", keywords);
  else removeMetaTag(doc, "keywords");
  setMetaTag(doc, "robots", noIndex ? "noindex, nofollow" : INDEXABLE_ROBOTS);

  setMetaTag(doc, "og:type", "website", true);
  setMetaTag(doc, "og:site_name", "ScorePredicted", true);
  setMetaTag(doc, "og:title", title, true);
  setMetaTag(doc, "og:description", description, true);
  setMetaTag(doc, "og:image", image, true);
  setMetaTag(doc, "og:image:alt", title, true);
  if (canonical) setMetaTag(doc, "og:url", canonical, true);
  else removeMetaTag(doc, "og:url", true);

  // Twitter uses name= rather than property=.
  setMetaTag(doc, "twitter:card", "summary_large_image");
  setMetaTag(doc, "twitter:title", title);
  setMetaTag(doc, "twitter:description", description);
  setMetaTag(doc, "twitter:image", image);
  setMetaTag(doc, "twitter:image:alt", title);
  if (canonical) setMetaTag(doc, "twitter:url", canonical);
  else removeMetaTag(doc, "twitter:url");

  if (canonical) setLinkTag(doc, "canonical", canonical);
  else removeLinkTag(doc, "canonical");

  // Keep structured data aligned with the visible page content.
  let structuredData = doc.getElementById(
    "page-structured-data",
  ) as HTMLScriptElement | null;
  if (!structuredData) {
    structuredData = doc.createElement("script");
    structuredData.id = "page-structured-data";
    structuredData.type = "application/ld+json";
    doc.head.appendChild(structuredData);
  }

  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      ...(canonical ? { "@id": `${canonical}#webpage` } : {}),
      name: title,
      description,
      ...(canonical ? { url: canonical } : {}),
      isPartOf: { "@id": `${BASE_URL}/#website` },
    },
  ];
  if (faqItems?.length) {
    graph.push({
      "@type": "FAQPage",
      ...(canonical ? { "@id": `${canonical}#faq` } : {}),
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
  }).replace(/</g, "\\u003c");
}

export function useSEO(props: SEOProps) {
  const collector = useContext(SEOCollectorContext);
  const seo: SEOProps = {
    ...props,
    ogImage: props.ogImage ?? DEFAULT_OG_IMAGE,
  };

  // Mutable collection is limited to the isolated server render for one route.
  if (collector) collector.current = seo;

  const {
    title,
    description,
    keywords,
    canonicalUrl,
    noIndex,
    ogImage,
    faqItems,
  } = seo;

  useEffect(() => {
    applySEOToDocument(document, seo);
  }, [title, description, keywords, canonicalUrl, noIndex, ogImage, faqItems]);
}
