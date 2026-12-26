// The checker: the same instrument preset to read a file — drop zone, one
// primary action, and the trace report with its three layers and the official
// detector beside them. Reading stays on the visitor's machine
// (inspect-engine.ts); this component owns the DOM and the words. The worked
// sample on the page reaches this tool through the "synthid:sample" event.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Dropzone, PrimaryAction, ToolFrame } from "@/components/Layout";
import { InspectError, inspectImage, type InspectReport } from "./inspect-engine";
import type { UiStrings } from "@/lib/ui-strings";

type RunState = "idle" | "working" | "result" | "error";

const STATUS_TONE: Record<string, string> = {
  marked: "bad",
  present: "bad",
  clean: "ok",
  none: "ok",
  unverifiable: "warn",
};

export default function InspectTool({ ui }: { ui: UiStrings }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<RunState>("idle");
  const [report, setReport] = useState<InspectReport | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  const adopt = useCallback((next: File) => {
    setFile(next);
    setErrorText(null);
    setState("idle");
  }, []);

  const run = useCallback(
    async (source: File) => {
      setState("working");
      setErrorText(null);
      await new Promise((resolve) => setTimeout(resolve, 40));
      try {
        const read = await inspectImage(source);
        setReport(read); // replace a previous report only on success
        setState("result");
      } catch (cause) {
        setReport(null);
        setErrorText(cause instanceof Error ? cause.message : ui.inspectErrorTitle);
        setState("error");
      }
    },
    [ui.inspectErrorTitle],
  );

  // The page's worked sample loads itself into this tool and runs.
  useEffect(() => {
    const onSample = (event: Event) => {
      const detail = (event as CustomEvent<{ operation?: string; file?: unknown }>).detail;
      if (!detail || detail.operation !== "inspect-image") return;
      if (!(detail.file instanceof File)) return;
      adopt(detail.file);
      void run(detail.file);
    };
    window.addEventListener("synthid:sample", onSample as EventListener);
    return () => window.removeEventListener("synthid:sample", onSample as EventListener);
  }, [adopt, run]);

  const pick = (files: FileList | null) => {
    const next = files?.[0];
    if (!next) return;
    adopt(next);
  };

  const primary = () => {
    if (state === "working") return;
    if (!file) {
      inputRef.current?.focus();
      inputRef.current?.click();
      return;
    }
    void run(file);
  };

  const retry = () => {
    if (file) void run(file);
  };

  const reset = () => {
    setFile(null);
    setReport(null);
    setErrorText(null);
    setState("idle");
  };

  const ready = file !== null && state !== "working";
  const working = state === "working";
  const outputJson = report ? JSON.stringify(report) : undefined;

  return (
    <ToolFrame
      id="inspect-tool"
      label={ui.inspectToolLabel}
      state={state}
      error={errorText ?? undefined}
      input={
        <div
          className="ss-tool-input"
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            pick(event.dataTransfer?.files ?? null);
          }}
        >
          <Dropzone
            over={over}
            choose={file ? ui.inspectReplace : ui.inspectChoose}
            file={
              <input
                ref={inputRef}
                type="file"
                data-tool-input="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="ss-file-input"
                onChange={(event) => {
                  pick(event.target.files);
                  event.target.value = "";
                }}
              />
            }
          >
            {file ? (
              <span className="file-chip">
                <span className="file-name">{file.name}</span>
              </span>
            ) : (
              <>
                <strong className="ss-drop-title">{ui.inspectDropTitle}</strong>
                <span className="ss-drop-hint">{ui.inspectDropHint}</span>
              </>
            )}
          </Dropzone>

          <PrimaryAction
            data-tool-primary=""
            aria-disabled={!ready || undefined}
            aria-busy={working || undefined}
            onClick={primary}
            hint={file ? undefined : ui.inspectDropHint}
          >
            {working ? ui.inspectWorking : file ? ui.inspectPrimaryReady : ui.inspectPrimaryNotReady}
          </PrimaryAction>

          {working ? (
            <p className="ss-progress-line" role="status">
              {ui.inspectWorking}
            </p>
          ) : null}

          {state === "error" && errorText ? (
            <div className="ss-error-box" role="alert">
              <p>
                <strong>{ui.inspectErrorTitle}</strong> {errorText}
              </p>
              {file ? (
                <button type="button" className="ss-secondary" onClick={retry}>
                  {ui.retry}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      }
      result={
        report ? (
          <div className="ss-tool-result" data-tool-output={outputJson}>
            <h3 className="ss-result-title">{ui.reportTitle}</h3>
            <table className="ss-report">
              <tbody>
                {report.report.map((row) => (
                  <tr key={row.layer}>
                    <th scope="row">{row.layer}</th>
                    <td>
                      <span className={`ss-badge ss-badge--${STATUS_TONE[row.status] ?? "warn"}`}>{row.status}</span>
                    </td>
                    <td className="ss-report-note">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="slip-note ss-detector-note">
              {ui.detectorLead}{" "}
              <a href={report.detector_url} target="_blank" rel="noopener noreferrer">
                {ui.detectorLink}
              </a>
            </p>
            <div className="ss-result-actions">
              <button type="button" className="ss-secondary" onClick={reset}>
                {ui.inspectAnother}
              </button>
            </div>
          </div>
        ) : null
      }
    />
  );
}
