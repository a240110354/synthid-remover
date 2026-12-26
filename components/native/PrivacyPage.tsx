// /privacy/ — the privacy policy: what the site keeps, what it never receives.
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import LegalPage from "./LegalPage";

export default function PrivacyPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} />;
}
