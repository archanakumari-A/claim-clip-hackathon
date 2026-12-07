import { en } from "../../config/locales/en";
import { mock } from "../../config/mock";
import { confirmation, summarySentence, nextQuestion, processAnswer, questionLine, extractSlots, type Conversation, type Slots } from "./slots";
import { contextualMeaning, type Meaning } from "./contextual";
import { cleanDamage, cleanDate, cleanPlace, cleanStory, partialDamage } from "./clean";

export type Intent = "yes" | "no" | "unclear";
export function detectIntent(text: string): Intent {
  const t = text.toLowerCase().replace(/[’]/g, "'");
  if (/\b(no|nope|not now|later|wait|nahi|ruko)\b/.test(t)) return "no";
  if (/\b(yes|yeah|yep|yup|sure|okay|ok|ready|go ahead|let's start|lets start|let's go|lets go|haan|ha|haa ji|theek hai|start)\b/.test(t)) return "yes";
  return "unclear";
}
type Updates = Partial<Slots>;
export type Understanding = { facts: Updates; impliedFacts: Updates; nextMissing: string | null; reply: string; summary?: string; meaning?: Meaning; notes?: Partial<Record<keyof Slots, string>>; source: "model" | "offline" };
const keys = ["what_happened", "damage", "when", "where", "injuries", "car_location", "drivable", "occupants"] as const;
function validated(value: unknown): Updates {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>; const output: Record<string, string> = {};
  for (const key of keys) {
    const v = source[key]; if (typeof v !== "string" || !v.trim() || v.length > 200) continue;
    if (key === "injuries" && !["okay", "hurt", "unsure"].includes(v)) continue;
    if (key === "car_location" && !["with me", "garage"].includes(v)) continue;
    if (key === "drivable" && !["yes", "no"].includes(v)) continue;
    if (key === "occupants" && !["nobody", "occupied", "unknown"].includes(v)) continue;
    output[key] = v.trim();
  }
  return output as Updates;
}
export async function understand(transcript: string, state: Conversation, signal?: AbortSignal): Promise<Understanding> {
  const fallback = processAnswer(state, transcript);
  try {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 40000);
    const abort = () => controller.abort(); signal?.addEventListener("abort", abort, { once: true });
    let data: unknown;
    try { data = await Promise.race([(async () => { const response = await fetch("/api/understand", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify({ transcript, state: { slots: state.slots, history: state.history ?? [], question: state.question, correctionTarget: state.correctionTarget, lastReply: state.lastReply, car: mock.car } }) }); if (!response.ok) throw new Error("unavailable"); return response.json(); })(), new Promise<never>((_, reject) => { if (controller.signal.aborted || signal?.aborted) reject(new Error("cancelled")); else controller.signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true }); })]); }
    finally { clearTimeout(timer); signal?.removeEventListener("abort", abort); }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("invalid");
    const body = data as Record<string, unknown>;
    if (typeof body.reply !== "string" || !body.reply.trim() || body.reply.length > 400 || (body.reply.match(/\?/g)?.length ?? 0) > 1 || !body.facts || typeof body.facts !== "object" || !body.impliedFacts || typeof body.impliedFacts !== "object") throw new Error("invalid");
    const summary = typeof body.summary === "string" && /^your swift dzire\b/i.test(body.summary.trim()) && body.summary.trim().split(/\s+/).length < 30 && !/[?\n]/.test(body.summary) ? body.summary.trim() : undefined;
    const allowedMeanings: Meaning[] = ["yes", "no", "okay", "hurt", "unsure", "with me", "garage", "unclear"];
    const meaning = typeof body.meaning === "string" && allowedMeanings.includes(body.meaning as Meaning) ? body.meaning as Meaning : undefined;
    const notes: Partial<Record<keyof Slots, string>> = {};
    if (body.notes && typeof body.notes === "object" && !Array.isArray(body.notes)) for (const key of keys) { const value = (body.notes as Record<string, unknown>)[key]; if (typeof value === "string" && value.trim() && value.length <= 100) notes[key] = value.trim(); }
    return { facts: validated(body.facts), impliedFacts: validated(body.impliedFacts), nextMissing: typeof body.nextMissing === "string" ? body.nextMissing : null, reply: body.reply.trim(), summary, meaning, notes, source: "model" };
  } catch {
    return { facts: fallback.state.slots, impliedFacts: {}, nextMissing: fallback.state.question, reply: fallback.spoken, source: "offline" };
  }
}

