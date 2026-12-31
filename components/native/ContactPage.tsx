// /contact/ — the way to reach the site's owner. The form sits where the eye
// lands, directly under the page's one line of introduction; the sections
// about what to write and what stays out of scope follow in content order.
import { Cards, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import ContactForm from "./ContactForm";

type ItemLike = { title: string; body: string };
type SectionLike = { id?: string; title?: string; body?: string; items?: ItemLike[] };

export default function ContactPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as SectionLike[];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-contact">
        <div className="ss-container">
          {/* The kit's container-page composition (frame.css): a page head the
              container rule recognises, and its kit sections in a data-section
              group, so a nested .ss-lines section keeps one gutter, not two. */}
          <header className="page-title ss-page-head">
            <h1>{content.h1}</h1>
            <p className="page-title-lede">{inline(content.heroText ?? "")}</p>
          </header>

          <section className="contact-block" aria-labelledby="contact-form-title">
            <h2 id="contact-form-title">{ui.contactFormTitle}</h2>
            <ContactForm ui={ui} />
          </section>

          <div data-section>
            {sections.map((section) => (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                {section.items?.length ? (
                  <Cards>
                    {section.items.map((item) => (
                      <article key={item.title} className="ss-card">
                        <h3>{item.title}</h3>
                        <p>{inline(item.body)}</p>
                      </article>
                    ))}
                  </Cards>
                ) : null}
              </Section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
