import { BrowserVoice } from "./BrowserVoice";
import type { SpeechResult, VoiceProvider } from "./VoiceProvider";

type Events = { start?: () => void; boundary?: () => void; end?: () => void };
const worklet = `class Pcm extends AudioWorkletProcessor {
  constructor(){super();this.frame=new Int16Array(512);this.i=0;this.phase=0;this.sum=0;this.n=0;}
  process(inputs){const samples=inputs[0]?.[0];if(!samples)return true;for(const sample of samples){this.sum+=sample;this.n++;this.phase+=16000;if(this.phase>=sampleRate){this.phase-=sampleRate;const x=Math.max(-1,Math.min(1,this.sum/this.n));this.frame[this.i++]=x<0?x*32768:x*32767;this.sum=0;this.n=0;if(this.i===512){this.port.postMessage(this.frame.buffer,[this.frame.buffer]);this.frame=new Int16Array(512);this.i=0;}}}return true;}}
registerProcessor('pcm-frames',Pcm);`;

export class GnaniVoice implements VoiceProvider {
  private browser = new BrowserVoice(); private socket: WebSocket | null = null; private stream: MediaStream | null = null; private context: AudioContext | null = null;
  private abort: AbortController | null = null; private audio: HTMLAudioElement | null = null; private finishSpeech: (() => void) | null = null; private finishListening: (() => void) | null = null;
  private playback: AudioContext | null = null; private sources = new Set<AudioBufferSourceNode>();
  private generation = 0;
  async speak(text: string, lang: string, voiceURI?: string, events?: Events): Promise<void> {
    const generation = ++this.generation; this.stopSpeaking(); const controller = new AbortController(); this.abort = controller; let playback: AudioContext | null = null;
    try {
      const context = new AudioContext(); playback = context; this.playback = context; await context.resume();
      let next = context.currentTime; let started = false; let carry = new Uint8Array(0);
      const sentences = text.match(/[^.!?।]+[.!?।]?/g)?.map(s => s.trim()).filter(Boolean) ?? [text];
      for (const sentence of sentences) {
        const result = await fetch('/api/voice/tts/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sentence, language: lang }), signal: controller.signal });
        if (!result.ok || !result.body) throw new Error(`Gnani TTS ${result.status}`);
        const reader = result.body.getReader();
        for (;;) {
          const { value, done } = await reader.read(); if (done) break;
          if (generation !== this.generation) return;
          const bytes = new Uint8Array(carry.length + value.length); bytes.set(carry); bytes.set(value, carry.length);
          const size = bytes.length - bytes.length % 2; carry = bytes.slice(size); if (!size) continue;
          const pcm = new DataView(bytes.buffer, 0, size); const buffer = context.createBuffer(1, size / 2, 24000); const samples = buffer.getChannelData(0);
          for (let i = 0; i < samples.length; i++) samples[i] = pcm.getInt16(i * 2, true) / 32768;
          const source = context.createBufferSource(); source.buffer = buffer; source.connect(context.destination); this.sources.add(source); source.onended = () => this.sources.delete(source);
          next = Math.max(context.currentTime + .02, next); source.start(next); next += buffer.duration;
          if (!started) { started = true; events?.start?.(); }
        }
      }
      if (!started) throw new Error('Gnani TTS returned no audio');
      await new Promise<void>(resolve => { const timer = window.setTimeout(resolve, Math.max(0, (next - context.currentTime) * 1000)); this.finishSpeech = () => { window.clearTimeout(timer); resolve(); }; });
      this.finishSpeech = null; events?.end?.();
    } catch {
      if (controller.signal.aborted || generation !== this.generation) return;
      for (const source of this.sources) { try { source.stop(); } catch { /* already stopped */ } }
      this.sources.clear();
      if (playback && playback.state !== 'closed') await playback.close();
      await this.browser.speak(text, lang, voiceURI, events);
    }
    finally { if (this.abort === controller) this.abort = null; if (this.playback === playback) this.playback = null; if (playback && playback.state !== 'closed') void playback.close(); }
  }
  async *listen(lang: string): AsyncIterable<SpeechResult> {
    const generation = ++this.generation; let stream: MediaStream | null = null; let context: AudioContext | null = null; let socket: WebSocket | null = null; let moduleUrl = '';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); this.stream = stream;
      if (generation !== this.generation) return;
      context = new AudioContext(); this.context = context; moduleUrl = URL.createObjectURL(new Blob([worklet], { type: 'text/javascript' })); await context.audioWorklet.addModule(moduleUrl);
      if (generation !== this.generation) return;
      const socketUrl = new URL('/api/voice/stt/stream', location.href); socketUrl.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; socket = new WebSocket(socketUrl); this.socket = socket;
      const queue: SpeechResult[] = []; let finished = false; let error = ''; let wake: (() => void) | undefined;
      const notify = () => { wake?.(); wake = undefined; }; const finish = () => { finished = true; notify(); }; this.finishListening = finish;
      socket.onmessage = event => { try { const data = JSON.parse(String(event.data)); if (data.type === 'transcript' && data.text) { queue.push({ text: data.text, final: true }); notify(); } else if (data.type === 'error') { error = 'Gnani STT unavailable'; finish(); } } catch { error = 'Gnani STT invalid response'; finish(); } };
      socket.onerror = () => { error = 'Gnani STT connection failed'; finish(); }; socket.onclose = () => { if (!finished && !queue.length) error = 'Gnani STT connection closed'; finish(); };
      const node = new AudioWorkletNode(context, 'pcm-frames'); context.createMediaStreamSource(stream).connect(node); const silent = context.createGain(); silent.gain.value = 0; node.connect(silent).connect(context.destination);
      node.port.onmessage = event => { if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 8192) socket.send(event.data); };
      while (!finished || queue.length) { if (queue.length) { yield queue.shift()!; continue; } await new Promise<void>(resolve => { wake = resolve; }); }
      if (error && generation === this.generation) throw new Error(error);
    } finally { if (moduleUrl) URL.revokeObjectURL(moduleUrl); socket?.close(); stream?.getTracks().forEach(t => t.stop()); if (context && context.state !== 'closed') void context.close(); if (this.socket === socket) this.socket = null; if (this.stream === stream) this.stream = null; if (this.context === context) this.context = null; this.finishListening = null; }
    void lang;
  }
  stopSpeaking(): void { this.abort?.abort(); this.abort = null; this.audio?.pause(); for (const source of this.sources) { try { source.stop(); } catch { /* already stopped */ } } this.sources.clear(); this.finishSpeech?.(); this.audio = null; this.browser.stopSpeaking(); }
  stop(): void { this.generation++; this.stopSpeaking(); this.finishListening?.(); this.finishListening = null; this.socket?.close(); this.stream?.getTracks().forEach(t => t.stop()); if (this.context && this.context.state !== 'closed') void this.context.close(); this.browser.stop(); }
}
