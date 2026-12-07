import { useEffect, useRef, useState } from "react";
import { Button } from "@acko/button";
import { Card } from "@acko/card";
import { Chip } from "@acko/chip";
import { Orb } from "../../ui/components/Orb";
import { Landscape } from "./Landscape";
import { Permissions } from "./Permissions";
import { Recorder } from "./Recorder";
import { CarMap } from "./CarMap";
import { useCaptureEngine } from "../logic/useCaptureEngine";

type Props = Parameters<typeof useCaptureEngine>[0];
export function CaptureFlow(props: Props) {
  const { body, step, camera, motion, location, damageSide, setDamageSide, stream, coverage, clips, frames, report, analysisError, position, closeups, result, missedSides, vehicle, chooseBody, useManual, proceed, allowCamera, allowMotion, allowLocation, go, landscapeReady, review, cancel, timeout, retry, submit } = useCaptureEngine(props);
  const { onBack, say, onDebug, mockFraming } = props;
  return <>
    {step === "body" && <section className="capture-page body-page"><Orb /><h1>Choose your car's body type</h1><p className="subcopy">Select the shape that best matches your car.</p><div className="body-chips">{(["hatchback", "sedan", "suv"] as const).map(type => <Chip key={type} label={type === "suv" ? "SUV" : type[0].toUpperCase() + type.slice(1)} onSelect={() => chooseBody(type)} />)}</div><Button variant="link" onClick={onBack}>Go back</Button></section>}
    {step === "permissions" && <Permissions camera={camera} motion={motion} location={location} damageSide={damageSide} setDamageSide={setDamageSide} allowCamera={() => void allowCamera()} allowMotion={() => void allowMotion()} allowLocation={allowLocation} useManual={useManual} proceed={proceed} back={onBack} />}
    {step === "landscape" && <Landscape onReady={landscapeReady} back={() => go("permissions")} />}
    {step === "record" && stream && body && <Recorder stream={stream} manual={motion === "manual"} initial={coverage} previousFrames={frames} damageSide={damageSide} body={body} car={vehicle?.car ?? ""} plate={vehicle?.carNumber ?? ""} color={vehicle?.color ?? ""} mockFraming={mockFraming} say={say} onReview={review} onCancel={cancel} onTimeout={timeout} onDebug={onDebug} />}
    {step === "timeout" && <section className="review-stage"><CameraBackdrop stream={stream} /><div className="review-panel"><Card variant="primary"><div className="review-content"><h1>Time limit reached</h1><p>This recording has reached the five-minute limit and has been deleted. Please start again.</p><Button onClick={() => go("landscape")}>Restart recording</Button><Button variant="link" onClick={cancel}>Go back</Button></div></Card></div></section>}
    {step === "review" && body && <section className="review-stage"><CameraBackdrop stream={stream} /><div className="review-panel"><Card variant="primary"><div className="review-content"><span className="inspection-kicker">VIDEO INSPECTION</span><h1>{result === "good" ? "All sides captured." : "Some sides need another look"}</h1><div className="review-map"><CarMap coverage={coverage} body={body} /></div>{result !== "good" && <p>Missed: {missedSides.join(", ")}.</p>}<p>Possible damage close-ups: {closeups}/3</p><p>Check the video before continuing; coverage is estimated and may not reflect every side accurately.</p>{clips.map((clip, i) => <ClipPreview key={i} clip={clip} index={i} />)}<div className="review-actions">{result === "good" ? <Button onClick={() => void submit()}>Submit</Button> : <><Button onClick={retry}>Film the missed sides</Button><Button variant="link" onClick={() => void submit()}>Submit anyway</Button></>}{analysisError && <p role="alert">Couldn't create the sample result. Try again.</p>}<Button variant="link" onClick={cancel}>Start over</Button></div></div></Card></div></section>}
    {step === "result" && report && <section className="capture-page result-page"><Orb /><h1>Damage and estimate</h1><p className="sample-label">Simulated result · Not an actual assessment</p><Card variant="primary"><div className="result-card"><h2>Illustrative damage</h2>{report.parts.length ? <ul>{report.parts.map((part, i) => <li key={i}><strong>{part.part}</strong><span>{part.type} · {part.severity}</span><span>Recorded at: {part.side}</span></li>)}</ul> : <p>No frames were selected. The demo cannot produce a sample finding.</p>}<h2>Illustrative repair range</h2><p className="estimate">{report.estimate}</p><p>{report.duration}</p><p>Illustrative only, not a quote. A garage or surveyor would confirm any repair.</p><p>Suggested demo route: {report.route}. No claim or payment has been submitted.</p><p>{report.frameCount} selected frames ({report.closeups} possible close-ups) · {clips.length} local recording{clips.length === 1 ? "" : "s"}</p>{position && <p>Inspection location noted on this device.</p>}</div></Card><Button variant="link" onClick={onBack}>Back to claim</Button></section>}
  </>;
}

function CameraBackdrop({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (ref.current) { ref.current.srcObject = stream; void ref.current.play().catch(() => {}); } }, [stream]);
  return <video className="review-camera" ref={ref} muted autoPlay playsInline aria-hidden="true" />;
}

function ClipPreview({ clip, index }: { clip: Blob; index: number }) {
  const [url, setUrl] = useState("");
  useEffect(() => { const next = URL.createObjectURL(clip); setUrl(next); return () => URL.revokeObjectURL(next); }, [clip]);
  return <div className="clip-preview"><p>Recording {index + 1}</p>{url && <video src={url} controls playsInline aria-label={`Review recording ${index + 1}`} />}</div>;
}
