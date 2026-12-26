// The legal pages (privacy, terms, cookies, refund): the policy the visitor
// came for, set as a calm reading column — sections in the order the content
// gives them — and the way back to the tool at the end.
import { Points, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type ItemLike = { title?: string; body?: string };
type SectionLike = { id?: string; title?: string; body?: string; items?: ItemLike[] };

export default function LegalPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as SectionLike[];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-legal">
        <div className="ss-container">
          <header className="page-title">
            <h1>{content.h1}</h1>
            <p className="page-title-lede">{inline(content.heroText ?? "")}</p>
          </header>
          {sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
              {section.items?.length ? (
                <Points
                  items={section.items.map((item) => ({ title: item.title ?? "", text: item.body ?? "" }))}
                />
              ) : null}
            </Section>
          ))}
          <div className="legal-end">
            <a className="ss-primary ss-cta" href="/">{ui.freeCta}</a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
