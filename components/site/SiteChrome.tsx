"use client";

// The site's shared chrome: a skip link, the header bar with the brand and the
// page links (one short row on a phone behind its menu), and the footer with
// every top-level page linked. The words come from ui-strings by key; the
// configuration arrives as a prop from the page — a client component never
// imports lib/site-config.

import { usePathname } from "next/navigation";
import { Footer } from "@/components/Layout";
import { AnalyticsTags } from "@/components/AnalyticsTags";
import { SiteEvents } from "@/components/SiteEvents";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

function withoutTrailingSlash(path: string) {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const ui = uiStringsFor(config.language);
  const here = withoutTrailingSlash(currentPath ?? pathname ?? "/");
  return (
    <>
      <a className="ss-skip" href="#main">{ui.skipToContent}</a>
      <header className="ss-header" data-chrome="site">
        <AnalyticsTags />
        <SiteEvents />
        <div className="ss-container ss-header-row">
          <a className="ss-brand" href="/" aria-label={config.brandName}>
            {config.brandLogo ? <img className="ss-brand-mark" src={config.brandLogo} alt="" width={26} height={26} /> : null}
            <span className="ss-brand-name">{config.brandName}</span>
          </a>
          <nav className="ss-header-nav" aria-label={ui.navAria}>
            {/* The brand link already opens the home page from the same row;
                the home entry stays in the phone menu so it keeps its access. */}
            {config.nav.filter((item) => item.href !== "/").map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={withoutTrailingSlash(item.href) === here ? "page" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <details className="ss-header-menu">
            <summary aria-label={ui.menuLabel}>{ui.menuLabel}</summary>
            <div className="ss-header-drawer">
              {config.nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={withoutTrailingSlash(item.href) === here ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </details>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const year = new Date().getFullYear();
  return (
    <Footer smallprint={<span>© {year} {config.brandName}. {config.footerNote}</span>}>
      <div className="ss-footer-brand">
        {config.brandLogo ? <img className="ss-brand-mark" src={config.brandLogo} alt="" width={26} height={26} /> : null}
        <span className="ss-brand-name">{config.brandName}</span>
      </div>
      {(config.footerGroups ?? []).map((group) => (
        <nav key={group.title} className="ss-footer-group" aria-label={group.title}>
          <h2 className="ss-footer-title">{group.title}</h2>
          <ul className="ss-footer-links">
            {group.links.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}
