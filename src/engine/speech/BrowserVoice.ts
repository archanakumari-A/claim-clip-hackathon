import type { SpeechResult, VoiceProvider } from "./VoiceProvider";
import { voiceConfig } from "../../config/voice";

type RecognitionEvent = Event & { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type RecognitionError = Event & { error: string };
type Recognition = { lang: string; interimResults: boolean; continuous: boolean; onresult: ((event: RecognitionEvent) => void) | null; onerror: ((event: RecognitionError) => void) | null; onend: (() => void) | null; start(): void; abort(): void };
type RecognitionConstructor = new () => Recognition;
type SpeechWindow = Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };

export class BrowserVoice implements VoiceProvider {
  private recognition: Recognition | null = null;
  private finishSpeech: (() => void) | null = null;
  private finishListening: (() => void) | null = null;

  async speak(text: string, lang: string, voiceURI?: string, events?: { start?: () => void; boundary?: () => void; end?: () => void }): Promise<void> {
    if (!("speechSynthesis" in window)) throw new Error("speech-unavailable");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang; utterance.rate = voiceConfig.rate;
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find(v => v.voiceURI === voiceURI) ?? voices.find(v => v.lang.toLowerCase() === "en-in") ?? voices.find(v => v.lang.toLowerCase().startsWith("en")) ?? null;
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => { if (!settled) { settled = true; this.finishSpeech = null; events?.end?.(); resolve(); } };
      this.finishSpeech = finish;
      utterance.onstart = () => events?.start?.();
      utterance.onboundary = () => events?.boundary?.();
      utterance.onend = finish;
      utterance.onerror = event => { if (settled) return; settled = true; this.finishSpeech = null; events?.end?.(); if (event.error === "canceled" || event.error === "interrupted") resolve(); else reject(new Error("speech-unavailable")); };
      window.speechSynthesis.speak(utterance);
    });
  }

  async *listen(lang: string): AsyncIterable<SpeechResult> {
    const Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!Constructor) throw new Error("unsupported");
    const recognition = new Constructor(); this.recognition = recognition;
    recognition.lang = lang; recognition.interimResults = true; recognition.continuous = false;
    const queue: SpeechResult[] = []; let finished = false; let error = ""; let wake: (() => void) | undefined;
    const notify = () => { wake?.(); wake = undefined; };
    const finish = () => { finished = true; notify(); };
    this.finishListening = finish;
    recognition.onresult = event => {
      const changed = Array.from(event.results).slice(event.resultIndex);
      for (const result of changed) if (result.isFinal) queue.push({ text: result[0].transcript.trim(), final: true });
      const interim = Array.from(event.results).filter(result => !result.isFinal).map(result => result[0].transcript).join(" ").trim();
      if (interim) queue.push({ text: interim, final: false });
      notify();
    };
    recognition.onerror = event => { if (event.error !== "aborted") error = event.error; finish(); };
    recognition.onend = finish;
    try {
      recognition.start();
      while (!finished || queue.length) {
        if (queue.length) { yield queue.shift()!; continue; }
        await new Promise<void>(resolve => { wake = resolve; });
      }
      if (error) throw new Error(error);
    } finally {
      if (this.recognition === recognition) this.recognition = null;
      if (this.finishListening === finish) this.finishListening = null;
      recognition.onresult = null; recognition.onerror = null; recognition.onend = null;
    }
  }

  stopSpeaking() {
    this.finishSpeech?.(); this.finishSpeech = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  stop() {
    this.stopSpeaking();
    this.finishListening?.(); this.finishListening = null;
    try { this.recognition?.abort(); } catch { /* Already stopped. */ }
    this.recognition = null;
  }
}
