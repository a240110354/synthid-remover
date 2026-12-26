// "Try the sample" under the page's worked example: it fetches the exact
// sample file this page shows, hands it to the checker on the page, and lets
// the tool run it in its own result area — nothing separate, nothing fake.
"use client";

import { useState } from "react";

export default function SampleRunButton({ label, src }: { label: string; src: string }) {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      className="ss-secondary ss-sample-run"
      data-shipsite-sample=""
      aria-busy={busy || undefined}
      onClick={() => {
        if (busy) return;
        setBusy(true);
        void (async () => {
          try {
            const res = await fetch(src);
            if (!res.ok) throw new Error(String(res.status));
            const blob = await res.blob();
            const file = new File([blob], "ai-watermark-sample.png", { type: blob.type || "image/png" });
            document.getElementById("tool")?.scrollIntoView({ behavior: "smooth", block: "start" });
            window.dispatchEvent(
              new CustomEvent("synthid:sample", { detail: { operation: "inspect-image", file } }),
            );
          } catch {
            // The checker on the page stays usable; the visitor can pick a file by hand.
          } finally {
            setBusy(false);
          }
        })();
      }}
    >
      {label}
    </button>
  );
}
