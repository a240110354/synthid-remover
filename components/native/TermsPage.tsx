// /terms/ — the terms of use for the browser tool and its paid plans.
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import LegalPage from "./LegalPage";

export default function TermsPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} />;
}
