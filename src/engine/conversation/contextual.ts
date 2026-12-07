import type { Question } from "./slots";

export type Meaning = "yes" | "no" | "okay" | "hurt" | "unsure" | "with me" | "garage" | "unclear";
export function contextualMeaning(question: Question, input: string): Meaning {
  const t = input.toLowerCase().replace(/[’]/g, "'").replace(/\bcan not\b/g, "cannot");
  const negative = /\b(?:no|nope|not|cannot|can't|cant|won't|wont|unable|never|doesn't|doesnt|isn't|isnt|nahi|nahin)\b|नहीं|नही/u;
  const yes = /\b(?:yes|yeah|yep|yup|sure|correct|right|okay|ok|fine|absolutely|indeed|exactly|that's right|that is right|go ahead|haan|han|ha|theek)\b|हाँ|हां|जी|ठीक/u;
  if (question === "drivable") {
    if (/\b(?:tow(?:ed|ing)?|broken down|stuck|engine problem|wheel (?:is |was )?damaged|airbag (?:opened|deployed)|not moving|not drivable|not driveable|doesn't start|doesnt start|won't start|wont start)\b/.test(t)) return "no";
    if (/\b(?:drive|driven|drivable|driveable|runs|running|starts|moving|drove|good condition)\b/.test(t)) return negative.test(t) ? "no" : "yes";
    return negative.test(t) ? "no" : yes.test(t) ? "yes" : "unclear";
  }
  if (question === "injuries" || question === "unsure") {
    if (/पता नहीं|नहीं पता|पक्का नहीं|not sure|unsure/.test(t)) return "unsure";
    if (/(?:कोई|किसी को).*(?:नहीं|नही).*(?:चोट|घायल)|(?:चोट|घायल).*(?:नहीं|नही)|(?:सब|सभी).*(?:ठीक|सुरक्षित)/u.test(t)) return "okay";
    if (/(?:चोट|घायल)/u.test(t) && !negative.test(t)) return "hurt";
    if (/\b(?:not sure|unsure|don't know|dont know|uncertain)\b/.test(t)) return "unsure";
    if (/\b(?:nobody|no one|noone|none|not anyone)\b.*\b(?:hurt|injured|injuries|inside)\b|\b(?:not|no|without)\s+(?:hurt|injured|injuries)\b|\bunhurt\b/.test(t)) return "okay";
    if (/\b(?:hurt|injured|injury|injuries|bleeding|ambulance)\b/.test(t)) return "hurt";
    if (/\b(?:everyone|everybody|all|we|i)\b.*\b(?:fine|okay|ok|safe|alright|unharmed)\b/.test(t)) return negative.test(t) ? "hurt" : "okay";
    if (/\b(?:someone|somebody|a person|a passenger|the driver|i|we)\b.*\b(?:not|isn't|isnt|aren't|arent|wasn't|wasnt)\s+(?:okay|ok|fine|safe|alright)\b/.test(t)) return "hurt";
    return negative.test(t) ? "hurt" : yes.test(t) ? "okay" : "unclear";
  }
  if (question === "car_location") {
    const customerMatches = [...t.matchAll(/\b(?:with me|with us|with you|with the customer|at home|at the spot|parked here|it(?:'s| is) here|my house|my place|my driveway|outside my house|parked at home|in my possession)\b/g)];
    const garageMatches = [...t.matchAll(/\b(?:garage|workshop|mechanic|service cent(?:er|re))\b/g)];
    const customer = customerMatches[customerMatches.length - 1]; const garage = garageMatches[garageMatches.length - 1];
    const customerValid = customer && !/\b(?:not|isn't|isnt|wasn't|wasnt)\s*$/.test(t.slice(Math.max(0, customer.index - 12), customer.index));
    const garageValid = garage && !/\b(?:not|isn't|isnt|wasn't|wasnt)\s+(?:at |in |with )?(?:the |a |my )?$/.test(t.slice(Math.max(0, garage.index - 28), garage.index));
    if (customerValid && (!garageValid || customer.index > garage.index)) return "with me";
    if (garageValid) return "garage";
    return "unclear";
  }
  if (question === "confirm" || question === "ready") {
    if (/\b(?:later|not now|not yet)\b/.test(t)) return "no";
    if (negative.test(t) || /\b(?:wrong|incorrect|actually|instead|change|correction|not right)\b/.test(t)) return "no";
    return yes.test(t) || /\b(?:that's correct|that is correct|sounds good|you got it|all correct|let's start|lets start|start)\b/.test(t) ? "yes" : "unclear";
  }
  return "unclear";
}
