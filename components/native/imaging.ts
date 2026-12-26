// Shared pixel analysis for both tools: corner-mark detection and the small
// helpers the clean and inspect engines use. Everything here runs on the
// visitor's machine, on a copy of their own file; nothing touches the network.

export type CornerName = "bottom-right" | "bottom-left" | "top-right" | "top-left";

export const CORNERS: readonly CornerName[] = ["bottom-right", "bottom-left", "top-right", "top-left"];

export type Mark = {
  corner: CornerName;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Rough salience, 0..1: how much a solid badge this patch looks like. */
  score: number;
};

/**
 * A compact, high-contrast patch inside one corner region: the shape a
 * generator's visible badge takes. Scenery (a gradient sky, a dark hill) does
 * not qualify — the patch has to be small, solid and clearly unlike its
 * neighbourhood.
 */
export function scanCorner(img: ImageData, width: number, height: number, corner: CornerName): Mark | null {
  const rw = Math.min(width, Math.max(28, Math.round(width * 0.34)));
  const rh = Math.min(height, Math.max(28, Math.round(height * 0.24)));
  const x0 = corner.endsWith("right") ? width - rw : 0;
  const y0 = corner.startsWith("bottom") ? height - rh : 0;

  let sumL = 0, sumR = 0, sumG = 0, sumB = 0;
  const lum = new Float32Array(rw * rh);
  for (let ry = 0; ry < rh; ry++) {
    for (let rx = 0; rx < rw; rx++) {
      const i = ((y0 + ry) * width + (x0 + rx)) * 4;
      const r = img.data[i], g = img.data[i + 1], b = img.data[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      lum[ry * rw + rx] = l;
      sumL += l; sumR += r; sumG += g; sumB += b;
    }
  }
  const n = rw * rh;
  const meanL = sumL / n, meanR = sumR / n, meanG = sumG / n, meanB = sumB / n;

  let minX = rw, minY = rh, maxX = -1, maxY = -1, count = 0;
  for (let ry = 0; ry < rh; ry++) {
    for (let rx = 0; rx < rw; rx++) {
      const i = ((y0 + ry) * width + (x0 + rx)) * 4;
      const dl = Math.abs(lum[ry * rw + rx] - meanL);
      const dc =
        Math.abs(img.data[i] - meanR) +
        Math.abs(img.data[i + 1] - meanG) +
        Math.abs(img.data[i + 2] - meanB);
      if (dl > 34 || dc > 120) {
        count++;
        if (rx < minX) minX = rx;
        if (rx > maxX) maxX = rx;
        if (ry < minY) minY = ry;
        if (ry > maxY) maxY = ry;
      }
    }
  }
  if (maxX < 0) return null;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  if (bw < 10 || bh < 10 || bw > rw * 0.94 || bh > rh * 0.94) return null;
  if (count < n * 0.005 || count > n * 0.45) return null;
  const fill = count / (bw * bh);
  if (fill < 0.2) return null;
  return { corner, x: x0 + minX, y: y0 + minY, width: bw, height: bh, score: fill * Math.min(1, count / 300) };
}

/** The strongest mark across the four corners, or null when no corner carries one. */
export function findCornerMark(img: ImageData, width: number, height: number): Mark | null {
  let best: Mark | null = null;
  for (const corner of CORNERS) {
    const mark = scanCorner(img, width, height, corner);
    if (mark && (!best || mark.score > best.score)) best = mark;
  }
  return best;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "A CSV file", "A video", … for messages that name what was dropped. */
export function describeType(type: string): string {
  if (!type) return "This file";
  const known: Record<string, string> = {
    "text/csv": "A CSV file",
    "text/plain": "A text file",
    "application/pdf": "A PDF",
    "application/json": "A JSON file",
    "video/mp4": "A video",
    "video/quicktime": "A video",
    "video/webm": "A video",
    "audio/mpeg": "An audio file",
    "audio/wav": "An audio file",
  };
  if (known[type]) return known[type];
  const subtype = type.split("/")[1] ?? "";
  return subtype ? `A ${subtype.toUpperCase()} file` : "This file";
}
