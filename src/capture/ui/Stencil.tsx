import { carArt, viewForSector } from "../../assets/cars";
import type { BodyType } from "../../config/bodyTypes";
import type { Coverage } from "../logic/coverage";

// The panel shapes are guidance proxies, not individual damage detection.
export function Stencil({ body, coverage, damageSide, visual }: { body: BodyType; coverage: Coverage; damageSide: number; visual: "good" | "bad" | "searching" }) {
  const { view, mirror } = viewForSector(coverage.current);
  const status = coverage.status[coverage.current];
  const panels = view === "side" ? ["M28 111 L75 90 L100 92 L99 130 L28 130 Z", "M100 90 L146 88 L146 132 L100 132 Z", "M147 88 L216 88 L219 132 L147 132 Z", "M220 91 L280 101 L290 130 L220 130 Z", "M61 137 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0", "M227 137 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0"] : view === "front" || view === "rear" ? ["M56 126 L264 126 L264 145 L56 145 Z", "M65 83 L255 83 L264 118 L56 118 Z", "M58 91 L96 96 L96 108 L58 106 Z", "M224 96 L262 91 L262 106 L224 108 Z", "M91 69 L108 42 Q160 35 212 42 L229 69 Z"] : ["M43 120 L110 126 L110 143 L43 137 Z", "M90 76 L224 72 L235 105 L78 104 Z", "M224 75 L272 84 L282 120 L232 125 Z", "M49 92 L88 97 L88 108 L48 105 Z", "M75 137 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0"];
  const progress = Math.min(100, coverage.stableMs / 1500 * 100);
  return <svg key={`${view}-${mirror}`} viewBox="0 0 320 180" className={`capture-stencil stencil--${visual}`} aria-hidden="true"><defs><linearGradient id="panel-wipe" x1={coverage.traveled > 8 ? "100%" : "0%"} x2={coverage.traveled > 8 ? "0%" : "100%"}><stop offset={`${progress}%`} stopColor="#22B573" stopOpacity=".35" /><stop offset={`${progress}%`} stopColor="#22B573" stopOpacity="0" /></linearGradient></defs><g transform={mirror ? "translate(320 0) scale(-1 1)" : undefined}>
    <use className="stencil-car" href={`${carArt[body]}#${view}`} width="320" height="180" />
    {panels.map((path, i) => <path key={i} d={path} className={`stencil-panel panel--${status}${coverage.current === damageSide && i === 0 && status !== "good" ? " panel--damage" : ""}${status !== "good" && visual === "good" && coverage.stableMs > 0 ? " panel--filling" : ""}`} />)}
  </g></svg>;
}
