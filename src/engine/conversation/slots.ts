import { en } from "../../config/locales/en";
import { voiceConfig } from "../../config/voice";
import { mock } from "../../config/mock";
import { contextualMeaning } from "./contextual";
import { cleanDamage, cleanDate, cleanPlace, cleanStory, partialDamage, damageParts } from "./clean";

export type Slots = { injuries: "okay" | "hurt" | "unsure" | null; what_happened: string; damage: string; occupants: "nobody" | "occupied" | "unknown"; when: string; where: string; drivable: "yes" | "no" | null; car_location: "with me" | "garage" | null };
export type Question = "opening" | "injuries" | "emergency" | "unsure" | "story" | "damage" | "when" | "where" | "drivable" | "car_location" | "confirm" | "correction" | "ready" | "video" | "handoff";
export type Conversation = { slots: Slots; question: Question; confirmed: boolean; ack: number; history?: { question: Question; text: string }[]; correctionTarget?: keyof Slots; injuryAcknowledged?: boolean; pendingCorrection?: string; unclearCount?: number; summary?: string; lastReply?: string; notes?: Partial<Record<keyof Slots, string>>; correctionConfirm?: boolean };
export const emptySlots = (): Slots => ({ injuries: null, what_happened: "", damage: "", occupants: "unknown", when: "", where: "", drivable: null, car_location: null });
export const newConversation = (): Conversation => ({ slots: emptySlots(), question: "opening", confirmed: false, ack: 0 });
export function factList(s: Slots) {
  const damage = damageParts(s.damage);
  return { car_with: s.car_location, who_hurt: s.injuries === "unsure" ? null : s.injuries, what_happened: cleanStory(s.what_happened) || null, damage_type: damage.type ?? null, damage_part: damage.part ?? null, when: cleanDate(s.when) || null, where: cleanPlace(s.where, true) || null, drivable: s.drivable };
}

