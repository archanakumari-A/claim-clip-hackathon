import { mock } from "../../config/mock";
import { emptySlots, nextQuestion, type Conversation, type Question } from "./slots";

const key = "claim-owner-draft-v1";
const questions: Question[] = ["opening", "injuries", "emergency", "unsure", "story", "damage", "when", "where", "drivable", "car_location", "confirm", "correction", "ready"];
export function saveDraft(state: Conversation): boolean {
  try { const { history: _history, ...conversation } = state; void _history; localStorage.setItem(key, JSON.stringify({ version: 1, conversation, car: mock.car })); return true; } catch { return false; }
}
export function loadDraft(): Conversation | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    const state = data?.conversation;
    if (data?.version !== 1 || data.car !== mock.car || !state || !questions.includes(state.question) || !state.slots || typeof state.slots !== "object") return null;
    const s = state.slots;
    if (![null, "okay", "hurt", "unsure"].includes(s.injuries) || ![null, "yes", "no"].includes(s.drivable) || ![null, "with me", "garage"].includes(s.car_location) || !["unknown", "nobody", "occupied"].includes(s.occupants) || ![s.what_happened, s.damage, s.when, s.where].every(v => typeof v === "string")) return null;
    const slots = { ...emptySlots(), ...s }; const missing = nextQuestion(slots);
    const safeState = { ...state }; delete safeState.notes; delete safeState.history;
    return { ...safeState, slots, ...(state.question === "confirm" && missing !== "confirm" ? { question: missing, confirmed: false } : {}) } as Conversation;
  } catch { return null; }
}
