import { strict as assert } from "node:assert";
import { demoBody, demoClaim, demoVehicle, surveyOptions } from "../src/config/demoData";
import { factList } from "../src/engine/conversation/slots";

assert.deepEqual(surveyOptions("?token=secret&start=survey&car=suv&debug=1"), { survey: true, body: "suv", debug: true });
for (const body of ["suv", "hatchback", "sedan"]) assert.equal(surveyOptions(`?start=survey&car=${body}`).body, body);
assert.deepEqual(surveyOptions("?token=secret&car=unknown&debug=0"), { survey: false, body: undefined, debug: false });
const claim = demoClaim();
assert.equal(claim.slots.damage, "Dent on the rear bumper");
assert.equal(claim.slots.when, "Yesterday");
assert.equal(claim.slots.where, "HSR Layout");
assert.equal(claim.slots.car_location, "with me");
assert.equal(claim.slots.drivable, "yes");
assert.equal(factList(claim.slots).who_hurt, "okay");
assert.equal(claim.confirmed, true);
assert.equal(demoBody, "sedan");
assert.equal(demoVehicle.car, "Swift Dzire");
assert.equal(demoVehicle.customer, "Rohan Mehta");
console.log("Survey launch and fictional claim tests passed");
