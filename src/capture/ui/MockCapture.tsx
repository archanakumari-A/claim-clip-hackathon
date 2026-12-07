import { Button } from "@acko/button";
import { Card } from "@acko/card";
import { Chip } from "@acko/chip";
import { Orb } from "../../ui/components/Orb";
import { Permissions } from "./Permissions";
import { CarMap } from "./CarMap";
import { Stencil } from "./Stencil";
import type { useMockEngine } from "../../engine/MOCK_ENGINE";

export function MockCapture({ mock }: { mock: ReturnType<typeof useMockEngine> }) {
  const { screen, setScreen, body, setBody, coverage, scene } = mock;
  const next = () => setScreen("record");
  if (screen === "body") return <section className="capture-page body-page"><Orb /><h1>Choose your car's body type</h1><div className="body-chips">{(["hatchback", "sedan", "suv"] as const).map(type => <Chip key={type} label={type} onSelect={() => { setBody(type); setScreen("permissions"); }} />)}</div></section>;
  if (screen === "permissions") return <Permissions camera="pending" motion="pending" location="pending" damageSide={4} setDamageSide={() => {}} allowCamera={next} allowMotion={next} allowLocation={next} useManual={next} proceed={next} back={() => setScreen("consent")} />;
  if (screen === "landscape") return <section className="capture-page landscape-page"><div className="rotate-illustration">▯</div><h1>Turn your phone sideways</h1><Button onClick={next}>Preview recording</Button></section>;
  if (screen === "record") return <section className="recorder mock-recorder" aria-label="Simulated video capture"><div className="viewfinder"><i /><i /><i /><i /></div><Stencil body={body} coverage={coverage} damageSide={4} visual="good" /><div className="capture-orb"><Orb state={mock.orb} talking={mock.orb === "speaking"} /></div><button className="capture-back" onClick={() => setScreen("permissions")} aria-label="Go back">←</button><span className="capture-timer">00:42</span><CarMap coverage={coverage} body={body} /><div className={`live-hint live-hint--${scene === "missed" ? 4 : 2}`}>{scene === "missed" ? "You missed the front-left. Go back a little to your left and film it again." : "Keep moving to your right."}</div><button className="record-button" aria-label="Review recording" onClick={() => setScreen("review")}><span /></button></section>;
  if (screen === "review") return <section className="capture-page"><Card variant="primary"><div className="review-content"><h1>{scene === "complete" ? "All sides captured." : "Some sides need another look"}</h1><div className="review-map"><CarMap coverage={coverage} body={body} /></div><p>Simulated coverage. No recording was made.</p><Button onClick={() => setScreen("result")}>Submit</Button><Button variant="link" onClick={next}>Film the missed sides</Button></div></Card></section>;
  if (screen === "timeout") return <section className="capture-page"><h1>Time limit reached</h1><Button onClick={next}>Restart recording</Button></section>;
  return <section className="capture-page result-page"><Orb /><h1>Damage and estimate</h1><p>Simulated result · Not an actual assessment</p><Card variant="primary"><div className="result-card"><h2>Illustrative damage</h2><p>Rear bumper dent</p><h2>Illustrative repair range</h2><p>Sample estimate</p></div></Card><Button onClick={() => setScreen("consent")}>Back to claim</Button></section>;
}
