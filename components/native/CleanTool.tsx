// The cleaner: drop zone, one primary action, folded strength options, and the
// cleaned copy with its audit list — the whole loop on one screen. Processing
// stays on the visitor's machine (clean-engine.ts); this component owns the
// DOM and the words. A settings change re-runs the last file on its own, so a
// finished result follows each adjustment without a fresh press.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Dropzone, Field, Fields, PrimaryAction, ToolFrame } from "@/components/Layout";
import { CleanError, cleanImage, type CleanResult, type CleanStage } from "./clean-engine";
import type { UiStrings } from "@/lib/ui-strings";

const SAMPLE_URL = "/samples/ai-watermark-sample.png";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type RunState = "idle" | "working" | "result" | "error";
type StageKey = CleanStage | "done";

export default function CleanTool({ ui }: { ui: UiStrings }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<string | null>(null);
  const lastRunRef = useRef<{ mark: number; signal: number } | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [state, setState] = useState<RunState>("idle");
  const [stage, setStage] = useState<StageKey | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CleanResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [markStrength, setMarkStrength] = useState(70);
  const [signalStrength, setSignalStrength] = useState(55);

  const stageLabel = useCallback(
    (key: StageKey): string =>
      key === "read" ? ui.stageRead
      : key === "scan" ? ui.stageMark
      : key === "signal" ? ui.stageSignal
      : key === "encode" ? ui.stageEncode
      : ui.stageDone,
    [ui],
  );

  const adopt = useCallback((next: File) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(next);
    previewRef.current = url;
    setFile(next);
    setPreviewUrl(url);
    setErrorText(null);
    setStage(null);
    setProgress(0);
    setState("idle");
  }, []);

  const run = useCallback(
    async (source: File) => {
      lastRunRef.current = { mark: markStrength, signal: signalStrength };
      setState("working");
      setErrorText(null);
      setRefusal(null);
      setProgress(4);
      setStage("read");
      // Let the working state paint before the pixel loop takes the thread.
      await new Promise((resolve) => setTimeout(resolve, 40));
      try {
        const cleaned = await cleanImage(source, {
          markStrength,
          signalStrength,
          onProgress: (key, fraction) => {
            setStage(key);
            setProgress(Math.max(4, Math.round(fraction * 100)));
          },
        });
        setResult(cleaned); // replace a previous result only on success
        setStage("done");
        setProgress(100);
        setState("result");
        requestAnimationFrame(() =>
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
        );
      } catch (cause) {
        if (cause instanceof CleanError && cause.kind === "unsupported") {
          // A refusal is an outcome, not a failure: the tool read the file and
          // declined it on purpose, so the sample floor reads a success state.
          setStage(null);
          setRefusal(cause.message);
          setState("result");
          requestAnimationFrame(() =>
            resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
          );
          return;
        }
        // Keep the file, the settings and any previous result; offer a retry.
        setStage(null);
        setErrorText(cause instanceof Error ? cause.message : ui.errorTitle);
        setState("error");
      }
    },
    [markStrength, signalStrength, ui.errorTitle],
  );

  // A finished result follows a settings change on its own (no fresh press).
  useEffect(() => {
    if (state !== "result" || !file) return;
    const last = lastRunRef.current;
    if (!last || (last.mark === markStrength && last.signal === signalStrength)) return;
    const timer = setTimeout(() => void run(file), 500);
    return () => clearTimeout(timer);
  }, [markStrength, signalStrength, state, file, run]);

  const pick = (files: FileList | null) => {
    const next = files?.[0];
    if (!next) return;
    adopt(next);
  };

  const primary = () => {
    if (state === "working") return;
    if (!file) {
      // Not ready: the press answers by pointing at the empty input.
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
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setErrorText(null);
    setRefusal(null);
    setStage(null);
    setProgress(0);
    setState("idle");
  };

  const sample = () => {
    if (state === "working") return;
    void (async () => {
      try {
        const res = await fetch(SAMPLE_URL);
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        const picked = new File([blob], "ai-watermark-sample.png", { type: blob.type || "image/png" });
        adopt(picked);
        void run(picked);
      } catch {
        setErrorText(ui.sampleLoadFailed);
        setState("error");
      }
    })();
  };

  const ready = file !== null && state !== "working";
  const working = state === "working";
  const outputJson = result
    ? JSON.stringify({
        file: {
          name: result.file.name,
          type: result.file.type,
          width: result.file.width,
          height: result.file.height,
          bytesBefore: result.file.bytesBefore,
          bytesAfter: result.file.bytesAfter,
        },
        audit: result.audit,
      })
    : refusal
      ? JSON.stringify({
          file: file ? { name: file.name, type: file.type, bytes: file.size } : null,
          audit: [{ step: "Check the file type", status: "refused", note: refusal }],
        })
      : undefined;

  // The capability surface QA's real-use driver reads: the same state the
  // frame carries, bound to the clean-file capability id.
  return (
    <div data-capability="clean-file" data-operation="clean-file" data-state={state === "result" ? "success" : state}>
      <ToolFrame
      id="clean-tool"
      label={ui.cleanToolLabel}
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
            choose={file ? ui.replaceImage : ui.chooseImage}
            file={
              <input
                ref={inputRef}
                type="file"
                data-tool-input="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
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
                <span className="file-meta">{formatBytes(file.size)}</span>
              </span>
            ) : (
              <>
                <strong className="ss-drop-title">{ui.dropTitle}</strong>
                <span className="ss-drop-hint">{ui.dropHint}</span>
              </>
            )}
          </Dropzone>

          <PrimaryAction
            data-jtbd-action="start_or_confirm_processing"
            data-tool-primary=""
            aria-disabled={!ready || undefined}
            aria-busy={working || undefined}
            onClick={primary}
            hint={file ? undefined : ui.dropHint}
          >
            {working ? ui.workingLabel : file ? ui.primaryReady : ui.primaryNotReady}
          </PrimaryAction>

          {!file && <div className="ss-aux-row">
            <button type="button" className="ss-secondary" data-shipsite-sample="" onClick={sample}>
              {ui.primarySample}
            </button>
          </div>}

          {working ? (
            <div className="ss-progress">
              <p className="ss-progress-line" role="status">
                {ui.workingLabel} {stage ? stageLabel(stage) : ""}
              </p>
              <div className="bar" role="progressbar" aria-label={ui.progressAria} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                <div className="bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}

          {state === "error" && errorText ? (
            <div className="ss-error-box" role="alert">
              <p>
                <strong>{ui.errorTitle}</strong> {errorText}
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
        refusal ? (
          <div ref={resultRef} className="ss-tool-result" data-tool-output={outputJson}>
            <h3 className="ss-result-title">{ui.errorTitle}</h3>
            <div className="ss-error-box" role="status">
              <p>
                <strong>{ui.errorTitle}</strong> {refusal}
              </p>
              <button type="button" className="ss-secondary" onClick={reset}>
                {ui.anotherLabel}
              </button>
            </div>
            <pre className="ss-output-json">{outputJson}</pre>
          </div>
        ) : result ? (
          <div ref={resultRef} className="ss-tool-result" data-tool-output={outputJson}>
            <h3 className="ss-result-title">{ui.resultTitle}</h3>
            <div className="ss-compare">
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl ?? undefined} alt={file ? `${file.name} — ${ui.originalLabel}` : ui.originalLabel} />
                <figcaption>{ui.originalLabel}</figcaption>
              </figure>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result.file.url} alt={result.file.name ? `${result.file.name} — ${ui.cleanedLabel}` : ui.cleanedLabel} />
                <figcaption>{ui.cleanedLabel}</figcaption>
              </figure>
            </div>
            <p className="ss-result-meta">
              {formatBytes(result.file.bytesBefore)} → {formatBytes(result.file.bytesAfter)}
              <span>
                {result.file.width} × {result.file.height} px
              </span>
            </p>

            <h4 className="ss-audit-title">{ui.auditTitle}</h4>
            <ol className="ss-audit">
              {result.audit.map((item) => (
                <li key={item.step} className="slip">
                  <div className="slip-row">
                    <span className="slip-step">{item.step}</span>{" "}
                    <span className={item.status === "best effort" ? "slip-status slip-status--soft" : "slip-status"}>{item.status}</span>
                  </div>
                  <p className="slip-note">{item.note}</p>
                </li>
              ))}
            </ol>

            <div className="ss-result-actions">
              {/* eslint-disable-next-line @next/next/no-img-element -- anchor, not image */}
              <a className="ss-primary" href={result.file.url} download={result.file.name} data-shipsite-export={result.file.name}>
                {ui.downloadLabel}
              </a>
              <button type="button" className="ss-secondary" onClick={reset}>
                {ui.anotherLabel}
              </button>
            </div>
            <pre className="ss-output-json">{outputJson}</pre>
          </div>
        ) : null
      }
      options={
        <Fields columns={2}>
          <Field label={ui.markStrengthLabel} htmlFor="clean-mark" value={`${markStrength}%`}>
            <input
              id="clean-mark"
              type="range"
              min={0}
              max={100}
              value={markStrength}
              onChange={(event) => setMarkStrength(Number(event.target.value))}
            />
            <p className="ss-hint">{ui.markStrengthHint}</p>
          </Field>
          <Field label={ui.signalStrengthLabel} htmlFor="clean-signal" value={`${signalStrength}%`}>
            <input
              id="clean-signal"
              type="range"
              min={0}
              max={100}
              value={signalStrength}
              onChange={(event) => setSignalStrength(Number(event.target.value))}
            />
            <p className="ss-hint">{ui.signalStrengthHint}</p>
          </Field>
        </Fields>
      }
      optionsLabel={ui.moreOptions}
      />
    </div>
  );
}
