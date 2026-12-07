import { Button } from "@acko/button";
import { Card } from "@acko/card";
import { Orb } from "../../ui/components/Orb";
import { Stencil } from "./Stencil";
import { CarMap } from "./CarMap";
import { useRecorderEngine } from "../logic/useRecorderEngine";

type Props = Parameters<typeof useRecorderEngine>[0];
export function Recorder(props: Props) {
  const { video, stage, display, visual, hint, dialog, error, talking, portrait, torch, count, seconds, manual, damageSide, body, good, torchAvailable, walkingDirection, onCancel, requestStop, start, nextSide, toggleTorch, stopRecorder, setDialog } = useRecorderEngine(props);
  return <section className="recorder" aria-label="Video capture"><video ref={video} autoPlay muted playsInline aria-label="Camera preview" />
    <div className={`viewfinder ${good ? "viewfinder--good" : visual === "bad" ? "viewfinder--bad" : ""}`} aria-hidden="true"><i /><i /><i /><i /></div>
    <Stencil body={body} coverage={display} damageSide={damageSide} visual={visual} />
    <div className="capture-orb"><Orb state={talking ? "speaking" : "idle"} talking={talking} /></div><button className="capture-back" aria-label="Go back" onClick={() => stage === "recording" ? requestStop() : onCancel()}>←</button><span className={`capture-timer${seconds >= 270 ? " capture-timer--warning" : ""}`} aria-label={`Recording time ${seconds} seconds`}>{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</span>
    <CarMap coverage={display} body={body} />
    {stage === "countdown" && <div className="countdown" aria-live="assertive">{count}</div>}
    {stage === "recording" && manual && <button className="manual-next" onClick={nextSide}>I moved to the next side</button>}
    {hint && <div className={`live-hint live-hint--${hint.priority}`} role="status"><span aria-hidden="true">{hint.key === "dark" || hint.key === "glare" ? "☀" : hint.key === "side" || hint.key === "framed" ? "✓" : hint.key === "missing" ? "⚠" : "➜"}</span><span>{hint.text}{hint.key === "dark" && <small>or turn on your phone light</small>}</span></div>}
    {hint && ["walk", "walkLeft", "left", "right", "start", "stationary", "stationaryLeft", "missed"].includes(hint.key) && <div className={`walk-arrow walk-arrow--${hint.key === "left" || hint.key === "walkLeft" || hint.key === "stationaryLeft" || (hint.key === "missed" && walkingDirection.current !== "left") ? "left" : "right"}${hint.key === "missed" ? " walk-arrow--missed" : ""}`} aria-hidden="true"><i>›</i><i>›</i><i>›</i></div>}
    {torchAvailable && <button className="torch-button" onClick={() => void toggleTorch()}>{torch ? "Turn light off" : "Turn light on"}</button>}
    {(stage === "ready" || stage === "recording") && <button className="record-button" aria-label={stage === "ready" ? "Start recording" : "Stop recording"} onClick={stage === "ready" ? start : requestStop}>{stage === "recording" && <span />}</button>}
    {error && <div className="capture-alert" role="alert">{error}</div>}{portrait && <div className="capture-block"><h2>Turn your phone sideways to record the video.</h2><p>Recording is paused until you turn it.</p></div>}{dialog && <div className="capture-block"><Card variant="primary"><div className="stop-sheet"><h2>Do you want to stop?</h2><p>If you stop now, the video will be lost and you'll need to record again.</p><Button onClick={() => setDialog(false)}>Continue recording</Button><Button variant="link" onClick={() => stopRecorder("discard")}>Stop</Button></div></Card></div>}
  </section>;
}
