import { useCallback, useEffect, useRef, useState } from "react";
import type { OrbState } from "../ui/components/Orb";
import { en } from "../config/locales/en";
import { voiceConfig } from "../config/voice";
import { newConversation, questionLine, resumeQuestion, factList, type Conversation } from "./conversation/slots";
import { cleanStory, cleanDamage, cleanDate, cleanPlace, partialDamage } from "./conversation/clean";
import { mock } from "../config/mock";
import { demoBody, demoClaim, demoVehicle, surveyOptions } from "../config/demoData";
import { BrowserVoice } from "./speech/BrowserVoice";
import { GnaniVoice } from "./speech/GnaniVoice";
import type { VoiceProvider } from "./speech/VoiceProvider";
import { shouldIgnoreEcho } from "./speech/echo";
import { VoiceLevel } from "./speech/level";
import { SilenceClock } from "./speech/silence";
import { TurnBuffer, turnSilenceMs } from "./speech/turnBuffer";
import { loadDraft, saveDraft } from "./conversation/draft";
import { handleTurn, detectIntent, type Intent } from "./conversation/understand";
import type { Framing } from "../capture/logic/framing";
import type { PermissionState } from "../capture/ui/Permissions";

type Screen = "consent" | "welcome" | "conversation" | "handoff" | "video" | "permission" | "draft";
type TurnState = "IDLE" | "BOT_SPEAKING" | "WAITING" | "LISTENING" | "THINKING";
let voice: VoiceProvider = new BrowserVoice();
const choices: Partial<Record<Conversation["question"], string[]>> = {
  injuries: ["Everyone is okay", "Someone is hurt", "Not sure"], emergency: ["Continue", "Call a person"],
  drivable: ["Yes, it can be driven", "No, it can't"], car_location: ["With me", "At a garage"], confirm: ["Yes, that's right", "No, change something"], ready: ["Yes, I'll allow", "Not now"],
};

