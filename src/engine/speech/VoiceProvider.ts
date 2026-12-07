export type SpeechResult = { text: string; final: boolean };
export interface VoiceProvider {
  speak(text: string, lang: string, voiceURI?: string, events?: { start?: () => void; boundary?: () => void; end?: () => void }): Promise<void>;
  listen(lang: string): AsyncIterable<SpeechResult>;
  stopSpeaking(): void;
  stop(): void;
}
