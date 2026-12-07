import type { Frame } from "../frames";

export type Detection = { type: "dent" | "scratch" | "crack"; box: [number, number, number, number]; confidence: number; side: string; severity: "minor" | "moderate" | "severe" };
export type DamageReport = { parts: { part: string; type: string; severity: string; confidence: number; box: Detection["box"]; side: string }[]; estimate: string; duration: string; sample: true; frameCount: number; closeups: number; route: "garage" | "quick settlement" };
export interface Analyzer { detect(frames: Frame[]): Promise<Detection[]> }

// Entirely fictional boxes and labels; never infer damage from these demo results.
export class MockAnalyzer implements Analyzer {
  async detect(frames: Frame[]): Promise<Detection[]> {
    const frame = frames.find(f => f.closeup) ?? frames[0];
    return frame ? [{ type: "dent", box: [.22, .28, .33, .25], confidence: .72, side: frame.side, severity: "moderate" }] : [];
  }
}
export function partForSide(side: string): string {
  if (/front/i.test(side)) return "Front bumper (assumed)";
  if (/back/i.test(side)) return "Rear bumper (assumed)";
  if (/left/i.test(side)) return "Left door (assumed)";
  if (/right/i.test(side)) return "Right door (assumed)";
  return "Body panel (unknown)";
}
// Fictional demonstration rates: parts + severity-adjusted labour; not a quote.
const rules = { minor: { part: 2500, labour: 1500 }, moderate: { part: 6500, labour: 3500 }, severe: { part: 14000, labour: 7000 } };
export function buildReport(detections: Detection[], frames: Frame[]): DamageReport {
  const parts = detections.map(d => ({ part: partForSide(d.side), type: d.type, severity: d.severity, confidence: d.confidence, box: d.box, side: d.side }));
  const total = detections.reduce((sum, d) => sum + rules[d.severity].part + rules[d.severity].labour, 0);
  const format = (n: number) => `₹${Math.round(n / 500) * 500}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const worst = detections.some(d => d.severity === "severe") ? "severe" : detections.some(d => d.severity === "moderate") ? "moderate" : "minor";
  const duration = detections.length ? ({ minor: "About 1 to 2 days", moderate: "About 3 to 5 days", severe: "About 6 to 10 days" })[worst] : "Not available";
  return { parts, estimate: total ? `${format(total * .8)} – ${format(total * 1.2)}` : "Not available", duration, sample: true, frameCount: frames.length, closeups: frames.filter(frame => frame.closeup).length, route: detections.length === 0 || detections.some(d => d.severity !== "minor") ? "garage" : "quick settlement" };
}