export function useAppEngine() {
  const [launch] = useState(() => surveyOptions(window.location.search));
  const [surveyMode, setSurveyMode] = useState(launch.survey);
  const [screen, setScreen] = useState<Screen>(() => launch.survey ? "video" : "consent");
  const [previous, setPrevious] = useState<Screen>("consent");
  const [conversation, setConversation] = useState(() => launch.survey ? demoClaim() : newConversation());
  const [orb, setOrb] = useState<OrbState>("idle");
  const [level, setLevel] = useState(0); const [quiet, setQuiet] = useState(false); const [speechPulse, setSpeechPulse] = useState(0); const [talking, setTalking] = useState(false);
  const [typed, setTyped] = useState("");
  const [backup, setBackup] = useState(false);
  const [message, setMessage] = useState("");
  const [backupAvailable, setBackupAvailable] = useState(false);
  const [hasDraft, setHasDraft] = useState(() => !!loadDraft());
  const [draftSaved, setDraftSaved] = useState(true);
  const [committed, setCommitted] = useState("—");
  const [debugOpen, setDebugOpen] = useState(launch.debug);
  const [cameraStatus, setCameraStatus] = useState<PermissionState>("pending"); const [motionStatus, setMotionStatus] = useState<PermissionState>("pending");
  const isiPhone = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [echoGuard, setEchoGuard] = useState(true);
  const [debugState, setDebugState] = useState<TurnState>("IDLE");
  const [lastHeard, setLastHeard] = useState("");
  const [joinedText, setJoinedText] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const [lastQuestion, setLastQuestion] = useState(""); const [meaning, setMeaning] = useState("—");
  const [recognitionError, setRecognitionError] = useState("");
  const [intent, setIntent] = useState<Intent>("unclear");
  const [understandingSource, setUnderstandingSource] = useState("—");
  const [provider, setProvider] = useState("browser");
  const [providerInfo, setProviderInfo] = useState<{ voice?: string; queue?: number; usage?: { tokens: number; last: number; latency_ms: number; last_error: string } }>({});
  const [captureDebug, setCaptureDebug] = useState("MOCK framing · not started");
  const [captureFullscreen, setCaptureFullscreen] = useState(false);
  const mockFraming: Framing = "good";
  const stateRef = useRef(conversation);
  const turn = useRef(0);
  const phase = useRef<TurnState>("IDLE");
  const lastSpoken = useRef("");
  const voiceChoice = useRef("");
  const echoEnabled = useRef(true);
  const requestRef = useRef<AbortController | null>(null);
  const playRef = useRef<(line: string, delay?: number) => void>(() => {});
  const listenRef = useRef<(token: number) => void>(() => {});
  const submitRef = useRef<(text: string) => void>(() => {});
  const meter = useRef(new VoiceLevel()); const lastQuestionRef = useRef("");
  const silence = useRef<SilenceClock | null>(null); const speechEnded = useRef(0);
  const checkingPresence = useRef(false);
  const nudgeRef = useRef<(kind: "gentle" | "check" | "draft") => void>(() => {});

  const setPhase = (value: TurnState) => { phase.current = value; setDebugState(value); setOrb(value === "BOT_SPEAKING" ? "speaking" : value === "LISTENING" ? "listening" : value === "THINKING" ? "thinking" : "idle"); };
  const stop = useCallback(() => { turn.current++; silence.current?.stop(); silence.current = null; requestRef.current?.abort(); requestRef.current = null; phase.current = "IDLE"; voice.stop(); meter.current.stop(); setLevel(0); setQuiet(false); setTalking(false); setDebugState("IDLE"); setOrb("idle"); }, []);
  const captureSay = useCallback(async (line: string) => { try { await voice.speak(line, voiceConfig.language, voiceChoice.current); } catch { /* Speech is optional if unavailable. */ } }, []);
  const captureStopVoice = useCallback(() => { voice.stop(); }, []);
  const capturePermissions = useCallback((camera: PermissionState, motion: PermissionState) => { setCameraStatus(camera); setMotionStatus(motion); }, []);
  const captureListenBody = useCallback(async () => { try { for await (const result of voice.listen(voiceConfig.language)) if (result.final) return result.text; } catch { /* The body-type chips remain available. */ } return ""; }, []);
  useEffect(() => { const currentMeter = meter.current; return () => { silence.current?.stop(); requestRef.current?.abort(); voice.stop(); currentMeter.stop(); }; }, []);
  useEffect(() => { let active = true; void fetch("/api/voice/config").then(r => r.ok ? r.json() : null).then(data => { if (!active || !data) return; if (data.provider === "gnani" && phase.current === "IDLE") { voice.stop(); voice = new GnaniVoice(); setProvider("gnani"); } setProviderInfo(data); }).catch(() => {}); return () => { active = false; }; }, []);
  useEffect(() => { if (!debugOpen) return; void fetch("/api/voice/config").then(r => r.ok ? r.json() : null).then(data => { if (data) setProviderInfo(data); }).catch(() => {}); }, [debugOpen, understandingSource, debugState]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key.toLowerCase() === "d" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement) && !(event.target instanceof HTMLSelectElement)) setDebugOpen(open => !open); };
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth?.getVoices().filter(v => /^(en|hi)(-|$)/i.test(v.lang)) ?? []);
    update(); synth?.addEventListener("voiceschanged", update); window.addEventListener("keydown", key);
    return () => { synth?.removeEventListener("voiceschanged", update); window.removeEventListener("keydown", key); };
  }, []);

  submitRef.current = (text: string) => {
    if (!text.trim()) return;
    if (checkingPresence.current && /^(?:yes|yeah|yep|i(?:'m| am) here|carry on|go ahead|continue|please continue)[.!\s]*$/i.test(text.trim())) { checkingPresence.current = false; stop(); playRef.current(questionLine(stateRef.current)); return; }
    checkingPresence.current = false;
    setLastHeard(text); setJoinedText(text); setLastQuestion(lastQuestionRef.current || questionLine(stateRef.current)); setCommitted("no"); stop(); setTyped(""); setMessage("");
    const before = stateRef.current;
    setIntent(detectIntent(text)); setPhase("THINKING"); const token = turn.current; const controller = new AbortController(); requestRef.current = controller; const started = Date.now();
    void handleTurn(stateRef.current, text, controller.signal).then(result => {
      if (token !== turn.current || controller.signal.aborted) return;
      requestRef.current = null; stateRef.current = result.state; setConversation(result.state); if (Object.values(factList(result.state.slots)).some(value => !value)) setShowSummary(false); setCommitted(JSON.stringify(before.slots) !== JSON.stringify(result.state.slots) || before.question !== result.state.question || before.confirmed !== result.state.confirmed ? "yes" : "no"); setIntent(result.intent); setUnderstandingSource(result.source === "model" ? "LLM" : result.source === "offline" ? "keywords" : result.source); setMeaning(result.meaning ?? result.intent); if ((result.state.unclearCount ?? 0) >= 2 && !choices[result.state.question]) { setBackupAvailable(true); setBackup(true); }
      if (before.question === "ready" && result.meaning === "no") { showDraft(result.spoken); return; }
      if (result.state.question === "video") { const next = { ...result.state, question: "ready" as const }; stateRef.current = next; setConversation(next); const speechToken = ++turn.current; setPhase("BOT_SPEAKING"); void voice.speak(result.spoken, voiceConfig.language, voiceChoice.current).catch(() => {}).then(() => { if (speechToken === turn.current) { setPhase("IDLE"); setScreen("video"); } }); return; }
      if (result.state.question === "handoff") { setPrevious("conversation"); setScreen("handoff"); }
      playRef.current(result.spoken, Math.max(0, 400 - (Date.now() - started)));
    });
  };

  listenRef.current = async (token: number) => {
    if (token !== turn.current) return;
    setPhase("LISTENING"); setRecognitionError(""); silence.current?.start();
    let lastSound = 0; let lastPresence = 0;
    void meter.current.start((value, silent) => { if (token === turn.current && phase.current === "LISTENING") { setLevel(value); setQuiet(silent); if (value > .06) { lastSound = Date.now(); if (lastSound - lastPresence > 1000) { silence.current?.words(); lastPresence = lastSound; } } } }).then(() => { if (token === turn.current && phase.current === "LISTENING") meter.current.ding(); });
    let failures = 0; let timer = 0; let finished = false; const buffer = new TurnBuffer(); const threshold = turnSilenceMs(stateRef.current.question);
    const endTurn = () => {
      if (token !== turn.current || phase.current !== "LISTENING" || finished) return;
      const remaining = threshold - (Date.now() - lastSound); if (lastSound && remaining > 0) { schedule(remaining); return; }
      finished = true; const answer = buffer.text();
      voice.stop(); meter.current.stop(); setLevel(0); setQuiet(false);
      if (answer) submitRef.current(answer);
      else { setPhase("IDLE"); setBackupAvailable(true); }
    };
    const schedule = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(endTurn, ms); };
    while (token === turn.current && phase.current === "LISTENING" && !finished) {
      let gotResult = false;
      try {
        for await (const result of voice.listen(voiceConfig.language)) {
          if (token !== turn.current || phase.current !== "LISTENING" || finished) break;
          const text = result.text.trim(); if (!text) continue;
          if (result.final) setLastHeard(text);
          if (echoEnabled.current && shouldIgnoreEcho(text, lastSpoken.current, false, Date.now() - speechEnded.current, true)) { setRecognitionError("echo ignored"); continue; }
          if (/[\p{L}\p{N}]/u.test(text)) silence.current?.words();
          gotResult = true; buffer.add({ text, final: result.final }); schedule(threshold);
        }
      } catch (error) {
        if (token !== turn.current || finished) break;
        const reason = error instanceof Error ? error.message : "unknown"; setRecognitionError(reason);
        if (reason === "not-allowed" || reason === "service-not-allowed") { window.clearTimeout(timer); stop(); setMessage(en.ui.denied); setBackupAvailable(true); return; }
        if (reason === "unsupported") { window.clearTimeout(timer); stop(); setMessage(en.ui.noVoice); setBackupAvailable(true); return; }
      }
      if (token !== turn.current || finished) break;
      buffer.endSession();
      if (gotResult) failures = 0;
      else if (!buffer.text() && ++failures >= 2) setBackupAvailable(true);
      if (!gotResult) await new Promise<void>(resolve => window.setTimeout(resolve, 250));
    }
    window.clearTimeout(timer);
  };

  playRef.current = (line: string, delay = 0) => {
    voice.stop(); checkingPresence.current = false; silence.current?.stop(); silence.current = new SilenceClock(kind => nudgeRef.current(kind)); const token = ++turn.current; setPhase(delay ? "THINKING" : "BOT_SPEAKING");
    const play = () => {
      if (token !== turn.current) return;
      voice.stop(); setPhase("BOT_SPEAKING"); lastSpoken.current = line; lastQuestionRef.current = line;
      const terminal = stateRef.current.question === "video" || stateRef.current.question === "handoff";
      const events = { start: () => { if (token === turn.current) { setTalking(true); setSpeechPulse(n => n + 1); } }, boundary: () => { if (token === turn.current) setSpeechPulse(n => n + 1); }, end: () => { if (token === turn.current) setTalking(false); } };
      const speak = async () => { const intro = "Thank you for telling me all that. Let me quickly sum it up, so I know I've got it right."; if (line.startsWith(intro)) { await voice.speak(intro, voiceConfig.language, voiceChoice.current, events); await new Promise<void>(resolve => window.setTimeout(resolve, 400)); if (token !== turn.current) return; const summary = stateRef.current.summary; if (summary && line.includes(summary)) { await voice.speak(summary, voiceConfig.language, voiceChoice.current, { ...events, start: () => { if (token === turn.current) setShowSummary(true); events.start(); } }); if (token !== turn.current) return; await voice.speak("Is that right?", voiceConfig.language, voiceChoice.current, events); } else await voice.speak(line.slice(intro.length).trim(), voiceConfig.language, voiceChoice.current, events); } else await voice.speak(line, voiceConfig.language, voiceChoice.current, events); };
      void speak().then(() => {
        if (token !== turn.current) return;
        speechEnded.current = Date.now();
        if (terminal) { setPhase("IDLE"); return; }
        if ((stateRef.current.unclearCount ?? 0) >= 2) { setPhase("IDLE"); return; }
        setPhase("WAITING"); window.setTimeout(() => { if (turn.current === token && phase.current === "WAITING") void listenRef.current(token); }, 700);
      }).catch(() => { if (token === turn.current) { setPhase("IDLE"); setMessage(en.ui.speechUnavailable); setBackupAvailable(true); setBackup(true); } });
    };
    if (delay) window.setTimeout(play, delay); else play();
  };

  const showDraft = (line: string) => {
    stop(); const saved = saveDraft(stateRef.current); setDraftSaved(saved); setHasDraft(saved); setScreen("draft");
    void voice.speak(saved ? line : "I couldn't save your draft on this device. Please keep this page open to continue.", voiceConfig.language, voiceChoice.current).catch(() => {});
  };
  nudgeRef.current = kind => {
    if (phase.current !== "LISTENING") return;
    if (kind === "draft") { showDraft("I haven't heard anything, so I'll keep your claim saved as a draft. You can continue from here whenever you're ready."); return; }
    if (kind === "check") checkingPresence.current = true;
    const token = ++turn.current; voice.stop(); meter.current.stop(); setLevel(0); setQuiet(false); setPhase("BOT_SPEAKING");
    const line = kind === "gentle" ? "Take your time. I'm here." : "Are you still there? Should I carry on?";
    void voice.speak(line, voiceConfig.language, voiceChoice.current, { start: () => { if (turn.current === token) { setTalking(true); setSpeechPulse(n => n + 1); } }, boundary: () => { if (turn.current === token) setSpeechPulse(n => n + 1); }, end: () => { if (turn.current === token) setTalking(false); } }).catch(() => {}).then(() => { if (turn.current === token) { speechEnded.current = Date.now(); void listenRef.current(token); } });
  };

  const start = () => { stop(); const fresh = newConversation(); stateRef.current = fresh; setConversation(fresh); setShowSummary(false); setJoinedText(""); setScreen("conversation"); setBackup(false); setBackupAvailable(false); setMessage(""); playRef.current(questionLine(fresh)); };
  const resume = () => { const draft = !draftSaved ? stateRef.current : loadDraft(); if (!draft) { setMessage("This draft is no longer available on this device."); return; } stop(); stateRef.current = draft; setConversation(draft); setShowSummary(draft.question === "confirm" && Object.values(factList(draft.slots)).every(Boolean)); setScreen("conversation"); setBackup(false); setBackupAvailable(false); setMessage(""); playRef.current(`Welcome back. We were talking about your claim. ${resumeQuestion(draft)}`); };
  const handoff = () => { stop(); setPrevious(screen); setScreen("handoff"); };
  const slots = conversation.slots;
  const rows: { key: string; label: string; value: string }[] = [];
  if (Object.values(slots).some(v => v && v !== "unknown")) rows.push({ key: "car", label: "Car (sample policy)", value: `${mock.car} · ${mock.carNumber}` });
  if (cleanStory(slots.what_happened)) rows.push({ key: "what_happened", label: "What happened", value: cleanStory(slots.what_happened) });
  if (partialDamage(slots.damage)) rows.push({ key: "damage", label: "Damage", value: cleanDamage(slots.damage) || partialDamage(slots.damage) });
  if (cleanDate(slots.when)) rows.push({ key: "when", label: "When", value: cleanDate(slots.when) });
  if (cleanPlace(slots.where, true)) rows.push({ key: "where", label: "Where", value: cleanPlace(slots.where, true) });
  if (slots.injuries) rows.push({ key: "injuries", label: "Everyone okay", value: slots.injuries === "okay" ? slots.occupants === "nobody" ? "Yes, nobody was inside" : "Yes, everyone is okay" : slots.injuries === "hurt" ? "Someone is hurt" : "Not sure" });
  if (slots.car_location || slots.drivable) rows.push({ key: "car_location", label: "Car now", value: [slots.car_location === "garage" ? "At a garage" : slots.car_location === "with me" ? "With you" : "", slots.drivable === "yes" ? "can be driven" : slots.drivable === "no" ? "cannot be driven" : ""].filter(Boolean).join(", ") });
  const activeChoices = conversation.question === "correction" && conversation.correctionTarget ? choices[conversation.correctionTarget === "injuries" || conversation.correctionTarget === "drivable" || conversation.correctionTarget === "car_location" ? conversation.correctionTarget : "correction"] ?? [] : choices[conversation.question] ?? [];

  const backupChoices = conversation.question === "correction" ? conversation.correctionTarget === "injuries" ? ["Everyone is okay", "Someone is hurt"] : conversation.correctionTarget === "drivable" ? ["Yes", "No"] : conversation.correctionTarget === "car_location" ? ["With me", "At a garage"] : [] : choices[conversation.question] ?? [];
  const knownFacts = { question: conversation.question, correctionTarget: conversation.correctionTarget, unclearCount: conversation.unclearCount, facts: factList(slots) };
  const submit = (text: string) => submitRef.current(text);
  const listen = () => { if (phase.current === "LISTENING" || phase.current === "THINKING") return; stop(); setMessage(""); silence.current = new SilenceClock(kind => nudgeRef.current(kind)); void listenRef.current(turn.current); };
  const toggleBackup = () => { stop(); setBackup(!backup); };
  const endCall = () => showDraft("No problem. I've saved everything, you can continue any time.");
  const micRetry = () => { setScreen("conversation"); stop(); void listenRef.current(turn.current); };
  const micFallback = () => { setScreen("conversation"); setBackup(true); };
  const handoffBack = () => { stop(); setScreen(previous); if (previous === "conversation") playRef.current(questionLine(stateRef.current)); };
  const videoBack = () => { stop(); if (surveyMode) { setSurveyMode(false); setScreen("consent"); return; } setScreen("conversation"); const next = { ...stateRef.current, question: "ready" as const }; stateRef.current = next; setConversation(next); const token = turn.current; window.setTimeout(() => { if (turn.current === token) playRef.current(questionLine(next)); }, 0); };
  const selectVoice = (value: string) => { voiceChoice.current = value; setSelectedVoice(value); };
  const changeEcho = (value: boolean) => { echoEnabled.current = value; setEchoGuard(value); };
  return { screen, orb, level, quiet, speechPulse, talking, typed, setTyped, backup, message, backupAvailable, hasDraft, draftSaved, debugOpen, setDebugOpen, cameraStatus, motionStatus, isiPhone, voices, selectedVoice, echoGuard, debugState, lastHeard, joinedText, showSummary, lastQuestion, meaning, committed, recognitionError, intent, understandingSource, provider, providerInfo, captureDebug, setCaptureDebug, captureFullscreen, mockFraming, slots, rows, activeChoices, backupChoices, knownFacts, captureSay, captureStopVoice, capturePermissions, captureListenBody, setCaptureFullscreen, surveyMode, launch, demoBody, demoVehicle, mock, start, resume, handoff, setScreen, submit, listen, toggleBackup, endCall, micRetry, micFallback, handoffBack, videoBack, selectVoice, changeEcho };
}
