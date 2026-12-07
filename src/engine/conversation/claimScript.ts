export type NodeId = "safety" | "hurt" | "unsure" | "car" | "carNumber" | "carConfirm" | "carNotFound" | "incident" | "story" | "damage" | "how" | "when" | "earlier" | "dateConfirm" | "who" | "moreStory" | "drive" | "location" | "garageName" | "address" | "addressInput" | "addressConfirm" | "rcMissing" | "licence" | "done" | "handoff" | "later";
export type ChoiceId = "okay" | "hurt" | "unsure" | "yes" | "no" | "continue" | "call" | "thisCar" | "different" | "retry" | "person" | "accident" | "noAccident" | "stolen" | "vandalised" | "today" | "yesterday" | "earlier" | "iDrove" | "someone" | "parked" | "safe" | "towing" | "withMe" | "atGarage" | "gps" | "typeAddress" | "change" | "photo" | "link" | "proceed" | "later";
export type ScriptNode = { id: NodeId; say: string; expects: "choice" | "text" | "digits" | "none"; chips: ChoiceId[]; reprompt: string; onSilence: number };
const node = (id: NodeId, expects: ScriptNode["expects"], chips: ChoiceId[] = []): ScriptNode => ({ id, say: id, expects, chips, reprompt: "reprompt", onSilence: 6000 });
export const claimScript: ScriptNode[] = [
  node("safety", "choice", ["okay", "hurt", "unsure"]), node("hurt", "choice", ["continue", "call"]), node("unsure", "choice", ["yes", "no"]),
  node("car", "choice", ["thisCar", "different"]), node("carNumber", "digits"), node("carConfirm", "choice", ["yes", "no"]), node("carNotFound", "choice", ["retry", "person"]),
  node("incident", "choice", ["accident", "noAccident", "stolen", "vandalised"]), node("story", "text"), node("damage", "text"), node("how", "text"), node("when", "text", ["today", "yesterday", "earlier"]), node("earlier", "text"), node("dateConfirm", "choice", ["yes", "no"]), node("who", "text", ["iDrove", "someone", "parked"]), node("moreStory", "text"),
  node("drive", "choice", ["safe", "towing"]), node("location", "choice", ["withMe", "atGarage"]), node("garageName", "text"), node("address", "text", ["gps", "typeAddress"]), node("addressInput", "text"), node("addressConfirm", "choice", ["yes", "change"]),
  node("rcMissing", "choice", ["photo", "link"]), node("licence", "choice", ["photo", "link"]), node("done", "none"), node("handoff", "none"), node("later", "none"),
];
export const getNode = (id: NodeId): ScriptNode => claimScript.find(item => item.id === id)!;
