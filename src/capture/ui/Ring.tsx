import { SIDES, type Coverage } from "../logic/coverage";
import { carArt } from "../../assets/cars";
import type { BodyType } from "../../config/bodyTypes";
export function Ring({ coverage, body, large = false }: { coverage: Coverage; body: BodyType; large?: boolean }) {
  const label = SIDES.map((side, i) => `${side}: ${coverage.status[i] === "good" ? "captured" : coverage.status[i] === "unclear" ? "needs a better look" : "not visited"}`).join(", ");
  return <svg className={large ? "coverage-ring coverage-ring--large" : "coverage-ring"} viewBox="0 0 160 160" role="img" aria-label={`Estimated coverage, not verified. ${label}. Current side: ${SIDES[coverage.current]}`}>
    {SIDES.map((side, i) => <circle key={side} cx="80" cy="80" r="62" fill="none" className={`ring-segment ring-segment--${coverage.status[i]}`} strokeWidth="10" strokeDasharray="41 349" transform={`rotate(${i * 45 - 112.5} 80 80)`} />)}
    <use href={`${carArt[body]}#top`} x="53" y="38" width="54" height="84" />
    <circle cx={80 + 62 * Math.sin(coverage.current * Math.PI / 4)} cy={80 - 62 * Math.cos(coverage.current * Math.PI / 4)} r="6" className="ring-position" />
  </svg>;
}
