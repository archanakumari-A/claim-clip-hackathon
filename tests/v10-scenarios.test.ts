import { strict as assert } from "node:assert";
import { handleTurn } from "../src/engine/conversation/understand";
import { newConversation } from "../src/engine/conversation/slots";
import { cleanDate } from "../src/engine/conversation/clean";
import { contextualMeaning } from "../src/engine/conversation/contextual";

// Mock the backend's validated Gnani-shaped adapter result, not the user's key.
const saved = globalThis.fetch;
let facts: Record<string, string> = {};
let nextMissing: string | null = "injuries";
let reply = "I'm sorry. Is everyone okay?";
globalThis.fetch = async () => new Response(JSON.stringify({ facts, impliedFacts: {}, nextMissing, reply }), { status: 200 });
const run = (text: string, state = newConversation()) => handleTurn(state, text);

// 1, 6: facts in a single long turn, and only missing facts are requested.
facts = { injuries: "okay", what_happened: "Car hit while parked", damage: "dent on the bumper", when: "yesterday", where: "HSR Layout", drivable: "yes", car_location: "with me" };
let turn = await run("My parked car got hit, nobody was inside, yesterday in HSR Layout, dent on the bumper, it's with me and drivable");
assert.equal(turn.state.question, "confirm");
facts = { injuries: "okay", what_happened: "Car hit while parked", when: "yesterday", where: "HSR Layout" }; nextMissing = "damage"; reply = "I'm sorry. What damage do you see?";
turn = await run("My parked car was hit yesterday in HSR Layout, nobody was inside and I am worried"); assert.equal(turn.state.question, "damage");
// 2–5: safety and one-word answers.
facts = {}; nextMissing = "injuries"; reply = "I'm sorry. Is everyone okay?";
turn = await run("I met with an accident"); assert.equal(turn.state.question, "injuries");
facts = { injuries: "hurt" }; turn = await run("Someone is hurt"); assert.equal(turn.state.question, "emergency"); assert.match(turn.spoken, /112/);
turn = await run("Someone is hurt and the car is on fire"); assert.equal(turn.state.question, "emergency"); assert.match(turn.spoken, /112/);
turn = await run("किसी को चोट लगी है"); assert.equal(turn.state.question, "emergency");
assert.equal(contextualMeaning("injuries", "किसी को चोट नहीं लगी"), "okay");
facts = { injuries: "unsure" }; turn = await run("I'm not sure if anyone is hurt"); assert.equal(turn.state.question, "unsure");
facts = { injuries: "okay" }; turn = await run("yes", { ...newConversation(), question: "injuries" }); assert.equal(turn.state.slots.injuries, "okay");
// 7–9: garage, dates and a targeted correction.
facts = { car_location: "garage", drivable: "no" }; nextMissing = "injuries";
turn = await run("The car can't move, it was towed to a garage"); assert.equal(turn.state.slots.drivable, "no"); assert.equal(turn.state.slots.car_location, "garage");
assert.equal(cleanDate("4 days ago"), "4 days ago"); assert.equal(cleanDate("last week"), "Last week");
const full = { ...newConversation(), question: "correction" as const, slots: { ...newConversation().slots, injuries: "okay" as const, what_happened: "Car hit while parked", damage: "Dent on the front bumper", when: "Yesterday", where: "HSR Layout", car_location: "with me" as const, drivable: "yes" as const } };
facts = { damage: "dent on the rear bumper" }; nextMissing = null; reply = "I've changed that. Is that right?";
turn = await run("Actually it was the rear bumper, not the front", full); assert.equal(turn.state.slots.damage, "Dent on the rear bumper"); assert.equal(turn.state.slots.what_happened, full.slots.what_happened);
// 10–12, 15–16, 19–20: explicit safety/FAQ and handoff behavior.
for (const text of ["How much will I get?", "Is this covered?", "How long will it take?"]) assert.match((await run(text)).spoken, /surveyor/i);
assert.match((await run("I don't want to do a video")).spoken, /draft|person/i);
assert.equal((await run("Talk to a person")).state.question, "handoff");
for (const text of ["theft", "flood", "fire"]) assert.equal((await run(text)).state.question, "handoff");
facts = { injuries: "okay", what_happened: "Car involved in a collision" }; nextMissing = "damage"; reply = "I'm sorry. What damage do you see?";
for (const text of ["A car hit mine and drove away", "Another car was damaged in the collision"]) {
  const incident = await run(text); assert.equal(incident.state.question, "damage");
}
facts = { what_happened: "Car involved in a collision" }; nextMissing = "injuries"; reply = "मुझे अफसोस है। क्या सब ठीक हैं?";
turn = await run("meri gaadi ko kisi ne maar di"); assert.equal(turn.state.question, "injuries"); assert.match(turn.spoken, /क्या सब ठीक हैं/);
facts = {}; nextMissing = "injuries"; reply = "I'm sorry. Is everyone okay?";
let unclear = await run("hmm"); unclear = await run("hmm", unclear.state); assert.equal(unclear.state.unclearCount, 2); assert.match(unclear.spoken, /tap/i);
assert.match((await run("Are you a real person?")).spoken, /AI assistant/i);
assert.equal((await run("This is a different car")).state.question, "handoff");
// 13 is represented by Permissions UI and 17 by silence.test.ts; real device behavior needs integration testing.
assert.equal(contextualMeaning("injuries", "सब ठीक हैं"), "okay");
assert.equal(contextualMeaning("confirm", "हाँ"), "yes");
assert.equal(contextualMeaning("ready", "नहीं"), "no");
globalThis.fetch = saved;
console.log("v10 scenario branch tests passed (voice and permission UI scenarios need integration tests)");
