"use client";

// The owner's vendor analytics (lib/site-config.json, key analyticsTags).
// Renders nothing: a useEffect on the production build only appends each
// configured tag to document.head. Guards keep a tag from loading twice if
// the component ever mounts more than once.

import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

function addScript(src: string, attrs: Record<string, string> = {}) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attrs)) {
    script.setAttribute(key, value);
  }
  document.head.appendChild(script);
}

export default function SiteAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;

    const tags = siteConfig.analyticsTags as AnalyticsTags | undefined;
    if (!tags) return;

    // Google Analytics 4
    if (tags.ga4 && !document.querySelector('script[src^="https://www.googletagmanager.com/gtag/js"]')) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer?.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Microsoft Clarity
    if (tags.clarity && !document.querySelector('script[src^="https://www.clarity.ms/tag/"]')) {
      window.clarity =
        window.clarity ||
        function clarity(...args: unknown[]) {
          (window.clarity as unknown as { q: unknown[] }).q =
            (window.clarity as unknown as { q?: unknown[] }).q || [];
          (window.clarity as unknown as { q: unknown[] }).q.push(args);
        };
      addScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Google Tag Manager
    if (tags.gtm && !document.querySelector('script[src^="https://www.googletagmanager.com/gtm.js"]')) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Cloudflare Web Analytics beacon
    if (tags.cloudflare && !document.querySelector('script[src^="https://static.cloudflareinsights.com/beacon.min.js"]')) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible
    if (tags.plausible?.src && !document.querySelector(`script[src^="${tags.plausible.src}"]`)) {
      try {
        const url = new URL(tags.plausible.src);
        if (url.protocol === "https:") {
          addScript(url.toString(), {
            ...(tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {}),
          });
        }
      } catch {
        // invalid src: skip the tag
      }
    }
  }, []);

  return null;
}
