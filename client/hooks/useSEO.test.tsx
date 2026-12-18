// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applySEOToDocument, useSEO, type SEOProps } from "@/hooks/useSEO";

function SeoRoute({ seo }: { seo: SEOProps }) {
  useSEO(seo);
  return null;
}

beforeEach(() => {
  document.head.innerHTML = `
    <title>Old title</title>
    <meta name="description" content="Old description">
    <meta name="keywords" content="old, keywords">
    <meta name="robots" content="index, follow">
    <meta property="og:url" content="https://dailyfreepredictions.hyper.co.ke/">
    <meta property="twitter:title" content="Legacy Twitter tag">
    <link rel="canonical" href="https://dailyfreepredictions.hyper.co.ke/">
  `;
});

afterEach(() => {
  cleanup();
});

describe("SEO metadata", () => {
  it("writes consistent route metadata and structured data", () => {
    render(
      <SeoRoute
        seo={{
          title: "About ScorePredicted",
          description: "About our prediction methodology.",
          keywords: "sports, predictions",
          canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/about",
          faqItems: [{ question: "Question?", answer: "Answer." }],
        }}
      />,
    );

    const canonical = "https://dailyfreepredictions.hyper.co.ke/about/";
    expect(document.title).toBe("About ScorePredicted");
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
    ).toBe(canonical);
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute("content"),
    ).toContain("max-image-preview:large");
    expect(
      document
        .querySelector('meta[property="og:url"]')
        ?.getAttribute("content"),
    ).toBe(canonical);
    expect(
      document
        .querySelector('meta[name="twitter:url"]')
        ?.getAttribute("content"),
    ).toBe(canonical);
    expect(document.querySelector('meta[property="twitter:title"]')).toBeNull();

    const structuredData = JSON.parse(
      document.getElementById("page-structured-data")?.textContent ?? "{}",
    );
    expect(structuredData["@graph"][0].url).toBe(canonical);
    expect(structuredData["@graph"][1]["@type"]).toBe("FAQPage");
    expect(structuredData["@graph"][1].mainEntity).toHaveLength(1);
  });

  it("removes stale canonicals and keywords on noindex routes", () => {
    const { rerender } = render(
      <SeoRoute
        seo={{
          title: "Indexable page",
          description: "Indexable description",
          keywords: "temporary",
          canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/about",
        }}
      />,
    );

    rerender(
      <SeoRoute
        seo={{
          title: "Private diagnostics",
          description: "Internal diagnostics",
          noIndex: true,
        }}
      />,
    );

    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[name="keywords"]')).toBeNull();
    expect(document.querySelector('meta[property="og:url"]')).toBeNull();
    expect(document.querySelector('meta[name="twitter:url"]')).toBeNull();
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute("content"),
    ).toBe("noindex, nofollow");
  });

  it("escapes structured-data text before serializing HTML", () => {
    applySEOToDocument(document, {
      title: "Safe </script><script>alert(1)</script>",
      description: "Testing",
      canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/safe",
    });

    const script = document.getElementById("page-structured-data");
    expect(script?.textContent).not.toContain("</script>");
    expect(script?.textContent).toContain("\\u003c/script>");
  });
});
