export type BodyType = "hatchback" | "sedan" | "suv";
const cars: Record<string, Record<string, BodyType>> = {
  maruti: { swift: "hatchback", baleno: "hatchback", alto: "hatchback", wagonr: "hatchback", celerio: "hatchback", dzire: "sedan", "swift dzire": "sedan", ciaz: "sedan", brezza: "suv", ertiga: "suv" },
  hyundai: { i20: "hatchback", verna: "sedan", aura: "sedan", creta: "suv", venue: "suv" },
  tata: { tiago: "hatchback", altroz: "hatchback", punch: "hatchback", tigor: "sedan", nexon: "suv", harrier: "suv" },
  toyota: { glanza: "hatchback", fortuner: "suv" },
  honda: { city: "sedan", amaze: "sedan" },
  volkswagen: { virtus: "sedan" }, skoda: { slavia: "sedan" },
  kia: { seltos: "suv", sonet: "suv" }, mahindra: { xuv700: "suv", scorpio: "suv", thar: "suv" },
};
const normal = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function bodyTypeFor(make: string, model: string): BodyType | null {
  const brand = normal(make).replace(/suzuki/g, "");
  const models = cars[brand]; if (!models) return null;
  const name = normal(model);
  const match = Object.entries(models).sort((a, b) => b[0].length - a[0].length).find(([key]) => name === normal(key));
  return match?.[1] ?? null;
}
