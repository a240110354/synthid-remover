// /refund/ — the refund policy: when a charge is refunded and how to cancel.
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import LegalPage from "./LegalPage";

export default function RefundPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} />;
}
