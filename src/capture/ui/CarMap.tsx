import type { BodyType } from "../../config/bodyTypes";
import { SIDES, type Coverage } from "../logic/coverage";
import { useCarMap } from "../logic/useCarMap";

const positions = [[12, 47], [29, 75], [78, 77], [128, 75], [151, 47], [128, 18], [78, 15], [29, 18]];
export function CarMap({ coverage, body, large = false }: { coverage: Coverage; body: BodyType; large?: boolean }) {
  const { expanded, percent, label, expand } = useCarMap(coverage);
  const rear = body === "hatchback" ? 132 : body === "suv" ? 140 : 146;
  const roof = body === "suv" ? 30 : 34;
  return <button type="button" className={`car-map${expanded || large ? " car-map--large" : ""}`} aria-label={`Estimated coverage ${percent} percent. ${label}. Current: ${SIDES[coverage.current]}. Tap to enlarge.`} onClick={expand}>
    <svg viewBox="0 0 180 100" aria-hidden="true">
      {positions.map(([x, y], i) => <g key={i} className={`map-pad map-pad--${coverage.status[i]}${coverage.current === i ? " map-pad--current" : ""}`}><rect x={x} y={y} width={i % 2 ? 28 : 22} height={i % 2 ? 13 : 16} rx="6" />{i % 2 === 0 && <text x={x + 11} y={y + 11} textAnchor="middle">{["Front", "", "Right", "", "Back", "", "Left"][i]}</text>}</g>)}
      <path d={`M32 43 Q38 ${roof} 54 ${roof} H${rear - 10} Q${rear} ${roof + 1} ${rear} 45 V65 Q${rear} 70 ${rear - 10} 70 H54 Q38 70 32 62 Z`} fill="#9AA1AE" />
      <path d={`M59 37 H78 V67 H59 Q51 61 51 52 Q51 43 59 37 M84 37 H${rear - 12} Q${rear - 7} 40 ${rear - 7} 45 V61 Q${rear - 7} 67 ${rear - 12} 67 H84 Z`} fill="white" opacity=".95" />
      <path d="M54 33v-4h15v4 M111 33v-4h15v4 M54 70v4h15v-4 M111 70v4h15v-4" stroke="#555b67" strokeWidth="4" />
      <circle className="map-user" cx={positions[coverage.current][0] + 11} cy={positions[coverage.current][1] + 8} r="3" />
    </svg><strong>{percent}% covered</strong>
  </button>;
}
