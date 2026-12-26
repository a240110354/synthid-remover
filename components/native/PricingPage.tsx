// /pricing/ — the plans, the table that shows what a paid period buys, and
// the billing questions. Sales are not open in this launch (the site config
// has publicSalesAllowed: false), so paid plans carry their real contract
// prices beside a plain "coming soon" note — never a checkout control.
import type { ReactNode } from "react";
import { Faq, PlanCard, Plans, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type ItemLike = { title: string; body: string };
type TableLike = { caption?: string; columns?: string[]; rows?: { cells: string[]; sourceUrl?: string }[] };
type SectionLike = { id?: string; title?: string; body?: string; items?: ItemLike[]; table?: TableLike };

/** The approved body sentences, kept verbatim and set one per line on the card. */
function sentences(body: string): string[] {
  return body
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export default function PricingPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as SectionLike[];
  const [freeCta] = content.ctas ?? [];

  // The billing toggle comes from the kit: month and year each show their own
  // cards, the free plan is shared and appears once.
  const renderSection = (section: SectionLike): ReactNode => {
    if (section.id === "plans") {
      const item = (title: string) => (section.items ?? []).find((entry) => entry.title === title);
      const free = item("Free");
      const pro = item("Pro");
      const proYear = item("Pro (yearly)");
      const studio = item("Studio");
      const studioYear = item("Studio (yearly)");
      const comingSoon = <span className="ss-badge ss-badge--soft">{ui.comingSoon}</span>;
      return (
        <Section id={section.id} title={section.title} lead={section.body}>
          <Plans periods={{ month: ui.perMonth, year: ui.perYear }}>
            <PlanCard
              name="Free"
              price="$0"
              terms={free ? sentences(free.body)[0] : undefined}
              features={free ? sentences(free.body).slice(1) : []}
              action={
                <a className="ss-primary ss-cta" href={freeCta?.href ?? "/"}>
                  {freeCta?.label ?? ui.freeCta}
                </a>
              }
            />
            <PlanCard
              name="Pro"
              featured
              billing="month"
              price="$1"
              period="first month"
              terms={pro ? sentences(pro.body).slice(1).join(" ") : undefined}
              features={pro ? [sentences(pro.body)[0], ui.comingSoonTerms] : []}
              action={comingSoon}
            />
            <PlanCard
              name="Studio"
              billing="month"
              price="$19"
              period="a month"
              terms={studio ? sentences(studio.body)[0] : undefined}
              features={[ui.comingSoonTerms]}
              action={comingSoon}
            />
            <PlanCard
              name="Pro"
              billing="year"
              price="$7"
              period="a month"
              terms={proYear ? sentences(proYear.body)[0] : undefined}
              features={[ui.comingSoonTerms]}
              action={comingSoon}
            />
            <PlanCard
              name="Studio"
              billing="year"
              price="$14"
              period="a month"
              terms={studioYear ? sentences(studioYear.body)[0] : undefined}
              features={[ui.comingSoonTerms]}
              action={comingSoon}
            />
          </Plans>
        </Section>
      );
    }
    if (section.id === "comparison" && section.table) {
      const table = section.table;
      return (
        <Section id={section.id} title={section.title} lead={section.body}>
          <div className="ss-scroll">
            <table className="ss-table">
              <caption>{table.caption}</caption>
              <thead>
                <tr>
                  {(table.columns ?? []).map((column) => (
                    <th key={column} scope="col">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(table.rows ?? []).map((row) => (
                  <tr key={row.cells[0]}>
                    {row.cells.map((cell, index) =>
                      index === 0 ? <th key={cell} scope="row">{cell}</th> : <td key={index}>{cell}</td>,
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      );
    }
    if (section.id === "faq") {
      return (
        <Section id={section.id} title={section.title} lead={section.body}>
          <Faq items={content.faq ?? []} />
        </Section>
      );
    }
    return null;
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-pricing">
        <div className="ss-container">
          <header className="page-title">
            <h1>{content.h1}</h1>
            <p className="page-title-lede">{inline(content.heroText ?? "")}</p>
          </header>
          {sections.map(renderSection)}
          <div className="legal-end">
            <a className="ss-primary ss-cta" href="/">{ui.freeCta}</a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
