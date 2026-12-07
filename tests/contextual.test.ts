import { strict as assert } from "node:assert";
import { contextualMeaning, type Meaning } from "../src/engine/conversation/contextual";
import { handleTurn } from "../src/engine/conversation/understand";
import { newConversation, type Question } from "../src/engine/conversation/slots";
import { shouldIgnoreEcho } from "../src/engine/speech/echo";

const cases: [Question, Meaning, string[]][] = [
  ["drivable", "yes", ["yes", "yeah", "it can be driven", "can be driven", "can drive", "drivable", "it's drivable", "it runs", "running", "it starts", "I drove it here", "it's fine to drive", "I can drive it", "I drove it home", "moving", "okay to drive"]],
  ["drivable", "no", ["no", "not drivable", "can't be driven", "cannot be driven", "can't drive", "doesn't start", "won't start", "not moving", "towed", "needs towing", "broken down", "stuck", "engine problem", "wheel is damaged", "airbag opened", "unable to drive"]],
  ["injuries", "okay", ["yes", "yeah", "everyone is okay", "we are fine", "everybody is safe", "no one is hurt", "nobody was injured", "no injuries", "I am unhurt", "all of us are alright"]],
  ["injuries", "hurt", ["no", "someone is hurt", "a passenger is injured", "I am bleeding", "we need an ambulance", "there is an injury", "the driver is hurt", "he is injured", "everyone is not okay", "someone is not safe"]],
  ["unsure", "okay", ["yes", "yeah", "everyone is okay", "we are fine", "everybody is safe", "no one is hurt", "nobody was injured", "no injuries", "I am unhurt", "all of us are alright"]],
  ["car_location", "with me", ["with me", "with us", "at home", "my house", "my place", "my driveway", "outside my house", "parked at home", "in my possession", "it's with me"]],
  ["car_location", "garage", ["at a garage", "at the garage", "it's at a workshop", "in a garage", "the mechanic has it", "at the service centre", "in the service center", "garage", "workshop", "left it at the garage"]],
  ["confirm", "yes", ["yes", "yeah", "yep", "correct", "that's right", "that is right", "exactly", "sounds good", "you got it", "all correct"]],
  ["confirm", "no", ["no", "nope", "wrong", "incorrect", "not right", "not correct", "that's not right", "change something", "actually no", "instead"]],
  ["ready", "yes", ["yes", "yeah", "yep", "correct", "that's right", "that is right", "exactly", "sounds good", "go ahead", "let's start"]],
  ["ready", "no", ["no", "nope", "not now", "wrong", "incorrect", "not ready", "can't", "cannot", "unable", "won't"]],
];
for (const [question, expected, phrases] of cases) for (const phrase of phrases) assert.equal(contextualMeaning(question, phrase), expected, `${question}: ${phrase}`);
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async () => { throw new Error("offline"); };
const s = { ...newConversation(), question: "drivable" as const, slots: { ...newConversation().slots, injuries: "okay" as const, what_happened: "Car hit while parked", damage: "Dent on the rear bumper", when: "yesterday", where: "HSR Layout" } };
const accepted = await handleTurn(s, "it can be driven");
assert.equal(accepted.state.slots.drivable, "yes"); assert.equal(accepted.state.question, "car_location");
for (const phrase of ["the car is in drivable condition", "it can be driven", "in good condition", "running condition", "it is okay to drive"]) {
  assert.equal(shouldIgnoreEcho(phrase, "Is the car in a condition to be driven?", false, 700, true), false);
  const turn = await handleTurn(s, phrase); assert.equal(turn.state.slots.drivable, "yes", phrase); assert.equal(turn.state.question, "car_location", phrase);
}
const locationState = { ...s, question: "car_location" as const, slots: { ...s.slots, drivable: "yes" as const } };
for (const phrase of ["the car is with me", "with me", "with us", "at home", "at the spot", "with the customer", "parked here", "it's here", "at the garage", "at the workshop", "in the service centre", "towed to a garage"]) {
  assert.equal(shouldIgnoreEcho(phrase, "Where is the car right now? With you, or already at a garage?", false, 700, true), false);
  const turn = await handleTurn(locationState, phrase); assert.equal(turn.state.slots.car_location, /garage|workshop|centre/.test(phrase) ? "garage" : "with me", phrase); assert.equal(turn.state.slots.drivable, "yes", phrase); assert.equal(turn.state.question, "confirm", phrase);
}
assert.equal(shouldIgnoreEcho("with you or already at a garage", "With you or already at a garage", true, 0, false), true);
assert.equal(shouldIgnoreEcho("with you or already at a garage", "With you or already at a garage", false, 601, false), false);
const earlier = await handleTurn({ ...newConversation(), question: "story", slots: { ...newConversation().slots, injuries: "okay" } }, "Yesterday near Andheri my car hit a pole and it is drivable, with me.");
assert.equal(earlier.state.slots.drivable, "yes"); assert.equal(earlier.state.slots.car_location, "with me"); assert.notEqual(earlier.state.question, "drivable"); assert.notEqual(earlier.state.question, "car_location");
const first = await handleTurn(s, "hmm"); assert.match(first.spoken, /towed/); assert.equal(first.state.unclearCount, 1);
const second = await handleTurn(first.state, "hmm"); assert.equal(second.spoken, "You can also just tap."); assert.equal(second.state.unclearCount, 2);
const selected = await handleTurn(second.state, "No, it can't"); assert.equal(selected.state.slots.drivable, "no"); assert.equal(selected.state.question, "car_location");
globalThis.fetch = async () => new Response(JSON.stringify({ facts: {}, impliedFacts: {}, meaning: "yes", nextMissing: null, reply: "Okay." }));
const model = await handleTurn(s, "it can be driven"); assert.equal(model.source, "LLM"); assert.equal(model.state.question, "car_location");
globalThis.fetch = async () => new Promise<Response>(() => {});
const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 30);
const cancelled = await handleTurn(s, "it can be driven", controller.signal); clearTimeout(timer);
assert.equal(cancelled.spoken, ""); assert.equal(cancelled.source, "keywords");
globalThis.fetch = fetchOriginal;
console.log("Contextual answer tests passed");
