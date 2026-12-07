export const SIDES = ["Front", "Front-right", "Right", "Back-right", "Back", "Back-left", "Left", "Front-left"] as const;
export type Side = typeof SIDES[number];
export type SectorStatus = "unvisited" | "unclear" | "good";
export type Coverage = { status: SectorStatus[]; current: number; stableMs: number; lastHeading: number | null; traveled: number; fullTurn: boolean };
export const newCoverage = (): Coverage => ({ status: SIDES.map(() => "unvisited"), current: 0, stableMs: 0, lastHeading: null, traveled: 0, fullTurn: false });
// Each clip starts from the front; preserve only coverage already earned.
export const retryCoverage = (c: Coverage): Coverage => ({ ...newCoverage(), status: [...c.status], fullTurn: c.fullTurn });
export function sectorForHeading(relative: number): number { return Math.floor((((relative % 360) + 360 + 22.5) % 360) / 45); }
export function moveHeading(c: Coverage, heading: number): Coverage {
  const delta = c.lastHeading === null ? 0 : ((heading - c.lastHeading + 540) % 360) - 180;
  // Ignore implausible sensor jumps; rotation is only a proxy for walking around a car.
  const traveled = c.traveled + (Math.abs(delta) <= 90 ? delta : 0);
  const current = sectorForHeading(traveled);
  const status = [...c.status];
  if (current !== c.current && status[c.current] !== "good") status[c.current] = "unclear";
  if (Math.abs(traveled) >= 337.5) for (let i = 0; i < 8; i++) if (status[i] === "unvisited") status[i] = "unclear";
  return { ...c, status, current, stableMs: current === c.current ? c.stableMs : 0, lastHeading: heading, traveled, fullTurn: c.fullTurn || Math.abs(traveled) >= 337.5 };
}
export function manualNext(c: Coverage): Coverage {
  const current = (c.current + 7) % 8;
  const status = [...c.status]; if (status[c.current] !== "good") status[c.current] = "unclear";
  return { ...c, status, current, stableMs: 0, traveled: c.traveled - 45, fullTurn: c.fullTurn || c.traveled - 45 <= -360 };
}
export function checkFrame(c: Coverage, good: boolean, elapsedMs: number): Coverage {
  const status = [...c.status];
  const stableMs = good ? c.stableMs + Math.min(Math.max(elapsedMs, 0), 600) : 0;
  if (stableMs >= 1500) status[c.current] = "good";
  return { ...c, status, stableMs };
}
export function outcome(c: Coverage): "good" | "missing" | "early" {
  if (c.status.every(s => s === "good")) return "good";
  return c.fullTurn ? "missing" : "early";
}
export function missingSides(c: Coverage): Side[] { return SIDES.filter((_, i) => c.status[i] !== "good"); }
