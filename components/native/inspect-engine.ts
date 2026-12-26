// The inspect-image engine: reads what an image still carries — a visible
// generator's mark in a corner, provenance metadata, and the pixel watermark
// layer that no browser can verify. Pure client logic; the tool component owns
// the DOM and the words.
import { CORNERS, scanCorner, describeType, type Mark } from "./imaging";

export type InspectRow = { layer: string; status: string; note: string };

export type InspectReport = {
  report: InspectRow[];
  layers: string[];
  detector_url: string;
};

export type InspectErrorKind = "not-an-image" | "decode";

export class InspectError extends Error {
  kind: InspectErrorKind;
  constructor(kind: InspectErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = "InspectError";
  }
}

/** Google's own checker, named in the tool spec's output contract. */
export const DETECTOR_URL = "https://synthid.com/";

function latin1(bytes: Uint8Array): string {
  let out = "";
  const STEP = 8192;
  for (let i = 0; i < bytes.length; i += STEP) {
    out += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + STEP)));
  }
  return out;
}

function readMetadata(bytes: Uint8Array): string[] {
  const found = new Set<string>();
  const text = latin1(bytes);
  if (text.includes("Exif")) found.add("EXIF");
  if (text.includes("x:xmpmeta") || text.includes("<xmp")) found.add("XMP");
  if (text.includes("JUMB") || text.includes("c2pa") || text.includes("caBX")) found.add("C2PA");
  return [...found];
}

export async function inspectImage(file: File): Promise<InspectReport> {
  if (!/^image\//.test(file.type)) {
    throw new InspectError("not-an-image", `${describeType(file.type)} is not an image — the inspector reads PNG, JPEG, WebP and GIF files.`);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const tags = readMetadata(bytes);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new InspectError("decode", "This file could not be decoded as an image. It may be corrupted or mislabelled.");
  }
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new InspectError("decode", "This browser could not open a drawing surface for the image.");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const image = ctx.getImageData(0, 0, width, height);
  const found: Mark[] = [];
  for (const corner of CORNERS) {
    const mark = scanCorner(image, width, height, corner);
    if (mark) found.push(mark);
  }

  const cornerRow: InspectRow = {
    layer: "Corner mark",
    status: found.length ? "marked" : "clean",
    note: found.length
      ? `Checked all four corners for a generator's visible mark \u2014 found in the ${found.map((m) => m.corner).join(" and ")} corner${found.length > 1 ? "s" : ""}.`
      : "Checked the bottom-right, bottom-left, top-right and top-left corners for a generator's visible mark; none found.",
  };

  const metaRow: InspectRow = {
    layer: "Provenance metadata",
    status: tags.length ? "present" : "none",
    note: tags.length
      ? `The file still carries ${tags.join(", ")} provenance tags \u2014 a record of where it came from.`
      : "No EXIF, XMP or C2PA provenance tags ride in this file.",
  };

  const synthidRow: InspectRow = {
    layer: "SynthID pixel watermark",
    status: "unverifiable",
    note: "Pixel-level SynthID cannot be verified in a browser. Google's own SynthID Detector is made for that check.",
  };

  return {
    report: [cornerRow, metaRow, synthidRow],
    layers: ["corner", "metadata", "synthid"],
    detector_url: DETECTOR_URL,
  };
}
