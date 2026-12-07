import { useState } from "react";
import { demoBody, demoClaim, demoVehicle } from "../config/demoData";
import { mock } from "../config/mock";
import { factList } from "./conversation/slots";
import type { useAppEngine } from "./useAppEngine";
import type { OrbState } from "../ui/components/Orb";
import type { BodyType } from "../config/bodyTypes";
import { newCoverage, type SectorStatus } from "../capture/logic/coverage";

export const MOCK_SCREENS = ["consent", "welcome", "conversation", "handoff", "permission", "draft", "body", "permissions", "landscape", "record", "review", "timeout", "result"] as const;
export type MockScreen = typeof MOCK_SCREENS[number];
export const MOCK_ORBS: OrbState[] = ["idle", "listening", "thinking", "speaking"];
const captureScreens: MockScreen[] = ["body", "permissions", "landscape", "record", "review", "timeout", "result"];

export function useMockEngine() {
  const [screen, setScreen] = useState<MockScreen>("consent");
  const [orb, setOrb] = useState<OrbState>("idle");
  const [body, setBody] = useState<BodyType>("sedan");
  const [scene, setScene] = useState<"initial" | "missed" | "progress" | "complete">("initial");
  const [typed, setTyped] = useState("");
  const [backup, setBackup] = useState(false);
  const [summary, setSummary] = useState(true);
  const slots = demoClaim().slots;
  const statuses: Record<typeof scene, SectorStatus[]> = {
    initial: Array(8).fill("unvisited"),
    missed: ["good", "unvisited", "unvisited", "unvisited", "unvisited", "unvisited", "unclear", "unclear"],
    progress: ["good", "unvisited", "unvisited", "unvisited", "unvisited", "good", "good", "good"],
    complete: Array(8).fill("good"),
  };
  const coverage = { ...newCoverage(), status: statuses[scene], current: scene === "missed" ? 6 : scene === "progress" ? 5 : 0, traveled: scene === "initial" ? 0 : -135 };
  const rows = [{ key: "car", label: "Car (sample policy)", value: `${mock.car} · ${mock.carNumber}` }, { key: "damage", label: "Damage", value: slots.damage }, { key: "when", label: "When", value: slots.when }, { key: "where", label: "Where", value: slots.where }];
  const noOp = () => {};
  const engine: ReturnType<typeof useAppEngine> = {
    screen: captureScreens.includes(screen) ? "video" : screen as "consent" | "welcome" | "conversation" | "handoff" | "permission" | "draft",
    orb, level: orb === "listening" ? .5 : 0, quiet: false, speechPulse: 0, talking: orb === "speaking", typed, setTyped, backup, message: "", backupAvailable: true, hasDraft: true, draftSaved: true,
    debugOpen: false, setDebugOpen: noOp, cameraStatus: "pending", motionStatus: "pending", isiPhone: false, voices: [], selectedVoice: "", echoGuard: true, debugState: "IDLE", lastHeard: "", joinedText: "", showSummary: summary, lastQuestion: "", meaning: "", committed: "no", recognitionError: "", intent: "unclear", understandingSource: "mock", provider: "mock", providerInfo: {}, captureDebug: "MOCK_ENGINE", setCaptureDebug: noOp, captureFullscreen: false,
    mockFraming: "good", slots, rows, activeChoices: [], backupChoices: [], knownFacts: { question: "ready", correctionTarget: undefined, unclearCount: 0, facts: factList(slots) },
    captureSay: async () => {}, captureStopVoice: noOp, capturePermissions: noOp, captureListenBody: async () => "", setCaptureFullscreen: noOp, surveyMode: false, launch: { survey: false, body, debug: false }, demoBody, demoVehicle, mock,
    start: () => setScreen("conversation"), resume: () => setScreen("conversation"), handoff: () => setScreen("handoff"), setScreen: value => { if (typeof value === "string") setScreen(value === "video" ? "permissions" : value); }, submit: () => { setSummary(true); setTyped(""); }, listen: () => setOrb("listening"), toggleBackup: () => setBackup(value => !value), endCall: () => setScreen("draft"), micRetry: () => setScreen("conversation"), micFallback: () => { setBackup(true); setScreen("conversation"); }, handoffBack: () => setScreen("conversation"), videoBack: () => setScreen("consent"), selectVoice: noOp, changeEcho: noOp,
  };
  return { engine, screen, setScreen, orb, setOrb, body, setBody, scene, setScene, coverage };
}
