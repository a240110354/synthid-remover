// /cookies/ — the cookies the site sets and how to clear them.
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import LegalPage from "./LegalPage";

export default function CookiesPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} />;
}
