import { strict as assert } from "node:assert";
import { advance, completePhoto, goBack, initialEngine, lineFor, matchChoice } from "../src/engine/conversation/engine";

assert.equal(matchChoice("safety", "no nobody is hurt"), "okay");
assert.equal(matchChoice("safety", "yes someone is injured"), "hurt");
assert.equal(matchChoice("incident", "damaged but no accident"), "noAccident");
assert.equal(matchChoice("drive", "I cannot drive it"), "towing");

let s = initialEngine();
s = advance(s, "not sure"); assert.equal(s.node, "unsure");
s = advance(s, "no"); assert.equal(s.node, "hurt");
s = advance(s, "I'll continue"); assert.equal(s.node, "car");
s = advance(s, "yes this one"); assert.equal(s.node, "incident");
s = advance(s, "accident"); assert.equal(s.node, "story");
s = advance(s, "I was driving yesterday and scraped the bumper against a pillar."); assert.equal(s.node, "dateConfirm");
s = advance(s, "yes"); assert.equal(s.node, "drive"); assert.equal(s.claim.when.toLowerCase(), "yesterday");
s = advance(s, "I need towing"); assert.equal(s.node, "location"); assert.equal(s.claim.drivable, false); assert.equal(s.claim.towing, true);
s = advance(s, "at a garage"); assert.equal(s.node, "garageName");
s = advance(s, "sample garage"); assert.equal(s.node, "licence"); assert.equal(s.claim.garage, "sample garage");
s = completePhoto(s); assert.equal(s.node, "done"); assert.equal(goBack(s).node, "licence");

s = initialEngine();
for (const text of ["no", "yes", "accident", "I scraped my bumper on a pillar while leaving the parking lot", "today", "yes", "I was", "safe to drive", "with me", "use my location"]) s = advance(s, text);
assert.equal(s.node, "addressConfirm"); assert.match(lineFor(s), /Embassy Meadows/);
s = advance(s, "yes"); assert.equal(s.node, "licence");
s = advance(s, "send me the link"); assert.equal(s.node, "done");

s = initialEngine(); s = advance(s, "yes"); s = advance(s, "call me"); assert.equal(s.node, "handoff");
s = initialEngine(); s = advance(s, "talk to a person"); assert.equal(s.node, "handoff");
s = initialEngine(); s = advance(s, "I'm busy"); assert.equal(s.node, "later");
s = initialEngine(); s = advance(s, "no"); s = advance(s, "different"); s = advance(s, "M H zero one A B one two three four"); assert.equal(s.claim.carNumber, "MH01AB1234"); assert.equal(s.node, "carConfirm");
console.log("Engine branch tests passed");
