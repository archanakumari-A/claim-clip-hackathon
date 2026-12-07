import hatchback from "./hatchback.svg?no-inline";
import sedan from "./sedan.svg?no-inline";
import suv from "./suv.svg?no-inline";
import type { BodyType } from "../../config/bodyTypes";
export const carArt: Record<BodyType, string> = { hatchback, sedan, suv };
export function viewForSector(sector: number): { view: string; mirror: boolean } {
  const views = ["front", "front-corner", "side", "rear-corner", "rear", "rear-corner", "side", "front-corner"];
  return { view: views[sector] ?? "front", mirror: sector >= 5 };
}
