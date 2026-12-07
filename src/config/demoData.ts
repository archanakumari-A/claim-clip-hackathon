import { mock } from "./mock";
import { newConversation, type Conversation } from "../engine/conversation/slots";
import { bodyTypeFor, type BodyType } from "./bodyTypes";

// Fictional data for the survey shortcut; no claim is submitted.
export const demoVehicle = mock;
export const demoBody: BodyType = bodyTypeFor(mock.make, mock.model) ?? "sedan";
export function demoClaim(): Conversation {
  const fresh = newConversation();
  return { ...fresh, question: "ready", confirmed: false, slots: { ...fresh.slots, damage: "Dent on the rear bumper", when: "Yesterday", where: "HSR Layout", car_location: "with me", drivable: "yes" } };
}

export function surveyOptions(search: string) {
  const params = new URLSearchParams(search);
  const value = params.get("car");
  const body: BodyType | undefined = value === "suv" || value === "hatchback" || value === "sedan" ? value : undefined;
  return { survey: params.get("start") === "survey", body, debug: params.get("debug") === "1" };
}
