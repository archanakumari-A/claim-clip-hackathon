import { useEffect, useRef, useState } from "react";
import { SIDES, type Coverage } from "./coverage";

export function useCarMap(coverage: Coverage) {
  const [expanded, setExpanded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const previous = useRef(coverage.status);
  useEffect(() => { if (coverage.status.some((s, i) => s === "good" && previous.current[i] !== "good")) { try { navigator.vibrate?.(40); } catch { /* Vibration is optional. */ } } previous.current = coverage.status; }, [coverage.status]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const percent = Math.round(coverage.status.filter(s => s === "good").length / 8 * 20) * 5;
  const label = SIDES.map((side, i) => `${side}: ${coverage.status[i] === "good" ? "covered" : coverage.status[i] === "unclear" ? "missed" : "not visited"}`).join(", ");
  const expand = () => { setExpanded(true); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setExpanded(false), 1000); };
  return { expanded, percent, label, expand };
}
