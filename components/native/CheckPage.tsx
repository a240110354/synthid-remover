// /check-for-synthid/ — the checker page: the same instrument preset to read a
// file, then the traces table with its sources, the five steps, the official
// verifiers, the worked example, why a check comes before a clean, the limits,
// and the closing action back to the tool. Sections render in content order.
import type { ReactNode } from "react";
import { Cards, Closing, Faq, HeroTool, Points, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { imageDerivatives } from "@/lib/images";
import InspectTool from "./InspectTool";
import SampleRunButton from "./SampleRunButton";

type ItemLike = { title: string; body: string };
type SectionLike = {
  id?: string;
  title?: string;
  body?: string;
  items?: ItemLike[];
  steps?: ItemLike[];
  table?: {
    caption?: string;
    columns?: string[];
    rows?: { cells: string[]; sourceUrl?: string }[];
    lastCheckedAt?: string;
  };
};

/** The worked example the plan ships as an interior export with the inspected corner region at bottom-right. */
const EXAMPLE_REPORT_SRC = "/images/example-report-file.png";

/** The red-pencil bracket the page draws over the sample's corner mark. */
function ReportFigure({ ui }: { ui: ReturnType<typeof uiStringsFor> }) {
  const derivatives = imageDerivatives(EXAMPLE_REPORT_SRC);
  return (
    <figure className="report-figure" data-shipsite-sample="">
      <div className="report-figure-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <picture>
          {derivatives?.sources.map((source) => (
            <source
              key={source.type}
              type={source.type}
              srcSet={source.srcSet}
              sizes="(min-width: 720px) 460px, 92vw"
            />
          ))}
          <img
            src={EXAMPLE_REPORT_SRC}
            alt="Sample export from the checker: an AI-generated interior photo with the corner region the report inspects marked at bottom-right"
            width={derivatives?.width ?? 1322}
            height={derivatives?.height ?? 1300}
            loading="lazy"
          />
        </picture>
        <svg className="report-bracket" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
          <path d="M66 6v46a14 14 0 0 1-14 14H6" fill="none" className="bracket-line" />
          <path d="M66 6h-10M66 6v10" fill="none" className="bracket-line" />
        </svg>
      </div>
      <figcaption>
        <span className="slip-status">{ui.sampleTag}</span> {ui.sampleCaption}
        <SampleRunButton label={ui.trySample} src="/samples/ai-watermark-sample.png" />
      </figcaption>
    </figure>
  );
}

/** One code-drawn figure per check step: the part of the file that step looks at. */
function StepFigure({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 120 76" width="120" height="76" aria-hidden="true" focusable="false">
      {index === 0 ? (
        <>
          {/* the image added to the checker, its corner region outlined */}
          <rect x="14" y="14" width="92" height="48" rx="4" className="fig-line" />
          <path d="M78 46v-12h12" className="bracket-line" />
          <path d="M40 44 60 30" className="fig-brush" />
        </>
      ) : null}
      {index === 1 ? (
        <>
          {/* the visible layer: the corner mark the bracket closes over */}
          <rect x="14" y="14" width="92" height="48" rx="4" className="fig-line" />
          <circle cx="86" cy="46" r="6" className="fig-mark" />
          <path d="M102 30v30a8 8 0 0 1-8 8H64" className="bracket-line" />
        </>
      ) : null}
      {index === 2 ? (
        <>
          {/* the metadata strip under the pixels: C2PA, EXIF, XMP fields */}
          <rect x="14" y="12" width="92" height="28" rx="4" className="fig-line" />
          <path d="M24 52h58M24 62h80" className="fig-dash" />
          <path d="M24 26h44" className="fig-flat" />
        </>
      ) : null}
      {index === 3 ? (
        <>
          {/* the pixel layer sent to the detector: the signal and its ghost */}
          <rect x="14" y="12" width="92" height="28" rx="4" className="fig-line" />
          <path d="M20 62c10 0 14-12 24-12s14 12 24 12 14-12 24-12" className="fig-wave" />
          <path d="M20 34c12 0 16-8 28-8" className="fig-wave-ghost" />
        </>
      ) : null}
      {index === 4 ? (
        <>
          {/* the dated record kept with the file */}
          <path d="M34 8h36l16 16v44a4 4 0 0 1-4 4H34a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" className="fig-line" />
          <path d="M70 8v16h16" className="fig-line" />
          <path d="M42 36h36M42 48h36M42 60h22" className="fig-dash" />
        </>
      ) : null}
    </svg>
  );
}

/** The five steps as rows: figure first, then the step's own words. */
function CheckStepRows({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="ss-steps">
      {steps.map((step, index) => (
        <li key={step.title} className="ss-step">
          <span className="ss-step-figure">
            <StepFigure index={index} />
          </span>
          <div className="ss-step-text">
            <h3>{step.title}</h3>
            <p>{inline(step.body)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function CheckPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as SectionLike[];
  const [primaryCta, secondaryCta] = content.ctas ?? [];
  const ctaRow: ReactNode = (
    <div className="ss-cta-row">
      {primaryCta ? (
        <a className="ss-primary ss-cta" href="#tool">{primaryCta.label}</a>
      ) : null}
      {secondaryCta ? (
        <a className="ss-secondary ss-cta" href={secondaryCta.href}>{secondaryCta.label}</a>
      ) : null}
    </div>
  );

  // Sections render in the order the content gives them. What a section
  // carries decides its presentation — its table, its steps or its items,
  // with cards for the two survey sections and the worked figure beside the
  // example report.
  const renderSection = (section: SectionLike): ReactNode => {
    if (section.table) {
      const table = section.table;
      return (
        <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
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
                    <th scope="row">{row.cells[0]}</th>
                    <td>{row.cells[1]}</td>
                    <td>
                      {row.cells[2]}
                      {row.sourceUrl ? (
                        <>
                          {" "}
                          <a className="ss-source" href={row.sourceUrl} rel="noopener noreferrer" target="_blank">
                            source
                          </a>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.lastCheckedAt ? (
            <p className="ss-table-note">
              Table last checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
            </p>
          ) : null}
        </Section>
      );
    }
    if (section.steps?.length) {
      return (
        <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
          <CheckStepRows steps={section.steps} />
        </Section>
      );
    }
    if (section.items?.length) {
      if (section.id === "official-tools" || section.id === "limits") {
        return (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            <Cards>
              {section.items.map((item) => (
                <article key={item.title} className="ss-card">
                  <h3>{item.title}</h3>
                  <p>{inline(item.body)}</p>
                </article>
              ))}
            </Cards>
          </Section>
        );
      }
      return (
        <Section
          key={section.id}
          id={section.id}
          title={section.title}
          lead={section.body}
          aside={section.id === "example-report" ? <ReportFigure ui={ui} /> : undefined}
        >
          <Points items={section.items.map((i) => ({ title: i.title, text: i.body }))} />
        </Section>
      );
    }
    return <Closing key={section.id} id={section.id} title={section.title} line={section.body} action={ctaRow} />;
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-check">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <InspectTool ui={ui} />
        </HeroTool>

        {sections.map(renderSection)}

        <Section id="faq" title={ui.faqTitle}>
          <Faq items={content.faq ?? []} />
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
