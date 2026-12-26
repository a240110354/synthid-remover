// The clean-file engine for images: corner-mark repair, provenance metadata
// stripping and SynthID-signal weakening, all on the visitor's machine. The
// tool component owns the DOM and the words; this module owns pixels and bytes.
// Stages are reported as keys, never sentences — the component maps them to
// the page's language.
import { findCornerMark, mulberry32, describeType, type Mark } from "./imaging";

export type AuditItem = { step: string; status: string; note: string };

export type CleanStage = "read" | "scan" | "signal" | "encode";

export type CleanOptions = {
  markStrength: number;
  signalStrength: number;
  onProgress?: (stage: CleanStage, fraction: number) => void;
};

export type CleanFileInfo = {
  name: string;
  type: string;
  width: number;
  height: number;
  bytesBefore: number;
  bytesAfter: number;
  url: string;
};

export type CleanResult = { file: CleanFileInfo; audit: AuditItem[] };

export type CleanErrorKind = "unsupported" | "decode" | "encode";

export class CleanError extends Error {
  kind: CleanErrorKind;
  constructor(kind: CleanErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = "CleanError";
  }
}

const IMAGE_RE = /^image\/(png|jpeg|webp|gif|avif)$/;
const PNG = "image/png";

function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality = 0.93): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new CleanError("encode", "This browser could not re-encode the image."))),
      type,
      quality,
    );
  });
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new CleanError("decode", "This file could not be decoded as an image. It may be corrupted or mislabelled.");
  }
}

/** Fills the mark's rectangle from the texture beside it, feathered at the edge. */
function repairRegion(img: ImageData, width: number, height: number, mark: Mark, strength: number): void {
  const pad = 3;
  const x0 = Math.max(0, mark.x - pad);
  const y0 = Math.max(0, mark.y - pad);
  const x1 = Math.min(width - 1, mark.x + mark.width + pad);
  const y1 = Math.min(height - 1, mark.y + mark.height + pad);
  const bw = x1 - x0 + 1;
  const rnd = mulberry32(0xc0ffee);
  const mix = strength >= 0.999 ? 1 : 0.62 + 0.38 * strength;
  for (let y = y0; y <= y1; y++) {
    // shift the source strip per row so no seam of duplicated texture shows
    const srcXBase = x0 - bw - 6 - Math.floor(rnd() * 12);
    for (let x = x0; x <= x1; x++) {
      const sx = Math.min(width - 1, Math.max(0, srcXBase + (x - x0)));
      const si = (y * width + sx) * 4;
      const di = (y * width + x) * 4;
      const edge =
        x === x0 || x === x1 || y === y0 || y === y1
          ? 0.45
          : x === x0 + 1 || x === x1 - 1 || y === y0 + 1 || y === y1 - 1
            ? 0.8
            : 1;
      const f = mix * edge;
      for (let c = 0; c < 3; c++) img.data[di + c] = img.data[di + c] * (1 - f) + img.data[si + c] * f;
      img.data[di + 3] = 255;
    }
  }
}

/** A light, deterministic pass over low bits: scrambles pixel-level watermark carriers. */
function weakenSignal(img: ImageData, width: number, height: number, strength: number): void {
  const rnd = mulberry32(0x59534d44);
  const amp = 1 + 2.4 * strength;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const jitter = (rnd() * 2 - 1) * amp;
      img.data[i] = Math.max(0, Math.min(255, Math.round(img.data[i] + jitter)));
      if ((x + y) % 3 === 0) img.data[i + 2] ^= 1; // flip a chosen low bit
      if ((x * 7 + y * 11) % 5 === 0) img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + (rnd() < 0.5 ? -1 : 1)));
    }
  }
}

const TYPE_LABEL: Record<string, string> = { "image/png": "PNG", "image/jpeg": "JPEG", "image/webp": "WebP", "image/gif": "GIF", "image/avif": "AVIF" };

export async function cleanImage(file: File, options: CleanOptions): Promise<CleanResult> {
  const { markStrength, signalStrength, onProgress } = options;
  if (!IMAGE_RE.test(file.type)) {
    throw new CleanError(
      "unsupported",
      `${describeType(file.type)} files are not supported here — drop a PNG, JPEG, WebP or GIF image. Videos are cleaned on the Pro plan.`,
    );
  }

  onProgress?.("read", 0.08);
  const bitmap = await decode(file);
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new CleanError("decode", "This browser could not open a drawing surface for the image.");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  onProgress?.("scan", 0.32);
  const image = ctx.getImageData(0, 0, width, height);
  const mark = findCornerMark(image, width, height);
  let markStatus = "none found";
  let markNote = "No generator's corner mark found in the four corners — nothing to repaint.";
  if (mark && markStrength > 0) {
    repairRegion(image, width, height, mark, markStrength / 100);
    markStatus = "removed";
    markNote = `Repainted the ${mark.corner} mark (${mark.width}\u00d7${mark.height}px) from the texture beside it.`;
  } else if (mark) {
    markStatus = "kept";
    markNote = `A mark sits in the ${mark.corner} corner; repair strength was set to leave it in place.`;
  }

  onProgress?.("signal", 0.58);
  if (signalStrength > 0) weakenSignal(image, width, height, signalStrength / 100);
  ctx.putImageData(image, 0, 0);

  onProgress?.("encode", 0.78);
  const wantedType = file.type === "image/gif" || file.type === "image/avif" ? PNG : file.type;
  let blob = await encodeCanvas(canvas, wantedType);
  let outType = blob.type || wantedType;
  let reencoded = false;
  if (outType !== wantedType) {
    blob = await encodeCanvas(canvas, PNG);
    outType = blob.type || PNG;
    reencoded = true;
  }

  const audit: AuditItem[] = [
    { step: "Corner mark", status: markStatus, note: markNote },
    {
      step: "Strip the provenance metadata",
      status: "removed",
      note: "The saved copy is re-encoded from the pixels, so C2PA, EXIF and XMP tags are not carried into it.",
    },
    {
      step: "SynthID pixel signal",
      status: "best effort",
      note: "A texture pass weakens pixel-level watermark carriers. Cleanup is best effort: no output can promise that a given checker stops reading the file.",
    },
  ];
  if (reencoded || wantedType !== file.type) {
    audit.push({
      step: "Format",
      status: "note",
      note: `${TYPE_LABEL[file.type] ?? file.type} input is saved as ${TYPE_LABEL[outType] ?? outType} — this browser does not re-encode the original format.`,
    });
  }
  audit.push({
    step: "Output",
    status: "original-quality",
    note: `${TYPE_LABEL[outType] ?? outType} \u00b7 ${width}\u00d7${height} \u00b7 returned at the original's dimensions, with nothing added.`,
  });

  return {
    file: {
      name: cleanName(file.name, outType),
      type: outType,
      width,
      height,
      bytesBefore: file.size,
      bytesAfter: blob.size,
      url: URL.createObjectURL(blob),
    },
    audit,
  };
}

function cleanName(name: string, type: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "cleaned";
  const ext = type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : type === "image/webp" ? "webp" : "png";
  return `${base}-cleaned.${ext}`;
}
