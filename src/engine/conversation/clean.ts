// Only structured, recognizable facts may be displayed; never display free-form speech.
const parts: [RegExp, string][] = [
  [/\b(?:rear|back)\s+bumper\b/i, "rear bumper"], [/\bfront\s+bumper\b/i, "front bumper"],
  [/\bbumper\b/i, "bumper"],
  [/\bleft\s+door\b/i, "left door"], [/\bright\s+door\b/i, "right door"],
  [/\b(?:bonnet|hood)\b/i, "bonnet"], [/\b(?:boot|trunk)\b/i, "boot"],
  [/\b(?:head\s*light|headlamp)\b/i, "headlight"], [/\b(?:tail\s*light|taillamp)\b/i, "tail light"],
  [/\b(?:windscreen|windshield)\b/i, "windscreen"], [/\bmirror\b/i, "mirror"], [/\bfender\b/i, "fender"],
];
const types: [RegExp, string][] = [[/\b(?:broken|shattered)\s+(?:glass|windscreen|windshield)\b/i,"Broken glass"], [/\b(?:broken|cracked)\s+(?:lamp|light|headlight|taillight)\b/i,"Broken lamp"], [/\b(?:flat|punctured)\s+t(?:y|i)re\b/i,"Flat tyre"], [/\b(?:dent|dented)\b/i,"Dent"], [/\b(?:scratch|scratched|scratches)\b/i,"Scratch"], [/\b(?:crack|cracked)\b/i,"Crack"]];
export function damageParts(text: string): { type?: string; part?: string } { return { type: types.find(([p]) => p.test(text))?.[1] ?? (/^other(?: on the | damage|$)/i.test(text.trim()) ? "Other damage" : undefined), part: parts.find(([p]) => p.test(text))?.[1] ?? (/\bon the other(?: part)?\b/i.test(text) ? "other part" : undefined) }; }
export function cleanDamage(text: string): string { const d = damageParts(text); return d.type && d.part ? `${d.type} on the ${d.part}` : ""; }
export function partialDamage(text: string): string { const d = damageParts(text); return cleanDamage(text) || d.type || d.part || ""; }
export function cleanDate(text: string): string { const match = text.match(/\b(?:\d{1,3}\s+days?\s+ago|last week|yesterday(?:\s+(?:morning|evening|afternoon|night))?|today(?:\s+(?:morning|evening|afternoon))?|last night|this morning|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:january|february|march|april|may|june|july|august|september|october|november|december))\b/i); return match ? match[0].replace(/^./, c => c.toUpperCase()) : ""; }
export function cleanPlace(text: string, direct = false): string {
  const t = text.trim().replace(/[.!?,]+$/, "");
  const candidates = direct ? [t.replace(/^(?:in|at|near)\s+/i, "")] : [...t.matchAll(/\b(?:in|at|near)\s+([\p{L}\p{N}-]+(?:\s+[\p{L}\p{N}-]+){0,2})/giu)].map(m => m[1]);
  for (const candidate of candidates) {
    const match = candidate.split(/\s+(?:and|but|when|my|the|it|yesterday|today)\b/i)[0].trim(); const words = match.split(/\s+/);
    if (!match || words.length > 3 || words.some(w => !/^[\p{L}\p{N}.-]+$/u.test(w)) || /\b(?:the|a|an|my|car|back|front|parking|lot|was|is|got|so|and|it|part|of|hit|garage|home|inside|yesterday|today|accident)\b/i.test(match)) continue;
    return words.map(word => /^[A-Z0-9]{2,}$/.test(word) ? word : word[0].toUpperCase() + word.slice(1)).join(" ");
  }
  return "";
}
export function cleanStory(text: string): string {
  if (/^another car hit your parked car$/i.test(text)) return "Another car hit your parked car";
  if (/^car hit while parked$/i.test(text)) return "Car hit while parked";
  if (/^car involved in a collision$/i.test(text)) return "Car involved in a collision";
  if (/^car was scraped$/i.test(text)) return "Car was scraped";
  if (/\b(?:collision|crash(?:ed)?)\b/i.test(text)) return "Car involved in a collision";
  if (/\b(?:hit|struck|bumped|crash|collid)\w*\b/i.test(text) && /\bpark(?:ed|ing)\b/i.test(text)) return /\b(?:another|other|someone|came)\b/i.test(text) ? "Another car hit your parked car" : "Car hit while parked";
  if (/\b(?:collision|crash(?:ed)?|hit|struck|bumped)\b/i.test(text)) return "Car involved in a collision";
  if (/\b(?:scrape|scraped|scratch|scratched)\b/i.test(text)) return "Car was scraped";
  return "";
}
