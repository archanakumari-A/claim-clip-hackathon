import { strict as assert } from "node:assert";
import { TurnBuffer, turnSilenceMs } from "../src/engine/speech/turnBuffer";
import { factList, newConversation } from "../src/engine/conversation/slots";
import { handleTurn } from "../src/engine/conversation/understand";

const buffer = new TurnBuffer();
const pieces = [
  "I was on my way back yesterday in HSR Layout and I had stopped for a while, and then another car hit my parked car, which was quite a surprise.",
  "I looked around and nobody was inside, thankfully, and although I was a little shaken I could see a dent on the front bumper.",
  "After talking to the other driver for a while I brought the car home, the car is with me and I can drive it."
];
buffer.add({ text: "I was on my way", final: false });
buffer.add({ text: pieces[0], final: true });
buffer.add({ text: "I looked around", final: false });
buffer.add({ text: pieces[1], final: true });
buffer.add({ text: pieces[2], final: true });
assert.equal(buffer.text(), pieces.join(" "));
assert.equal(turnSilenceMs("story"), 2000);
assert.equal(turnSilenceMs("opening"), 2000);
assert.equal(turnSilenceMs("drivable"), 1200);
const restarted = new TurnBuffer();
restarted.add({ text: "a first phrase", final: false });
restarted.endSession();
restarted.add({ text: "a second phrase", final: true });
assert.equal(restarted.text(), "a first phrase a second phrase");

const savedFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new Error("offline"); };
const turn = await handleTurn(newConversation(), buffer.text());
assert.deepEqual(Object.entries(factList(turn.state.slots)).filter(([, value]) => !value), []);
assert.equal(turn.state.question, "confirm");
assert.match(turn.spoken, /Is that right\?$/);

// A partial damage fact is completed later, without erasing the known type.
let partial = await handleTurn(newConversation(), "Nobody was hurt, my car was hit and has a dent.");
assert.equal(factList(partial.state.slots).damage_type, "Dent");
partial = await handleTurn(partial.state, "front bumper");
assert.equal(factList(partial.state.slots).damage_type, "Dent");
assert.equal(factList(partial.state.slots).damage_part, "front bumper");

let sent: { state: { history: { text: string; question: string }[] } } | undefined;
globalThis.fetch = async (_input, init) => {
  sent = JSON.parse(String(init?.body));
  return new Response(JSON.stringify({ facts: { when: "", where: "" }, impliedFacts: {}, nextMissing: "when", reply: "When did it happen?" }));
};
const prior = partial.state.slots.damage;
partial = await handleTurn(partial.state, "yesterday");
assert.equal(partial.state.slots.damage, prior);
assert.equal(sent?.state.history.length, 2);
assert.equal(sent?.state.history[0].text, "Nobody was hurt, my car was hit and has a dent.");
globalThis.fetch = savedFetch;
console.log("Joined turns and eight-fact collection tests passed");
