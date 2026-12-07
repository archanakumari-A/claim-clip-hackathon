export type Frame = { image: Blob; side: string; sharpness: number; brightness: number; hash: string; closeup?: boolean };
export function frameQuality(image: ImageData): { sharpness: number; brightness: number; glare: number; hash: string } {
  const { data, width: w, height: h } = image;
  const lum = new Float32Array(w * h); let brightness = 0, blown = 0;
  for (let i = 0; i < lum.length; i++) { lum[i] = data[i * 4] * .299 + data[i * 4 + 1] * .587 + data[i * 4 + 2] * .114; brightness += lum[i]; if (lum[i] > 245) blown++; }
  let sum = 0, squares = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; const l = 4 * lum[i] - lum[i - 1] - lum[i + 1] - lum[i - w] - lum[i + w]; sum += l; squares += l * l; n++; }
  const avg = brightness / lum.length; const cells: number[] = [];
  // Average each cell rather than sampling a single pixel. This 8×8 perceptual
  // average hash is deliberately simpler than the upstream DCT pHash.
  for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
    let sum = 0, count = 0;
    for (let y = Math.floor(cy * h / 8); y < Math.floor((cy + 1) * h / 8); y++) for (let x = Math.floor(cx * w / 8); x < Math.floor((cx + 1) * w / 8); x++) { sum += lum[y * w + x]; count++; }
    cells.push(count ? sum / count : 0);
  }
  const mean = cells.reduce((sum, value) => sum + value, 0) / cells.length;
  const hash = cells.map(value => value >= mean ? "1" : "0").join("");
  return { sharpness: n ? squares / n - (sum / n) ** 2 : 0, brightness: avg, glare: blown / lum.length, hash };
}
export function isDuplicate(hash: string, frames: Frame[]): boolean { return frames.some(frame => frame.hash.length === hash.length && [...hash].filter((bit, i) => bit !== frame.hash[i]).length < 4); }
