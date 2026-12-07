import { strict as assert } from "node:assert";
import { SilenceClock } from "../src/engine/speech/silence";
import { loadDraft, saveDraft } from "../src/engine/conversation/draft";
import { newConversation, resumeQuestion } from "../src/engine/conversation/slots";

const originalSet = globalThis.setTimeout, originalClear = globalThis.clearTimeout;
let now = 0, id = 0;
const timers = new Map<number, { at: number; fn: () => void }>();
globalThis.setTimeout = ((fn: () => void, delay: number) => { const n = ++id; timers.set(n, { at: now + delay, fn }); return n; }) as typeof setTimeout;
globalThis.clearTimeout = ((n: number) => timers.delete(n)) as typeof clearTimeout;
function advance(ms: number) { const target = now + ms; for (;;) { const next = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break; now = next[1].at; timers.delete(next[0]); next[1].fn(); } now = target; }
const prompts: string[] = [];
const clock = new SilenceClock(kind => prompts.push(kind), () => now);
clock.start(); advance(8000); assert.deepEqual(prompts, ["gentle"]);
advance(5000); clock.start(); advance(12000); assert.deepEqual(prompts, ["gentle", "check"]);
clock.start(); advance(10000); assert.deepEqual(prompts, ["gentle", "check", "draft"]);
clock.stop();
const resetPrompts: string[] = []; const resetClock = new SilenceClock(kind => resetPrompts.push(kind), () => now);
resetClock.start(); advance(7000); resetClock.words(); advance(8000); assert.deepEqual(resetPrompts, ["gentle"]); resetClock.start(); resetClock.words(); advance(8000); assert.deepEqual(resetPrompts, ["gentle"]); resetClock.stop();
globalThis.setTimeout = originalSet; globalThis.clearTimeout = originalClear;
const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { setItem: (key: string, value: string) => store.set(key, value), getItem: (key: string) => store.get(key) ?? null } });
const state = { ...newConversation(), question: "car_location" as const, slots: { ...newConversation().slots, drivable: "yes" as const } };
assert.equal(saveDraft(state), true); assert.deepEqual(loadDraft(), state); assert.match(resumeQuestion(loadDraft()!), /car with you/i);
console.log("Silence and draft tests passed");
