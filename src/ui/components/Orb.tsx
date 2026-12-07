export type OrbState = "idle" | "listening" | "thinking" | "speaking";

import type { CSSProperties } from "react";
function Microphone() { return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8" /></svg>; }
export function Orb({ state = "idle", level = 0, quiet = false, speechPulse = 0, talking = false }: { state?: OrbState; level?: number; quiet?: boolean; speechPulse?: number; talking?: boolean }) {
  return <div className={`orb-wrap orb-wrap--${state}${quiet ? " orb-wrap--quiet" : ""}${talking ? " orb-wrap--talking" : ""}`} style={{ "--voice-level": level } as CSSProperties} aria-hidden="true"><div className="orb-ring orb-ring--one" key={`one-${state === "speaking" ? speechPulse : 0}`} /><div className="orb-ring orb-ring--two" key={`two-${state === "speaking" ? speechPulse : 0}`} /><div className="orb" />{state === "listening" && <span className="orb-microphone"><Microphone /></span>}{state === "speaking" && talking && <div className="speech-bars">{[0, 1, 2, 3, 4].map(i => <i key={i} />)}</div>}{state === "thinking" && <div className="thinking-dots"><i /><i /><i /></div>}</div>;
}
