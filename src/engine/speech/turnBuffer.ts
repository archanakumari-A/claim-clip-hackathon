import type { SpeechResult } from "./VoiceProvider";

// Finals are individual segments; interim results replace only the current segment.
export class TurnBuffer {
  private finals: string[] = [];
  private interim = "";
  add(result: SpeechResult) {
    const text = result.text.trim();
    if (!text) return;
    if (result.final) { this.finals.push(text); this.interim = ""; }
    else this.interim = text;
  }
  endSession() { if (this.interim) { this.finals.push(this.interim); this.interim = ""; } }
  text() { return [...this.finals, this.interim].filter(Boolean).join(" ").trim(); }
}

export function turnSilenceMs(question: string) { return question === "opening" || question === "story" ? 2000 : 1200; }
