// The contact form: the page's own instrument. Two fields — the address to
// reply to and the message — and one status line that says plainly what
// happened. Every word the visitor reads comes from ui-strings by key; the
// endpoint is this site's own Worker, which stores the message in D1.
"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type SendState = "idle" | "working" | "done" | "error" | "unavailable";

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactForm({ ui }: { ui: UiStrings }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const [problem, setProblem] = useState("");

  const ready = EMAIL_SHAPE.test(email.trim()) && message.trim().length > 0;
  const busy = state === "working";

  function answer(next: SendState, note = "") {
    setState(next);
    setProblem(note);
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!message.trim()) {
      answer("error", ui.messageRequired);
      return;
    }
    if (!EMAIL_SHAPE.test(email.trim())) {
      answer("error", ui.emailShape);
      return;
    }
    setState("working");
    setProblem("");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The stored copy follows the contract's text pipeline: trimmed,
        // whitespace collapsed, and length-checked at the endpoint.
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim().replace(/\s+/g, " "),
        }),
      });
      const data = (await res.json()) as { stored?: boolean; error?: string };
      if (res.ok && data.stored === true) {
        answer("done");
        return;
      }
      answer(data.error === "storage_unavailable" ? "unavailable" : "error");
    } catch {
      answer("error");
    }
  }

  const status =
    state === "done"
      ? ui.storedLabel
      : state === "unavailable"
        ? ui.unavailableLabel
        : state === "error"
          ? problem || ui.sendFailedLabel
          : "";

  return (
    <form className="ss-contact" data-shipsite-contact="" aria-label={ui.formAria} onSubmit={send} noValidate>
      <p className="ss-field">
        <label htmlFor="contact-email">{ui.emailLabel}</label>
        <input
          id="contact-email"
          className="ss-field-input"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </p>
      <p className="ss-field">
        <label htmlFor="contact-message">{ui.messageLabel}</label>
        <textarea
          id="contact-message"
          className="ss-field-input"
          name="message"
          rows={6}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </p>
      <div className="ss-contact-foot">
        <button
          type="submit"
          className="ss-primary"
          aria-disabled={ready ? undefined : "true"}
          aria-busy={busy || undefined}
        >
          {busy ? ui.sendingLabel : ui.sendLabel}
        </button>
        <p className="ss-contact-status" data-shipsite-status="" role="status" aria-live="polite">
          {status}
        </p>
      </div>
    </form>
  );
}
