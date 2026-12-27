"use client";

import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type Tags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};
type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };

export default function ProductionAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags: Tags | undefined = siteConfig.analyticsTags;
    if (!tags) return;
    const { ga4, clarity, gtm, cloudflare, plausible } = tags;
    const browser = window as Window & typeof globalThis & {
      dataLayer: unknown[];
      gtag: Queue;
      clarity: Queue;
    };
    function load(src: string, setup?: (script: HTMLScriptElement) => void) {
      if (Array.from(document.scripts).some(script => script.src === src)) return;
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      setup?.(script);
      document.head.appendChild(script);
    }
    if (ga4) load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`, () => {
      browser.dataLayer ||= [];
      browser.gtag = function () { browser.dataLayer.push(arguments); };
      browser.gtag("js", new Date());
      browser.gtag("config", ga4);
    });
    if (clarity) load(`https://www.clarity.ms/tag/${clarity}`, () => {
      browser.clarity ||= function () { (browser.clarity.q ||= []).push(arguments); };
    });
    if (gtm) load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`, () => {
      browser.dataLayer ||= [];
      browser.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    });
    if (cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", script => {
      script.setAttribute("data-cf-beacon", JSON.stringify({ token: cloudflare }));
    });
    if (plausible?.src && plausible.domain) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") load(url.href, script => {
          script.setAttribute("data-domain", plausible.domain);
        });
      } catch { /* Ignore an invalid configured URL. */ }
    }
  }, []);
  return null;
}
