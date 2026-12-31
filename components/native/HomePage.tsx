// / — Synthid Remover's home: the cleaner is the first screen; its worked
// sample, the three-pass explainer, the honest boundaries, the closing action
// back to the tool and the FAQ follow in the approved order. The sections come
// from content.home.json in array order — the page never reorders them.
import type { ReactNode } from "react";
import { Closing, Faq, HeroTool, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import CleanTool from "./CleanTool";

type StepLike = { title: string; body: string };
type ItemLike = { title: string; body: string };
type SectionLike = {
  id?: string;
  title?: string;
  body?: string;
  items?: ItemLike[];
  steps?: StepLike[];
};

/** The four passes as step rows: a code-drawn cross-section of the layer each pass works on, then its outcome word. */
const STATUS = ["removed", "removed", "best effort", "itemized"];

function Figure({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 120 76" width="120" height="76" aria-hidden="true" focusable="false">
      {/* the pixel layer, the metadata strip and the watermark wave */}
      <rect x="6" y="10" width="108" height="36" rx="4" fill="none" className="fig-line" />
      <rect x="6" y="52" width="108" height="9" rx="2" fill="none" className="fig-dash" />
      {index === 0 ? (
        <>
          <rect x="88" y="30" width="20" height="11" rx="2" className="fig-mark" />
          <path d="M84 35h28" className="fig-brush" />
          <path d="M14 66q6-4 12 0t12 0t12 0t12 0t12 0t12 0" className="fig-wave" />
        </>
      ) : null}
      {index === 1 ? (
        <>
          <path d="M10 50l100 13M10 63l100-13" className="fig-brush" />
          <path d="M14 66q6-4 12 0t12 0t12 0t12 0t12 0t12 0" className="fig-wave" />
        </>
      ) : null}
      {index === 2 ? (
        <>
          <path d="M14 20q6-4 12 0t12 0t12 0t12 0t12 0t12 0t12 0" className="fig-wave-ghost" />
          <path d="M14 26h92" className="fig-flat" />
          <path d="M14 66q6-4 12 0t12 0t12 0t12 0t12 0t12 0" className="fig-wave" />
        </>
      ) : null}
      {index === 3 ? (
        <>
          <path d="M16 58l6 6l10-12" className="fig-tick" />
          <path d="M42 62h20M70 62h14" className="fig-line" />
          <path d="M16 24l6 6l10-12" className="fig-tick" />
          <path d="M42 28h20M70 28h14" className="fig-line" />
          <path d="M14 66q6-4 12 0t12 0t12 0t12 0t12 0t12 0" className="fig-wave" />
        </>
      ) : null}
    </svg>
  );
}

function StepRows({ steps }: { steps: StepLike[] }) {
  return (
    <ol className="ss-steps">
      {steps.map((step, index) => (
        <li key={step.title} className="ss-step">
          <span className="ss-step-figure">
            <Figure index={index} />
          </span>
          <div className="ss-step-text">
            <h3>{step.title}</h3>
            <p>{inline(step.body)}</p>
            {STATUS[index] ? (
              <span className={index === 2 ? "slip-status slip-status--soft" : "slip-status"}>{STATUS[index]}</span>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function HomePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as SectionLike[];
  const [primaryCta, secondaryCta] = content.ctas ?? [];
  const ctaRow: ReactNode = (
    <div className="ss-cta-row">
      {secondaryCta ? (
        <a className="ss-secondary ss-cta" href={secondaryCta.href}>{secondaryCta.label}</a>
      ) : null}
    </div>
  );

  // Sections render in the order the content gives them: a section with steps
  // draws the four passes, one with items lays out as cards, a plain section
  // is the closing band back at the tool.
  const renderSection = (section: SectionLike): ReactNode => {
    if (section.steps?.length) {
      return (
        <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
          <StepRows steps={section.steps} />
        </Section>
      );
    }
    if (section.items?.length) {
      // The honest-boundaries items are a fixed limit/meaning pair: a table
      // gives the section its visual anchor and keeps every fact and link.
      return (
        <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
          <div className="ss-grid"><div className="ss-scroll">
            <table className="ss-table">
              <thead>
                <tr>
                  <th scope="col">Limit</th>
                  <th scope="col">What it means</th>
                </tr>
              </thead>
              <tbody>
                {section.items.map((item) => (
                  <tr key={item.title}>
                    <th scope="row">{item.title}</th>
                    <td>{inline(item.body)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </Section>
      );
    }
    return <Closing key={section.id} id={section.id} title={section.title} line={section.body} action={ctaRow} />;
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-home">
        <HeroTool id="tool" title={content.h1} intro={<div><div className="ss-head"><p className="ss-lead">{inline(content.heroText)}</p></div></div>}>
          <CleanTool ui={ui} />
        </HeroTool>

        {sections.map(renderSection)}

        <Section id="faq" title={ui.faqTitle}>
          <Faq items={content.faq ?? []} />
        </Section>

        <Closing
          title="Ready to clean your image?"
          action={<a className="ss-primary ss-cta" href="#tool">{primaryCta?.label ?? ui.chooseImage}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