export async function handleTurn(state: Conversation, transcript: string, signal?: AbortSignal): Promise<{ state: Conversation; spoken: string; intent: Intent; source: string; meaning?: string }> {
  const result = await handleTurnInner(state, transcript, signal);
  if (!signal?.aborted && state.question !== "video" && state.question !== "handoff") result.state = { ...result.state, history: [...(state.history ?? []), { question: state.question, text: transcript }] };
  return result;
}

async function handleTurnInner(state: Conversation, transcript: string, signal?: AbortSignal): Promise<{ state: Conversation; spoken: string; intent: Intent; source: string; meaning?: string }> {
  let intent = detectIntent(transcript);
  const q = state.question;
  if (q === "video" || q === "handoff") return { state, spoken: "", intent, source: "local" };
  // Prioritise explicit injury reports without waiting for a network request.
  const injury = contextualMeaning("injuries", transcript);
  if (q !== "emergency" && injury === "hurt" && /\b(?:hurt|injured|injury|injuries|bleeding|ambulance)\b|चोट|घायल/u.test(transcript.toLowerCase())) {
    const next: Conversation = { ...state, slots: { ...extractSlots(transcript, state.slots), injuries: "hurt" }, question: "emergency", injuryAcknowledged: false };
    return { state: next, spoken: questionLine(next), intent, source: "local", meaning: "hurt" };
  }
  const result = await understand(transcript, state, signal);
  if (signal?.aborted) return { state, spoken: "", intent, source: "keywords" };
  if (/\b(?:real person|are you (?:a )?human)\b/i.test(transcript)) return { state, spoken: "I'm an AI assistant, not a person. Would you like to speak to a person?", intent, source: "local" };
  if (/\b(?:different|wrong)\s+(?:car|vehicle|policy)\b|\b(?:this|my|it(?:'s| is))\s+(?:is\s+)?(?:an?\s+)?another\s+(?:car|vehicle|policy)\b/i.test(transcript)) return { state: { ...state, question: "handoff" }, spoken: "We'll need to check the car or policy. A person can help; this demo can't make calls.", intent, source: "local" };
  if (/\b(?:theft|stolen|flood|fire)\b/i.test(transcript)) return { state: { ...state, question: "handoff" }, spoken: "I'm sorry. A person can help with this claim; this demo can't connect a call.", intent, source: "local" };
  if (/\b(?:how much|covered|coverage|how long|how many days)\b/i.test(transcript)) return { state, spoken: "After the video there may be a rough estimate; a surveyor confirms the assessment and coverage. I can't promise an amount or time.", intent, source: "local" };
  if (/\b(?:don't|do not|won't|cannot|can't)\s+(?:want\s+)?(?:to\s+)?(?:do\s+)?(?:a\s+)?video\b/i.test(transcript)) return { state: { ...state, question: "ready" }, spoken: "No problem. We can save a draft, or you can talk to a person.", intent: "no", source: "local", meaning: "no" };
  if (q === "opening" && /\baccident\b/i.test(transcript) && !result.facts.injuries && !result.impliedFacts.injuries) return { state: { ...state, question: "injuries" }, spoken: en.voice.accident, intent, source: "local" };
  if (q === "emergency" || /\b(talk to a person|agent|human|claim handler|repeat|say again)\b/i.test(transcript)) { const local = processAnswer(state, transcript); return { ...local, intent, source: "keywords", meaning: intent }; }
  if (q !== "confirm" && q !== "correction" && q !== "ready" && /\b(?:actually|correction|instead|no,? it was)\b/i.test(transcript)) {
    const damage = transcript.match(/\b(?:rear|back|front|left|right)\s+(?:bumper|door|mirror|fender)\b/i);
    if (damage) { const nextDamage = cleanDamage(`${partialDamage(state.slots.damage)} ${damage[0]}`) || partialDamage(damage[0]); const next = { ...state, slots: { ...state.slots, damage: nextDamage }, notes: undefined }; return { state: next, spoken: `I've changed the damage to ${nextDamage}. ${questionLine(next)}`, intent, source: "keywords", meaning: "correction" }; }
  }
  const interpretationQuestion = q === "correction" && (state.correctionTarget === "drivable" || state.correctionTarget === "injuries" || state.correctionTarget === "car_location") ? state.correctionTarget : q;
  const contextual = ["drivable", "injuries", "unsure", "car_location", "confirm", "ready"].includes(interpretationQuestion);
  const factMeaning = interpretationQuestion === "drivable" ? result.facts.drivable ?? result.impliedFacts.drivable : interpretationQuestion === "injuries" || interpretationQuestion === "unsure" ? result.facts.injuries ?? result.impliedFacts.injuries : interpretationQuestion === "car_location" ? result.facts.car_location ?? result.impliedFacts.car_location : undefined;
  const valid = interpretationQuestion === "drivable" || interpretationQuestion === "confirm" || interpretationQuestion === "ready" ? ["yes", "no"] : interpretationQuestion === "injuries" || interpretationQuestion === "unsure" ? ["okay", "hurt", "unsure"] : ["with me", "garage"];
  let meaning: Meaning = contextualMeaning(interpretationQuestion, transcript);
  let source = "keywords";
  if (result.source === "model" && (valid.includes(result.meaning ?? "") || valid.includes(factMeaning ?? ""))) { meaning = (result.meaning && valid.includes(result.meaning) ? result.meaning : factMeaning) as Meaning; source = "LLM"; }
  const explicit = contextualMeaning(interpretationQuestion, transcript);
  if ((interpretationQuestion === "drivable" || interpretationQuestion === "car_location") && explicit !== "unclear" && explicit !== meaning) { meaning = explicit; source = "keywords"; }
  // Explicit negation of driveability must not be reversed by a model error.
  if (interpretationQuestion === "drivable" && contextualMeaning(interpretationQuestion, transcript) === "no" && /\b(?:not|no|cannot|can't|cant|won't|wont|unable|doesn't|doesnt)\b/i.test(transcript.replace(/[’]/g, "'"))) { meaning = "no"; source = "keywords"; }
  if (contextual && meaning === "unclear") {
    const count = (state.unclearCount ?? 0) + 1;
    const retry: Partial<Record<typeof q, string>> = { drivable: "Sorry, I want to be sure. Can you drive the car, or does it need to be towed?", injuries: "Sorry, I want to be sure. Is everyone safe, or is someone hurt?", unsure: "Sorry, I want to be sure. Is everyone safe, or is someone hurt?", car_location: "Sorry, is the car with you now, or at a garage?", confirm: "Sorry, are these details right, or should I change something?", ready: "Is it okay to ask for camera and motion sensor permission?" };
    const collected = { ...state.slots };
    if (q !== "confirm" && q !== "ready" && q !== "correction") {
      const proposals = { ...result.impliedFacts, ...result.facts };
      for (const key of keys) {
        const value = proposals[key];
        if (value && value !== "unknown" && (!collected[key] || collected[key] === "unknown")) Object.assign(collected, { [key]: value });
      }
      if (state.slots.damage && !cleanDamage(state.slots.damage) && proposals.damage) collected.damage = cleanDamage(`${state.slots.damage} ${proposals.damage}`) || state.slots.damage;
    }
    return { state: { ...state, slots: collected, unclearCount: count }, spoken: count >= 2 ? "You can also just tap." : retry[interpretationQuestion] ?? en.voice.unclear, intent: "unclear", source, meaning };
  }
  if (q === "confirm" || q === "ready") {
    intent = meaning === "yes" ? "yes" : "no";
    if (meaning === "yes") { const missing = nextQuestion(state.slots); if (q === "confirm" && missing !== "confirm") { const incomplete = { ...state, question: missing, confirmed: false }; return { state: incomplete, spoken: questionLine(incomplete), intent, source, meaning }; } return q === "confirm" ? { state: { ...state, question: "ready", confirmed: true, correctionConfirm: false, unclearCount: 0 }, spoken: en.voice.ready, intent, source, meaning } : { state: { ...state, question: "video", unclearCount: 0 }, spoken: "Thank you. I'll ask your phone for permission now.", intent, source, meaning }; }
    if (q === "ready") return { state: { ...state, unclearCount: 0 }, spoken: "No problem. I'll save your claim as a draft, and you can continue whenever you're ready, or you can talk to a person.", intent, source, meaning };
    const detail = transcript.replace(/^\s*(?:no|nope|wrong|incorrect)[,\s]+/i, "").trim();
    return { state: { ...state, question: "correction", pendingCorrection: detail.length > 2 ? detail : undefined, unclearCount: 0 }, spoken: en.voice.correction, intent, source, meaning };
  }
  if (result.source === "offline") {
    if (q === "correction" && /\b(rear|back|front)\b/i.test(transcript) && /\b(bumper|door|mirror|fender)\b/i.test(transcript)) {
      const match = transcript.match(/\b(rear|back|front)\s+(bumper|door|mirror|fender)\b/i);
      if (match) { const damage = cleanDamage(`${partialDamage(state.slots.damage).split(" on ")[0]} ${match[0]}`); if (damage) { const slots = { ...state.slots, damage }; const updated = { ...state, slots, pendingCorrection: undefined, question: nextQuestion(slots), correctionConfirm: true }; return { state: updated, spoken: en.voice.correctionConfirm.replace("{value}", damage), intent, source: "keywords", meaning: "understood" }; } }
    }
    const offline = processAnswer(state, transcript);
    if (state.correctionTarget) {
      const key = state.correctionTarget;
      offline.state.slots = { ...state.slots, [key]: offline.state.slots[key] };
      offline.state.question = nextQuestion(state.injuryAcknowledged && offline.state.slots.injuries === "hurt" ? { ...offline.state.slots, injuries: "okay" } : offline.state.slots);
    }
    if (offline.state.question === "confirm" && q !== "correction") { offline.spoken = confirmation(offline.state.slots); offline.state.summary = summarySentence(offline.state.slots); }
    if (offline.state.question === "confirm" && q === "correction") offline.state.correctionConfirm = true;
    else if (offline.state.question !== "confirm" && q === "opening" && offline.state.slots.occupants === "nobody") offline.spoken = `I'm glad nobody was inside. ${questionLine(offline.state)}`;
    if (offline.state.question === q && JSON.stringify(offline.state.slots) === JSON.stringify(state.slots)) { const count = (state.unclearCount ?? 0) + 1; offline.state.unclearCount = count; offline.spoken = count >= 2 ? "You can also just tap." : en.voice.unclear; }
    else offline.state.unclearCount = 0;
    offline.state.notes = undefined;
    return { ...offline, intent, source: "keywords", meaning: contextual ? meaning : (offline.state.question !== q ? "understood" : "unclear") };
  }
  const updates = { ...result.impliedFacts, ...result.facts };
  const local = processAnswer(state, transcript).state.slots;
  for (const key of keys) if (updates[key] === undefined && local[key] !== state.slots[key]) Object.assign(updates, { [key]: local[key] });
  if (updates.what_happened) updates.what_happened = cleanStory(updates.what_happened) || cleanStory(transcript) || state.slots.what_happened;
  if (updates.damage) updates.damage = cleanDamage(updates.damage) || cleanDamage(`${state.slots.damage} ${updates.damage}`) || cleanDamage(`${state.slots.damage} ${transcript}`) || partialDamage(updates.damage) || state.slots.damage;
  if (updates.when) updates.when = cleanDate(updates.when) || cleanDate(transcript) || state.slots.when;
  if (updates.where) updates.where = cleanPlace(updates.where, true) || cleanPlace(transcript, q === "where") || state.slots.where;
  if (q !== "correction") for (const key of keys) if (state.slots[key] && state.slots[key] !== "unknown" && key !== interpretationQuestion && !(key === "damage" && !cleanDamage(state.slots.damage))) delete updates[key];
  if (interpretationQuestion === "drivable" && (meaning === "yes" || meaning === "no")) updates.drivable = meaning;
  if ((interpretationQuestion === "injuries" || interpretationQuestion === "unsure") && (meaning === "okay" || meaning === "hurt" || meaning === "unsure")) updates.injuries = meaning;
  if (interpretationQuestion === "car_location" && (meaning === "garage" || meaning === "with me")) updates.car_location = meaning;
  if (state.correctionTarget) for (const key of keys) if (key !== state.correctionTarget && updates[key] !== undefined) delete updates[key];
  if (q === "correction" && !state.correctionTarget) {
    const changed = keys.filter(key => updates[key] !== undefined && updates[key] !== state.slots[key]);
    if (changed.length > 1) {
      const preferred = /\b(bumper|door|mirror|fender|damage|dent|scratch)\b/i.test(transcript) ? "damage" : changed[0];
      for (const key of keys) if (key !== preferred && updates[key] !== undefined) delete updates[key];
    }
  }
  const slots = { ...state.slots, ...updates };
  if (!contextual && q !== "correction" && JSON.stringify(slots) === JSON.stringify(state.slots)) { const count = (state.unclearCount ?? 0) + 1; return { state: { ...state, unclearCount: count }, spoken: count >= 2 ? "You can also just tap." : en.voice.unclear, intent, source: "LLM", meaning: "unclear" }; }
  if (q === "correction" && JSON.stringify(slots) === JSON.stringify(state.slots)) return { state: { ...state, question: "correction" }, spoken: en.voice.correction, intent, source: result.source };
  if (state.slots.injuries === "hurt" && !state.injuryAcknowledged) slots.injuries = "hurt";
  const next = nextQuestion(state.injuryAcknowledged && slots.injuries === "hurt" ? { ...slots, injuries: "okay" } : slots);
  const newState: Conversation = { ...state, slots, notes: undefined, question: next, correctionTarget: undefined, unclearCount: 0, ack: state.ack + 1, lastReply: result.reply };
  if (next === "emergency" || next === "unsure") return { state: newState, spoken: questionLine(newState), intent, source: result.source };
  if (next === "confirm") { newState.summary = summarySentence(slots); if (q === "correction") { const changed = keys.find(key => slots[key] !== state.slots[key]); newState.correctionConfirm = true; return { state: newState, spoken: en.voice.correctionConfirm.replace("{value}", changed ? String(slots[changed]) : "that"), intent, source: result.source }; } return { state: newState, spoken: confirmation(slots), intent, source: result.source }; }
  // The app, not the model, selects the missing fact so it cannot re-ask an answered one.
  const segments = result.reply.match(/[^.!?।]+[.!?।]?/g) ?? [];
  const safeReaction = segments.filter(part => !part.trim().endsWith("?")).join("").trim();
  const modelQuestion = segments.find(part => part.trim().endsWith("?"))?.trim();
  const expected = next === "story" ? "what_happened" : next;
  const prompt = result.nextMissing === expected && modelQuestion && !(next === "damage" && partialDamage(slots.damage)) ? modelQuestion : questionLine(newState);
  return { state: newState, spoken: safeReaction ? `${safeReaction} ${prompt}` : prompt, intent, source: contextual ? source : "LLM", meaning: contextual ? meaning : "understood" };
}
