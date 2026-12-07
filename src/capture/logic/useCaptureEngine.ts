import { useCallback, useEffect, useRef, useState } from "react";
import { MockAnalyzer, buildReport, type DamageReport } from "./vision/Analyzer";
import { bodyTypeFor, type BodyType } from "../../config/bodyTypes";
import { mock } from "../../config/mock";
import { newCoverage, missingSides, outcome, retryCoverage, type Coverage } from "./coverage";
import { type Frame } from "./frames";
import type { PermissionState } from "../ui/Permissions";
import type { Framing } from "./framing";

type Step = "body" | "permissions" | "landscape" | "record" | "review" | "timeout" | "result";
type OrientationConstructor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };
export function useCaptureEngine({ damage, say, listenBody, stopVoice, onDebug, onPermissions, setFullscreen, vehicle = mock, initialBody }: { damage: string; mockFraming: Framing; say: (line: string) => Promise<void>; listenBody: () => Promise<string>; stopVoice: () => void; onBack: () => void; onDebug: (text: string) => void; onPermissions: (camera: PermissionState, motion: PermissionState) => void; setFullscreen: (value: boolean) => void; vehicle?: { make: string; model: string; car: string; carNumber: string; color: string }; initialBody?: BodyType }) {
  const [body, setBody] = useState<BodyType | null>(() => initialBody ?? bodyTypeFor(vehicle.make, vehicle.model));
  const [step, setStep] = useState<Step>(() => initialBody || bodyTypeFor(vehicle.make, vehicle.model) ? "permissions" : "body");
  const [camera, setCamera] = useState<PermissionState>("pending"); const [motion, setMotion] = useState<PermissionState>("pending"); const [location, setLocation] = useState<PermissionState>("pending");
  const [stream, setStream] = useState<MediaStream | null>(null); const streamRef = useRef<MediaStream | null>(null); const alive = useRef(true); const cancelProbe = useRef<(() => void) | null>(null);
  const [coverage, setCoverage] = useState(newCoverage); const [clips, setClips] = useState<Blob[]>([]); const [frames, setFrames] = useState<Frame[]>([]); const [report, setReport] = useState<DamageReport | null>(null); const [analysisError, setAnalysisError] = useState(false);
  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [damageSide, setDamageSide] = useState(() => /\b(rear|back)\b/i.test(damage) ? 4 : /\bleft\b/i.test(damage) ? 6 : /\bright\b/i.test(damage) ? 2 : 0);
  const closeups = frames.filter(frame => frame.closeup).length;
  useEffect(() => { alive.current = true; return () => { alive.current = false; cancelProbe.current?.(); streamRef.current?.getTracks().forEach(t => t.stop()); stopVoice(); setFullscreen(false); }; }, [stopVoice, setFullscreen]);
  useEffect(() => { onPermissions(camera, motion); }, [camera, motion, onPermissions]);
  useEffect(() => { let active = true; if (step === "body") { void (async () => { await say("Is your car a hatchback, a sedan, or an SUV?"); if (!active) return; const answer = await listenBody(); if (!active) return; const chosen = /hatchback/i.test(answer) ? "hatchback" : /sedan/i.test(answer) ? "sedan" : /\bs\s*u\s*v\b/i.test(answer) ? "suv" : null; if (chosen) { setBody(chosen); setStep("permissions"); } })(); } return () => { active = false; stopVoice(); }; }, [step, say, listenBody, stopVoice]);
  const go = useCallback((next: Step) => { setFullscreen(next === "record" || next === "review" || next === "timeout"); setStep(next); }, [setFullscreen]);
  useEffect(() => { let active = true; if (step === "permissions" && camera === "allowed" && motion === "allowed") void say("Great. Let's begin.").then(() => { if (active && alive.current) go("landscape"); }); return () => { active = false; }; }, [step, camera, motion, go, say]);
  const allowCamera = async () => {
    try { const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } }, audio: false });
      if (!alive.current) { next.getTracks().forEach(t => t.stop()); return; }
      streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = next; setStream(next); setCamera("allowed");
      next.getVideoTracks()[0]?.addEventListener("ended", () => { if (alive.current && streamRef.current === next) { streamRef.current = null; setCamera("denied"); setStream(null); go("permissions"); } });
    } catch { if (alive.current) setCamera("denied"); }
  };
  const allowMotion = async () => {
    try {
      const ctor = window.DeviceOrientationEvent as OrientationConstructor | undefined;
      if (!ctor) throw new Error("unavailable");
      if (ctor.requestPermission && await ctor.requestPermission() !== "granted") throw new Error("denied");
      // A granted browser API is not proof that a sensor exists. Wait for usable data.
      await new Promise<void>((resolve, reject) => {
        const cleanup = () => { window.removeEventListener("deviceorientation", receive); window.clearTimeout(timer); cancelProbe.current = null; };
        const receive = (event: DeviceOrientationEvent) => { if (event.alpha !== null) { cleanup(); resolve(); } };
        const timer = window.setTimeout(() => { cleanup(); reject(new Error("unavailable")); }, 2500);
        cancelProbe.current = () => { cleanup(); reject(new Error("cancelled")); };
        window.addEventListener("deviceorientation", receive);
      });
      if (alive.current) setMotion("allowed");
    } catch (error) { if (alive.current && !(error instanceof Error && error.message === "cancelled")) setMotion("denied"); }
  };
  const allowLocation = () => { if (!navigator.geolocation) { setLocation("denied"); return; } navigator.geolocation.getCurrentPosition(result => { if (alive.current) { setPosition({ latitude: result.coords.latitude, longitude: result.coords.longitude }); setLocation("allowed"); } }, () => { if (alive.current) setLocation("denied"); }, { timeout: 8000 }); };
  const submit = async () => { try { setAnalysisError(false); const next = buildReport(await new MockAnalyzer().detect(frames), frames); if (alive.current) { setReport(next); streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; setStream(null); setCamera("pending"); go("result"); } } catch { setAnalysisError(true); } };
  const review = useCallback((next: Coverage, clip: Blob, selected: Frame[]) => { stopVoice(); setCoverage(next); setClips(old => [...old, clip]); setFrames(old => [...old, ...selected]); go("review"); }, [go, stopVoice]);
  const cancel = useCallback(() => { stopVoice(); setCoverage(newCoverage()); setClips([]); setFrames([]); go("permissions"); }, [go, stopVoice]);
  const timeout = useCallback(() => { stopVoice(); setCoverage(newCoverage()); setClips([]); setFrames([]); go("timeout"); }, [go, stopVoice]);
  const landscapeReady = useCallback(() => go("record"), [go]);
  const retry = () => { setCoverage(retryCoverage(coverage)); go("landscape"); };
  const result = outcome(coverage);
  const chooseBody = (type: BodyType) => { stopVoice(); setBody(type); setStep("permissions"); };
  const useManual = () => { cancelProbe.current?.(); setMotion("manual"); onDebug("Manual side selection"); };
  const proceed = () => { stopVoice(); go("landscape"); };
  const missedSides = missingSides(coverage);
  return { body, step, camera, motion, location, damageSide, setDamageSide, stream, coverage, clips, frames, report, analysisError, position, closeups, result, missedSides, vehicle, chooseBody, useManual, proceed, allowCamera, allowMotion, allowLocation, go, landscapeReady, review, cancel, timeout, retry, submit };
}
