"use client";

import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type Tags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};
type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };

export default function Measurement() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const { analyticsTags } = siteConfig as { analyticsTags?: Tags };
    if (!analyticsTags) return;
    const { ga4, gtm, clarity, cloudflare, plausible } = analyticsTags;
    const w = window as Window & { dataLayer?: unknown[]; gtag?: Queue; clarity?: Queue };

    function load(src: string, attributes: Record<string, string> = {}, bootstrap?: () => void) {
      if (Array.from(document.scripts).some(script => script.src === src)) return;
      bootstrap?.();
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      for (const [key, value] of Object.entries(attributes)) script.setAttribute(key, value);
      document.head.appendChild(script);
    }

    if (ga4) load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`, {}, () => {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () { w.dataLayer!.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", ga4);
    });
    if (clarity) load(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`, {}, () => {
      w.clarity = w.clarity || function () {
        (w.clarity!.q = w.clarity!.q || []).push(arguments);
      };
    });
    if (gtm) load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`, {}, () => {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    });
    if (cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", {
      "data-cf-beacon": JSON.stringify({ token: cloudflare }),
    });
    if (plausible?.domain) {
      try {
        if (new URL(plausible.src).protocol === "https:") {
          load(plausible.src, { "data-domain": plausible.domain });
        }
      } catch { /* Ignore malformed configuration. */ }
    }
  }, []);
  return null;
}
