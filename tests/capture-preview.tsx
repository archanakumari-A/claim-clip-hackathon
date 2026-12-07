// Visual fixture only: no camera, detection, motion, recording or voice is simulated.
import { createRoot } from "react-dom/client";
import { CarMap } from "../src/capture/ui/CarMap";
import { Stencil } from "../src/capture/ui/Stencil";
import { newCoverage, type SectorStatus } from "../src/capture/logic/coverage";
import type { BodyType } from "../src/config/bodyTypes";
import "../src/ui/index.css";

const params = new URLSearchParams(location.search);
const selected = params.get("car");
const body: BodyType = selected === "hatchback" || selected === "suv" ? selected : "sedan";
const scene = params.get("scene");
const status: SectorStatus[] = scene === "missed" ? ["good", "unvisited", "unvisited", "unvisited", "unvisited", "unvisited", "unclear", "unclear"] : scene === "progress" ? ["good", "unvisited", "unvisited", "unvisited", "unvisited", "good", "good", "good"] : newCoverage().status;
const coverage = { ...newCoverage(), status, current: scene === "missed" ? 6 : scene === "progress" ? 5 : 0, stableMs: scene === "progress" ? 800 : 0, traveled: scene ? -135 : 0 };
const hint = scene === "missed" ? "You missed the front-left. Go back a little to your left and film it again." : scene === "progress" ? "Keep moving to your right." : "Stand in front of the car, a few steps back.";
createRoot(document.getElementById("root")!).render(<main style={{ padding: 24 }}><h1>Simulated visual fixture — {body} / {scene ?? "initial"}</h1><p>No live camera or motion data. This is not a phone acceptance test.</p><section className="recorder fixture" style={{ position: "relative", width: 844, height: 390, maxWidth: "100%", background: "linear-gradient(135deg, #4d545d, #20242a)" }} aria-label="Simulated capture preview"><div className="viewfinder" aria-hidden="true"><i /><i /><i /><i /></div><Stencil body={body} coverage={coverage} damageSide={4} visual="good" /><button className="capture-back">←</button><div className="capture-timer">00:42</div><CarMap body={body} coverage={coverage} /><div className={`live-hint live-hint--${scene === "missed" ? 4 : 2}`}><span aria-hidden="true">➜</span><span>{hint}</span></div>{scene && <div className={`walk-arrow walk-arrow--${scene === "missed" ? "left walk-arrow--missed" : "right"}`} aria-hidden="true"><i>›</i><i>›</i><i>›</i></div>}<button className="record-button" aria-label="Simulated record button"><span /></button></section></main>);