// English-only offline fallback. Positional yes/no is resolved using the active question.
export function extractSlots(text: string, currentSlots: Slots): Slots {
  const s = { ...currentSlots }; const t = text.trim();
  if (/\b(?:nobody|no one|no ?body)\s+(?:was\s+)?(?:inside|in the car)\b/i.test(t)) { s.occupants = "nobody"; s.injuries = "okay"; }
  if (/\b(?:no ?one|nobody|none|not anyone) (?:was |is |got )?(?:hurt|injured)|\b(?:everyone|everybody|we(?:'re| are)?|all of us) (?:is |are )?(?:fine|okay|ok|safe|unhurt)\b/i.test(t)) s.injuries = "okay";
  else if (/\b(?:someone|somebody|anyone|person|people|driver|passenger|i|he|she|they) (?:was |is |got |am )?(?:hurt|injured|bleeding)\b|\bserious injur/i.test(t)) s.injuries = "hurt";
  else if (/\b(?:not sure|unsure|don't know|dont know)\b/i.test(t)) s.injuries = "unsure";
  const date = t.match(/\b(?:yesterday(?:\s+(?:evening|morning|afternoon|night))?|today(?:\s+(?:evening|morning|afternoon))?|last night|this morning|\d{1,2}(?:st|nd|rd|th)(?:\s+\w+)?|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\b/i);
  if (date) s.when = date[0];
  const place = t.match(/\b(?:near|at|in)\s+((?!(?:(?:a|an|the|my)\s+)?(?:pole|wall|car|garage|workshop|parking|pillar|hospital|accident|home)\b)[a-z][a-z\s.-]*?)(?=\s+(?:and|when|but|yesterday|today|last night|this morning|my car|the car|i was)\b|[,!?]|$)/i);
  if (place) s.where = place[1].trim();
  if (/\b(?:driv(?:e|en|able)|driveable|running condition|good condition|towing|towed|broken down)\b/i.test(t)) { const m = contextualMeaning("drivable", t); if (m === "yes" || m === "no") s.drivable = m; }
  if (/\b(?:with me|with us|with the customer|at home|at the spot|parked here|it(?:'s| is) here|garage|workshop|service cent(?:er|re))\b/i.test(t)) { const m = contextualMeaning("car_location", t); if (m === "with me" || m === "garage") s.car_location = m; }
  const damage = t.match(/\b(?:(?:front|rear|back|left|right)\s+)?(?:bumper|door|mirror|headlight|tail ?light|fender|bonnet)\b[^,.!?]{0,30}\b(?:dent\w*|scratch\w*|crack\w*|broken|damaged)\b|\b(?:dent\w*|scratch\w*|crack\w*)\b(?:\s+(?:on|in|to|the|my|a|front|rear|back|left|right|car|bumper|door|mirror|fender)){0,7}/i);
  if (damage) s.damage = damage[0].trim();
  if (/\bparked\b/i.test(t) && /\b(?:hit|struck)\b/i.test(t)) s.what_happened = /\b(?:another|someone(?:'s)?|other)\b/i.test(t) ? "hit by another car while parked" : "hit while parked";
  else if (/\b(accident|collision|crash(?:ed)?|hit|struck|scraped|scratch(?:ed)?|dent(?:ed)?|pole|pillar|wall|flood(?:ed)?|stolen|rear|front|bump(?:ed)?|damaged|vandalised|vandalized)\b/i.test(t)) s.what_happened = t.slice(0, 140);
  return s;
}
const affirm = /\b(yes|yeah|yep|correct|right|sure|ready|okay|ok|fine)\b/i;
const negative = /\b(no|nope|wrong|incorrect|not right)\b/i;
const asks: Record<string, string> = { injuries: en.voice.injuries, story: en.voice.story, damage: "What part of the car is damaged, and is it a dent, scratch or something else?", when: en.voice.when, where: en.voice.where, drivable: en.voice.drivable, car_location: en.voice.carLocation, correction: en.voice.correction, ready: en.voice.ready, emergency: en.voice.hurt, unsure: en.voice.unsure };
export function summarySentence(s: Slots): string { return `Your ${mock.car}: ${cleanStory(s.what_happened).toLowerCase()}, with ${cleanDamage(s.damage).toLowerCase()}, ${cleanDate(s.when).toLowerCase()} in ${cleanPlace(s.where, true)}, ${s.injuries === "okay" ? "everyone safe" : "someone hurt"}, and the car ${s.car_location === "garage" ? "at a garage" : "with you"} and ${s.drivable === "yes" ? "drivable" : "not drivable"}.`; }
export function confirmation(s: Slots): string { return `Thank you for telling me all that. Let me quickly sum it up, so I know I've got it right. ${summarySentence(s)} Is that right?`; }
export function nextQuestion(s: Slots): Question { if (!s.injuries) return "injuries"; if (s.injuries === "hurt") return "emergency"; if (s.injuries === "unsure") return "unsure"; if (!cleanStory(s.what_happened)) return "story"; if (!cleanDamage(s.damage)) return "damage"; if (!cleanDate(s.when)) return "when"; if (!cleanPlace(s.where, true)) return "where"; if (!s.drivable) return "drivable"; if (!s.car_location) return "car_location"; return "confirm"; }
export function questionLine(state: Conversation): string { if (state.question === "opening") return en.voice.opening.replace("{name}", voiceConfig.name); if (state.question === "confirm") return confirmation(state.slots); if (state.question === "damage") { const d = damageParts(state.slots.damage); if (d.type && !d.part) return "Which part of the car is damaged?"; if (d.part && !d.type) return "Is it a dent, scratch or another kind of damage?"; } return asks[state.question] ?? ""; }
export function resumeQuestion(state: Conversation): string {
  const short: Partial<Record<Question, string>> = { opening: "What happened?", injuries: "Is everyone safe?", story: "What happened?", when: "When did it happen?", where: "Where did it happen?", drivable: "Can the car be driven?", car_location: "Is the car with you or at a garage?", confirm: "Are the details I've noted correct?", correction: "What should I change?", ready: "May I ask for permission to use your camera and motion sensor for the video?" };
  return short[state.question] ?? questionLine(state);
}
export function processAnswer(state: Conversation, text: string): { state: Conversation; spoken: string } {
  const q = state.question; const t = text.trim(); const slots = extractSlots(t, state.slots);
  const date = cleanDate(t), place = cleanPlace(t, q === "where"), story = cleanStory(t), damage = cleanDamage(t);
  slots.when = date || slots.when; slots.where = place || slots.where; slots.what_happened = story || state.slots.what_happened; slots.damage = damage || partialDamage(t) || slots.damage;
  if (q === "correction" && !damage && partialDamage(t)) slots.damage = cleanDamage(`${state.slots.damage.split(" on ")[0]} ${t}`) || state.slots.damage;
  if (q === "opening" && /\baccident\b/i.test(t) && !story && !slots.injuries) return { state: { ...state, question: "injuries" }, spoken: en.voice.accident };
  if (q !== "correction") { const combined = cleanDamage(`${state.slots.damage} ${slots.damage} ${t}`); if (combined) slots.damage = combined; }
  if (q !== "correction" && q !== "confirm") {
    const currentKey = q === "story" ? "what_happened" : q === "unsure" || q === "emergency" ? "injuries" : q;
    for (const key of Object.keys(slots) as (keyof Slots)[]) if (key !== currentKey && state.slots[key] && state.slots[key] !== "unknown" && !(key === "damage" && !cleanDamage(state.slots.damage))) Object.assign(slots, { [key]: state.slots[key] });
  }
  if (q === "correction" && state.pendingCorrection && /^(?:yes|yeah|yep|correct|right|okay|ok)[.!]?$/i.test(t)) return processAnswer({ ...state, pendingCorrection: undefined }, state.pendingCorrection);
  if (/\b(talk to a person|agent|human|claim handler)\b/i.test(t)) return { state: { ...state, question: "handoff" }, spoken: en.voice.handoff };
  if (/\b(repeat|say again)\b/i.test(t)) return { state, spoken: questionLine(state) };
  if (q === "injuries" && slots.injuries !== "unsure") {
    if (/\b(no one|nobody|none)\b.*\b(hurt|injur)/i.test(t) || /\b(?:not|no) (?:hurt|injured|injuries)\b/i.test(t)) slots.injuries = "okay";
    else if (/\bhurt|injur|ambulance/i.test(t)) slots.injuries = "hurt";
    else if (/^no\b/i.test(t)) slots.injuries = "hurt";
    else if (affirm.test(t)) slots.injuries = "okay";
  }
  if (q === "unsure" && (/\b(?:everyone|all|we)\b.*\b(?:okay|fine|safe)\b/i.test(t) || /^(?:yes|yeah|okay|fine)\b/i.test(t))) slots.injuries = "okay";
  if (q === "emergency") {
    if (/continue|carry on|proceed/i.test(t)) { slots.injuries = "hurt"; const next = nextQuestion({ ...slots, injuries: "okay" }); const updated = { ...state, slots, question: next, injuryAcknowledged: true }; return { state: updated, spoken: questionLine(updated) }; }
    if (/person|call|connect|yes/i.test(t)) return { state: { ...state, slots, question: "handoff" }, spoken: en.voice.handoff };
    return { state, spoken: en.voice.hurt };
  }
  if (q === "drivable" && slots.drivable === state.slots.drivable) { if (negative.test(t)) slots.drivable = "no"; else if (affirm.test(t)) slots.drivable = "yes"; }
  if (q === "car_location" && !slots.car_location) { if (/garage|workshop/i.test(t)) slots.car_location = "garage"; else if (/with me|home|with us/i.test(t)) slots.car_location = "with me"; }
  const meaning = contextualMeaning(q, t);
  if (q === "drivable") slots.drivable = meaning === "yes" || meaning === "no" ? meaning : state.slots.drivable;
  if (q === "injuries" || q === "unsure") slots.injuries = meaning === "okay" || meaning === "hurt" || meaning === "unsure" ? meaning : state.slots.injuries;
  if (q === "car_location") slots.car_location = meaning === "garage" || meaning === "with me" ? meaning : state.slots.car_location;
  if (q === "correction" && state.correctionTarget) {
    const key = state.correctionTarget;
    if (key === "what_happened") slots.what_happened = cleanStory(t) || state.slots.what_happened;
    if (key === "damage") slots.damage = cleanDamage(t) || cleanDamage(`${partialDamage(state.slots.damage).split(" on ")[0]} ${t}`) || state.slots.damage;
    if (key === "when") slots.when = cleanDate(t) || state.slots.when;
    if (key === "where") slots.where = cleanPlace(t, true) || state.slots.where;
    if (key === "injuries") { const m = contextualMeaning("injuries", t); slots.injuries = m === "okay" || m === "hurt" || m === "unsure" ? m : state.slots.injuries; }
    if (key === "drivable") { const m = contextualMeaning("drivable", t); slots.drivable = m === "yes" || m === "no" ? m : state.slots.drivable; }
    if (key === "car_location") { const m = contextualMeaning("car_location", t); slots.car_location = m === "garage" || m === "with me" ? m : state.slots.car_location; }
  }
  if (q === "correction" && !state.correctionTarget && /\b(?:back|rear)\b/i.test(t) && /\bfront\b/i.test(state.slots.what_happened)) slots.what_happened = state.slots.what_happened.replace(/\bfront\b/i, "back");
  if (q === "correction" && !state.correctionTarget && /\bfront\b/i.test(t) && /\b(?:back|rear)\b/i.test(state.slots.what_happened)) slots.what_happened = state.slots.what_happened.replace(/\b(?:back|rear)\b/i, "front");
  if (q === "confirm") {
    if (negative.test(t) || /\b(?:actually|instead|correction|change)\b/i.test(t)) {
      const detail = t.replace(/^\s*(?:no|nope|wrong|incorrect)[,\s]+/i, "").trim();
      const updated = { ...state, slots: state.slots, question: "correction" as const, pendingCorrection: detail.length > 2 ? detail : undefined };
      return { state: updated, spoken: en.voice.correction };
    }
    if (affirm.test(t)) { const missing = nextQuestion(state.slots); if (missing !== "confirm") { const updated = { ...state, question: missing, confirmed: false }; return { state: updated, spoken: questionLine(updated) }; } const updated = { ...state, slots, confirmed: true, question: "ready" as const }; return { state: updated, spoken: en.voice.ready }; }
    return { state, spoken: en.voice.unclear };
  }
  if (q === "ready") { if (affirm.test(t)) return { state: { ...state, question: "video" }, spoken: en.voice.videoUnavailable }; return { state, spoken: en.voice.unclear }; }
  const changed = JSON.stringify(slots) !== JSON.stringify(state.slots);
  if (!changed) return { state, spoken: q === "unsure" ? en.voice.unsure : en.voice.unclear };
  const next = nextQuestion(state.injuryAcknowledged && slots.injuries === "hurt" ? { ...slots, injuries: "okay" } : slots); const ack = state.ack + 1;
  const updated: Conversation = { ...state, slots, question: next, ack, correctionTarget: undefined, pendingCorrection: undefined };
  if (next === "emergency" || next === "unsure") return { state: updated, spoken: questionLine(updated) };
  if (q === "correction" && next === "confirm") {
    const changedKey = (Object.keys(slots) as (keyof Slots)[]).find(key => slots[key] !== state.slots[key]);
    const value = changedKey ? slots[changedKey] : "";
    const spokenValue = changedKey === "drivable" ? value === "yes" ? en.voice.canDrive : en.voice.cannotDrive : value === "okay" ? en.notes.okay : value === "hurt" ? en.notes.hurt : value ?? "";
    return { state: updated, spoken: en.voice.correctionConfirm.replace("{value}", spokenValue) };
  }
  if (q === "opening" && slots.what_happened && next === "injuries") return { state: updated, spoken: en.voice.accident };
  const prefix = q === "story" ? en.voice.storyThanks : q === "injuries" && slots.injuries === "okay" ? en.voice.relief : [en.voice.ackOkay, en.voice.ackGotIt, en.voice.ackThanks, en.voice.ackUnderstand][state.ack % 4];
  return { state: updated, spoken: `${prefix} ${questionLine(updated)}` };
}
