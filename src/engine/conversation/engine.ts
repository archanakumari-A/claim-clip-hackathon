import { en } from "../../config/locales/en";
import { mock } from "../../config/mock";
import { getNode, type ChoiceId, type NodeId } from "./claimScript";

export type Details = { damage: boolean; how: boolean; when: boolean; who: boolean };
export type Claim = { injury: string; carNumber: string; story: string; details: Details; when: string; driving: string; drivable: boolean | null; towing: boolean; location: string; garage: string; address: string; rc: string; licence: string };
export type Engine = { node: NodeId; claim: Claim; history: { node: NodeId; claim: Claim }[]; pendingDate: string; rcFail: boolean; carFail: boolean; notice: string; invalid: boolean };
export const initialEngine = (): Engine => ({ node: "safety", claim: { injury: "", carNumber: mock.carNumber, story: "", details: { damage: false, how: false, when: false, who: false }, when: "", driving: "", drivable: null, towing: false, location: "", garage: "", address: "", rc: "", licence: "" }, history: [], pendingDate: "", rcFail: false, carFail: false, notice: "", invalid: false });
const lines = en.lines;
const digits: Record<string, string> = { "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine" };
export function spokenNumber(text: string) { return text.toUpperCase().split("").map(c => digits[c] ?? c).join(" "); }
export function lineFor(s: Engine): string {
  if (s.node === "done" && s.claim.location === "atGarage") return lines.garageDone;
  if (s.node === "carConfirm") return lines.carConfirm.replace("{number}", spokenNumber(s.claim.carNumber));
  if (s.node === "dateConfirm") return lines.dateConfirm.replace("{date}", s.pendingDate);
  if (s.node === "addressConfirm") return lines.addressConfirm.replace("{address}", s.claim.address);
  return lines[s.node];
}
export function detectDetails(text: string): Details {
  return {
    damage: /\b(bumper|door|mirror|headlight|head light|tail ?light|bonnet|hood|windshield|glass|fender|tyre|tire|dent|scratch|scrap|crack|broken|damage)\w*/i.test(text),
    how: /\b(hit|scrap\w*|collid\w*|skidd\w*|fell|rear.end\w*|slamm\w*|crash\w*|struck|parking|parked)\b/i.test(text),
    when: /\b(today|yesterday|last night|this morning|days? ago|weeks? ago|\d{1,2}[/\-.]\d{1,2}|\d{1,2}(st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i.test(text),
    who: /\b(i was driving|i drove|i was|i am driving|my (wife|husband|friend|son|daughter)|the driver|someone else|nobody|parked)\b/i.test(text),
  };
}
function mergeDetails(a: Details, b: Details): Details { return { damage: a.damage || b.damage, how: a.how || b.how, when: a.when || b.when, who: a.who || b.who }; }
function nextStory(c: Claim): NodeId { if (!c.details.damage) return "damage"; if (!c.details.how) return "how"; if (!c.details.when) return "when"; if (!c.details.who) return "who"; if (c.story.trim().length < 50) return "moreStory"; return "drive"; }
const yes = /\b(yes|yeah|yep|correct|right|sure|okay|ok|go ahead)\b/i;
const no = /\b(no|nope|not right|incorrect|wrong)\b/i;
export function matchChoice(node: NodeId, input: string): ChoiceId | null {
  const text = input.toLowerCase().trim();
  const n = getNode(node);
  for (const id of n.chips) if (text === en.choices[id].toLowerCase()) return id;
  if (node === "safety") { if (/not sure|unsure|don't know|dont know/.test(text)) return "unsure"; if (/\b(no|nope|nobody|everyone.*(okay|fine)|all.*(okay|fine))\b/.test(text)) return "okay"; if (/\b(yes|hurt|injur|ambulance|serious)\w*/.test(text)) return "hurt"; }
  if (node === "hurt") { if (/call|person|agent|team/.test(text)) return "call"; if (/continue|yes|okay|sure/.test(text)) return "continue"; }
  if (node === "unsure" || node === "carConfirm" || node === "dateConfirm") { if (no.test(text)) return "no"; if (yes.test(text)) return "yes"; }
  if (node === "car") { if (/different|another|other car|no\b/.test(text)) return "different"; if (yes.test(text) || /this one|same car/.test(text)) return "thisCar"; }
  if (node === "carNotFound") { if (/person|agent|human/.test(text)) return "person"; if (/again|retry|try/.test(text)) return "retry"; }
  if (node === "incident") { if (/no accident|without.*accident|not.*accident|parked/.test(text)) return "noAccident"; if (/stolen|theft|steal/.test(text)) return "stolen"; if (/vandal/.test(text)) return "vandalised"; if (/accident|collision|collided|crash|hit/.test(text)) return "accident"; }
  if (node === "when") { if (/yesterday/.test(text)) return "yesterday"; if (/today/.test(text)) return "today"; if (/earlier/.test(text)) return "earlier"; }
  if (node === "who") { if (/parked|nobody|no one/.test(text)) return "parked"; if (/someone|wife|husband|friend|driver/.test(text)) return "someone"; if (/\b(i|me|myself)\b/.test(text)) return "iDrove"; }
  if (node === "drive") { if (/tow|not safe|can't drive|cannot drive|unable/.test(text)) return "towing"; if (/safe|drivable|can drive|yes/.test(text)) return "safe"; }
  if (node === "location") { if (/garage|workshop/.test(text)) return "atGarage"; if (/with me|at home|with us|my place/.test(text)) return "withMe"; }
  if (node === "address") { if (/location|gps/.test(text)) return "gps"; if (/type|enter|write/.test(text)) return "typeAddress"; }
  if (node === "addressConfirm") { if (/change|no|wrong/.test(text)) return "change"; if (yes.test(text)) return "yes"; }
  if (node === "rcMissing" || node === "licence") { if (/link|send/.test(text)) return "link"; if (/photo|picture|camera/.test(text)) return "photo"; }
  return null;
}
function cloneClaim(c: Claim): Claim { return { ...c, details: { ...c.details } }; }
export function advance(current: Engine, input: string, explicit?: ChoiceId): Engine {
  const text = input.trim(); if (!text && !explicit) return current;
  if (/\b(repeat|say again|sorry)\b/i.test(text) && !explicit) return { ...current, notice: "", invalid: false };
  if (/\b(go back|previous question)\b/i.test(text) && !explicit) return goBack(current);
  if (/\b(talk to a person|agent|human|claim handler)\b/i.test(text) && !explicit) return move(current, "handoff");
  if (/\b(i.m busy|later)\b/i.test(text) && !explicit && current.node !== "when" && current.node !== "earlier") return move(current, "later");
  if (/\b(third party|other party|other person's car|someone else's car)\b/i.test(text) && !explicit) return move(current, "handoff", lines.thirdParty);
  const s: Engine = { ...current, claim: cloneClaim(current.claim), notice: "", invalid: false };
  const c = s.claim; const id = explicit ?? matchChoice(s.node, text);
  const save = (next: NodeId, notice = "") => move(s, next, notice, current);
  switch (s.node) {
    case "safety": if (id === "okay") { c.injury = "no"; return save("car"); } if (id === "hurt") { c.injury = "yes"; return save("hurt"); } if (id === "unsure") { c.injury = "unsure"; return save("unsure"); } break;
    case "hurt": if (id === "continue") return save("car"); if (id === "call") return save("handoff", lines.call); break;
    case "unsure": if (id === "yes") return save("car"); if (id === "no") { c.injury = "yes"; return save("hurt"); } break;
    case "car": if (id === "thisCar") return save("incident"); if (id === "different") return save("carNumber"); break;
    case "carNumber": { const number = text.replace(/\b(zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/gi, w => String(Object.values(digits).indexOf(w.toLowerCase() === "oh" ? "zero" : w.toLowerCase()))).replace(/[^a-z0-9]/gi, "").toUpperCase(); if (number.length < 4) break; c.carNumber = number; return save("carConfirm"); }
    case "carConfirm": if (id === "no") return save("carNumber"); if (id === "yes") return save(s.carFail ? "carNotFound" : "incident"); break;
    case "carNotFound": if (id === "retry") return save("carNumber"); if (id === "person") return save("handoff"); break;
    case "incident": if (id === "accident") return save("story"); if (id) return save("handoff", lines.otherClaim); break;
    case "story": case "damage": case "how": case "who": case "moreStory": {
      const value = explicit ? en.choices[explicit] : text;
      if (s.node === "story" && value.split(/\s+/).length < 5) return { ...current, notice: lines.storyShort, invalid: true };
      c.story = `${c.story} ${value}`.trim(); const found = detectDetails(value); c.details = mergeDetails(c.details, found);
      if (s.node === "damage") c.details.damage = true;
      if (s.node === "how") c.details.how = true;
      if (s.node === "who") { c.details.who = true; c.driving = value; }
      if (found.when && !c.when) {
        const date = value.match(/\b(today|yesterday|last night|this morning|\d+\s+days? ago|\d+\s+weeks? ago|\d{1,2}[/\-.]\d{1,2}(?:[/\-.]\d{2,4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*))\b/i);
        if (date) { s.pendingDate = date[0]; return save("dateConfirm"); }
      }
      const next = nextStory(c); return save(next, next === "drive" ? lines.storyEcho.replace("{story}", c.story.slice(0, 140)) : "");
    }
    case "when": if (id === "earlier") return save("earlier"); s.pendingDate = id === "today" || id === "yesterday" ? en.choices[id] : text; return save("dateConfirm");
    case "earlier": s.pendingDate = text; return save("dateConfirm");
    case "dateConfirm": if (id === "no") return save("when"); if (id === "yes") { c.when = s.pendingDate; c.story = `${c.story} ${s.pendingDate}`.trim(); c.details.when = true; const next = nextStory(c); return save(next, next === "drive" ? lines.storyEcho.replace("{story}", c.story.slice(0, 140)) : ""); } break;
    case "drive": if (id === "safe" || id === "towing") { c.drivable = id === "safe"; c.towing = id === "towing"; return save("location", c.towing ? lines.towNotice : ""); } break;
    case "location": if (id === "withMe") { c.location = "withMe"; return save("address", lines.keepCar); } if (id === "atGarage") { c.location = "atGarage"; return save("garageName"); } break;
    case "garageName": c.garage = text; c.rc = s.rcFail ? "missing" : "found"; return save(s.rcFail ? "rcMissing" : "licence", `${lines.garageNotice} ${s.rcFail ? "" : lines.rcFound}`); 
    case "address": if (id === "typeAddress") return save("addressInput"); if (id === "gps") { c.address = mock.address; return save("addressConfirm"); } c.address = text; return save("addressConfirm");
    case "addressInput": c.address = text; return save("addressConfirm");
    case "addressConfirm": if (id === "change") return save("addressInput"); if (id === "yes") { c.rc = s.rcFail ? "missing" : "found"; return save(s.rcFail ? "rcMissing" : "licence", s.rcFail ? "" : lines.rcFound); } break;
    case "rcMissing": if (id === "link") { c.rc = "link requested (demo)"; return save("licence", lines.linkDemo); } break;
    case "licence": if (id === "link") { c.licence = "link requested (demo)"; return save("done", lines.linkDemo); } break;
    default: break;
  }
  return { ...current, notice: lines.unmatched, invalid: true };
}
function move(s: Engine, node: NodeId, notice = "", before = s): Engine { return { ...s, node, notice, invalid: false, history: [...before.history, { node: before.node, claim: cloneClaim(before.claim) }] }; }
export function goBack(s: Engine): Engine { const previous = s.history[s.history.length - 1]; if (!previous) return { ...s, notice: "", invalid: false }; return { ...s, node: previous.node, claim: cloneClaim(previous.claim), history: s.history.slice(0, -1), notice: "", invalid: false }; }
export function completePhoto(s: Engine): Engine { const next = { ...s, claim: cloneClaim(s.claim) }; if (s.node === "rcMissing") { next.claim.rc = "photo selected (demo)"; return move(next, "licence", "", s); } if (s.node === "licence") { next.claim.licence = "photo selected (demo)"; return move(next, "done", "", s); } return s; }
