import { useCallback, useEffect, useRef, useState } from "react";
import { type Coverage, checkFrame, manualNext, moveHeading, outcome, SIDES } from "./coverage";
import { framing, type Framing } from "./framing";
import { frameQuality, isDuplicate, type Frame } from "./frames";
import { guidance, missedLine } from "./guidance";
import { isDesktop, isLandscape } from "./orientation";
import type { BodyType } from "../../config/bodyTypes";
import type { ObjectDetection } from "@tensorflow-models/coco-ssd";

type RecorderProps = { stream: MediaStream; manual: boolean; initial: Coverage; previousFrames: Frame[]; damageSide: number; body: BodyType; car: string; plate: string; color: string; mockFraming: Framing; say: (line: string) => Promise<void>; onReview: (coverage: Coverage, clip: Blob, frames: Frame[]) => void; onCancel: () => void; onTimeout: () => void; onDebug: (text: string) => void };
type Guide = keyof typeof guidance;
export function useRecorderEngine({ stream, manual, initial, previousFrames, damageSide, body, say, onReview, onCancel, onDebug }: RecorderProps) {
  const video = useRef<HTMLVideoElement>(null); const recorder = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]);
  const coverage = useRef(initial); const frames = useRef<Frame[]>([]); const framePending = useRef(false); const heading = useRef<number | null>(null); const orientationTime = useRef(0); const speed = useRef(0);
  const [display, setDisplay] = useState(initial); const [stage, setStage] = useState<"ready" | "countdown" | "recording" | "stopping">("ready");
  const [count, setCount] = useState(3); const [seconds, setSeconds] = useState(0); const [visual, setVisual] = useState<"good" | "bad" | "searching">("searching"); const [hint, setHint] = useState<{ key: Guide | "missed"; text: string; priority: number } | null>(null); const [dialog, setDialog] = useState(false); const [error, setError] = useState(""); const [talking, setTalking] = useState(false);
  const [portrait, setPortrait] = useState(!isDesktop() && !isLandscape()); const [torch, setTorch] = useState(false);
  const model = useRef<ObjectDetection | null>(null); const detectorState = useRef("loading"); const noCarSince = useRef(0); const lastSample = useRef(0);
  const startTime = useRef(0); const alive = useRef(true); const stageRef = useRef(stage); stageRef.current = stage; const blocked = useRef(false); blocked.current = portrait || dialog;
  const lastVoice = useRef(0); const lastLine = useRef<Record<string, number>>({}); const speaking = useRef(false); const announced = useRef(new Set<string>()); const pending = useRef<Guide | null>(null); const hintRef = useRef<{ key: string; text: string; priority: number; since: number } | null>(null); const missed = useRef<number | null>(null); const lastMove = useRef(Date.now()); const walkingDirection = useRef<"left" | "right" | null>(manual ? "right" : null);
  const voice = useCallback((key: Guide | "missed", text?: string) => {
    const now = Date.now(); const priority = key === "missing" || key === "missed" || key === "timeout" ? 4 : ["dark", "glare", "steady", "closer", "back", "left", "right", "warning"].includes(key) ? 3 : ["side", "framed", "half", "damageDone", "complete"].includes(key) ? 1 : 2;
    const line = text ?? (key === "missed" ? "" : guidance[key]); const current = hintRef.current;
    if (current && current.key !== key && priority <= current.priority && now - current.since < 3000) return false;
    if (!current || current.key !== key || current.text !== line) { hintRef.current = { key, text: line, priority, since: now }; setHint({ key, text: line, priority }); }
    if (speaking.current || now - lastVoice.current < 4000 || now - (lastLine.current[key] ?? 0) < 10000) return false;
    lastVoice.current = now; lastLine.current[key] = now; speaking.current = true; setTalking(true);
    Promise.resolve(say(line)).finally(() => { speaking.current = false; if (alive.current) setTalking(false); }); return true;
  }, [say]);
  useEffect(() => { alive.current = true; if (video.current) { video.current.srcObject = stream; void video.current.play().catch(() => {}); } return () => { alive.current = false; if (recorder.current?.state !== "inactive") recorder.current?.stop(); }; }, [stream]);
  useEffect(() => { let active = true; void (async () => { try { await import("@tensorflow/tfjs"); const coco = await import("@tensorflow-models/coco-ssd"); const loaded = await coco.load({ base: "lite_mobilenet_v2" }); if (!active) { loaded.dispose(); return; } model.current = loaded; detectorState.current = "ready"; } catch { detectorState.current = "unavailable"; if (active) setError("Camera guidance couldn't start. Check your connection and try again."); } })(); return () => { active = false; model.current?.dispose(); model.current = null; }; }, []);
  useEffect(() => { voice("ready"); }, [voice]);
  useEffect(() => { const media = window.matchMedia("(orientation: landscape)"); const update = () => setPortrait(!isDesktop() && !media.matches); media.addEventListener("change", update); return () => media.removeEventListener("change", update); }, []);
  useEffect(() => { const r = recorder.current; if (!r || stage !== "recording") return; try { if ((portrait || dialog) && r.state === "recording") r.pause(); else if (!portrait && !dialog && r.state === "paused") r.resume(); } catch { setError("Recording stopped. Please try again."); } }, [portrait, dialog, stage]);
  useEffect(() => {
    if (manual) return;
    const onOrientation = (event: DeviceOrientationEvent) => { if (event.alpha === null) return; const now = performance.now(); const previous = heading.current; if (previous !== null && now > orientationTime.current) speed.current = Math.abs(((event.alpha - previous + 540) % 360) - 180) / ((now - orientationTime.current) / 1000); heading.current = event.alpha; orientationTime.current = now; if (stageRef.current === "recording" && !blocked.current) { const old = coverage.current; coverage.current = moveHeading(old, event.alpha); if (!walkingDirection.current && Math.abs(coverage.current.traveled) > 8) walkingDirection.current = coverage.current.traveled > 0 ? "left" : "right"; if (coverage.current.current !== old.current) { lastMove.current = Date.now(); if (old.status[old.current] !== "good") missed.current = old.current; } setDisplay(coverage.current); } };
    window.addEventListener("deviceorientation", onOrientation); return () => window.removeEventListener("deviceorientation", onOrientation);
  }, [manual]);
  const stopRecorder = useCallback((mode: "review" | "discard" | "timeout") => {
    const r = recorder.current; setStage("stopping"); const finish = () => { if (!alive.current) return; recorder.current = null; if (mode === "review" || mode === "timeout") onReview(coverage.current, new Blob(chunks.current, { type: r?.mimeType || "video/webm" }), frames.current.sort((a, b) => b.sharpness - a.sharpness)); else onCancel(); };
    if (!r || r.state === "inactive") { finish(); return; } r.onstop = finish; try { r.stop(); } catch { finish(); }
  }, [onReview, onCancel]);
  useEffect(() => {
    if (stage !== "recording") return;
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime.current) / 1000);
      setSeconds(elapsed);
      if (elapsed >= 270 && !announced.current.has("warning")) { pending.current = "warning"; announced.current.add("warning"); }
      if (elapsed >= 300) { window.clearInterval(timer); voice("timeout"); stopRecorder("timeout"); }
    }, 250);
    return () => window.clearInterval(timer);
  }, [stage, stopRecorder, voice]);
  useEffect(() => {
    if (stage !== "countdown" || portrait) return;
    const timer = window.setTimeout(() => { if (count > 1) { setCount(count - 1); return; } try { if (typeof MediaRecorder === "undefined") throw new Error("unsupported"); const next = new MediaRecorder(stream); recorder.current = next; chunks.current = []; next.ondataavailable = event => { if (event.data.size) chunks.current.push(event.data); }; next.onerror = () => { if (alive.current) { setError("Recording stopped. Please try again."); setStage("ready"); } }; next.start(1000); startTime.current = Date.now(); coverage.current = { ...coverage.current, lastHeading: heading.current }; setStage("recording"); pending.current = "start"; } catch { setError("This browser can't record video. Try a current version of Chrome or Safari."); setStage("ready"); } }, 1000); return () => window.clearTimeout(timer);
  }, [count, stage, stream, portrait]);
  useEffect(() => {
    const canvas = document.createElement("canvas"); canvas.width = 160; canvas.height = 90; const ctx = canvas.getContext("2d", { willReadFrequently: true }); let active = true, busy = false, previousTime = performance.now();
    const timer = window.setInterval(() => { void (async () => {
      if (busy || blocked.current || !ctx || !video.current || video.current.readyState < 2 || !model.current) return; busy = true;
      try {
        const v = video.current; const predictions = await model.current.detect(v, 10, .5); if (!active || !alive.current) return;
        const found = predictions.filter(p => ["car", "truck", "bus"].includes(p.class)).sort((a, b) => b.score - a.score)[0];
        const b = found ? { x: found.bbox[0] / v.videoWidth, y: found.bbox[1] / v.videoHeight, width: found.bbox[2] / v.videoWidth, height: found.bbox[3] / v.videoHeight } : null;
        const f = framing(b); const now = performance.now(); if (b) noCarSince.current = 0; else if (!noCarSince.current) noCarSince.current = now;
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height); const quality = frameQuality(ctx.getImageData(0, 0, canvas.width, canvas.height));
        const fast = !manual && speed.current > 40 && now - orientationTime.current < 1000; const good = !!b && f === "good" && quality.sharpness >= 35 && quality.brightness >= 35 && quality.glare < .2 && !fast; setVisual(good ? "good" : !b && now - noCarSince.current >= 1500 ? "bad" : "searching");
        const elapsedMs = Math.min(now - previousTime, 600); previousTime = now;
        onDebug(`COCO-SSD ${detectorState.current} · wheels and bumpers approximate · ${manual ? "manual" : "heading proxy"} · sharpness ${quality.sharpness.toFixed(0)} · light ${quality.brightness.toFixed(0)} · glare ${(quality.glare * 100).toFixed(0)}% · ${frames.current.length} frames · damage analysis MOCK`);
        if (stageRef.current === "recording") {
          const old = coverage.current; coverage.current = checkFrame(old, good, elapsedMs); setDisplay(coverage.current); const idx = coverage.current.current; const n = coverage.current.status.filter(s => s === "good").length;
          if (old.status[idx] !== "good" && coverage.current.status[idx] === "good") { if (missed.current === idx) missed.current = null; pending.current = n === 8 ? "complete" : n === 7 ? "last" : n === 4 ? "half" : idx % 2 === 0 ? "side" : pending.current; }
          if (idx === damageSide && coverage.current.stableMs >= 3000 && !announced.current.has("damageDone")) { pending.current = "damageDone"; announced.current.add("damageDone"); }
          if (idx === damageSide && !announced.current.has(`damage-${idx}`) && good && !pending.current) { pending.current = "damage"; announced.current.add(`damage-${idx}`); }
          const allFrames = [...previousFrames, ...frames.current]; const closeup = idx === damageSide && announced.current.has(`damage-${idx}`) && allFrames.filter(item => item.closeup).length < 3;
          if (good && now - lastSample.current >= 1000 && !framePending.current && !isDuplicate(quality.hash, allFrames) && frames.current.length < 48) {
            lastSample.current = now; framePending.current = true; const side = SIDES[idx]; const image = document.createElement("canvas"); const scale = Math.min(1, 1280 / v.videoWidth); image.width = Math.max(1, Math.round(v.videoWidth * scale)); image.height = Math.max(1, Math.round(v.videoHeight * scale)); const imageContext = image.getContext("2d"); if (imageContext) { imageContext.drawImage(v, 0, 0, image.width, image.height); image.toBlob(blob => { framePending.current = false; if (blob && alive.current && stageRef.current === "recording" && !blocked.current) frames.current.push({ image: blob, side, closeup, ...quality }); }, "image/jpeg", .8); } else framePending.current = false;
          }
        }
        let key: Guide | null = !b && noCarSince.current && now - noCarSince.current >= 1500 ? "missing" : quality.brightness < 35 ? "dark" : quality.glare >= .2 ? "glare" : f === "closer" || f === "back" || f === "left" || f === "right" ? f : b && (quality.sharpness < 35 || fast) ? "steady" : null;
        const direction = walkingDirection.current ?? "right";
        if (!key && stageRef.current === "recording" && missed.current !== null) { const back = direction === "right" ? "left" : "right"; voice("missed", missedLine(SIDES[missed.current], back)); }
        else { if (!key && stageRef.current === "ready") key = good ? "framed" : "ready"; if (!key && stageRef.current === "recording" && b) key = pending.current ?? (coverage.current.status.every(s => s === "good") ? "complete" : Date.now() - lastMove.current >= 6000 ? direction === "left" ? "stationaryLeft" : "stationary" : direction === "left" ? "walkLeft" : "walk"); if (key && voice(key) && pending.current === key) pending.current = null; }
      } catch { if (active) { detectorState.current = "unavailable"; setError("Camera guidance couldn't continue. Please try again."); } } finally { busy = false; }
    })(); }, 200);
    return () => { active = false; window.clearInterval(timer); };
  }, [stream, manual, damageSide, previousFrames, voice, onDebug]);
  const requestStop = () => { if (stage !== "recording") return; if (outcome(coverage.current) === "early") { setDialog(true); voice("early"); } else stopRecorder("review"); };
  const start = () => { if (portrait) return; if (!model.current) { setError("Camera guidance is still loading. Check your connection if it doesn't start."); return; } setError(""); setCount(3); setStage("countdown"); };
  const nextSide = () => { const old = coverage.current; coverage.current = manualNext(old); if (old.status[old.current] !== "good") missed.current = old.current; lastMove.current = Date.now(); setDisplay(coverage.current); };
  const track = stream.getVideoTracks()[0]; const torchAvailable = /Android/i.test(navigator.userAgent) && !!(track?.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })?.torch;
  const toggleTorch = async () => { try { await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }); setTorch(!torch); } catch { setError("Couldn't turn on the phone light."); } };
  const good = visual === "good";
  return { video, stage, display, visual, hint, dialog, error, talking, portrait, torch, count, seconds, manual, damageSide, body, good, torchAvailable, walkingDirection, onCancel, requestStop, start, nextSide, toggleTorch, stopRecorder, setDialog };
}
