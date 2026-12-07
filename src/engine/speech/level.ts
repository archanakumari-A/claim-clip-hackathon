// Local-only microphone level meter. No audio is recorded or transmitted here.
export class VoiceLevel {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private frame = 0;
  private generation = 0;
  async start(update: (level: number, quiet: boolean) => void) {
    const generation = ++this.generation;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== this.generation) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream;
      const context = new AudioContext(); this.context = context;
      await context.resume();
      if (generation !== this.generation) return;
      const analyser = context.createAnalyser(); analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize); let lastSound = performance.now();
      const tick = () => {
        if (generation !== this.generation) return;
        analyser.getByteTimeDomainData(samples);
        let sum = 0; for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / samples.length); const level = Math.min(1, Math.max(0, (rms - .008) * 8));
        if (level > .06) lastSound = performance.now();
        update(level, performance.now() - lastSound >= 3000);
        this.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch { if (generation === this.generation) { this.stop(); update(0, false); } }
  }
  ding() {
    const context = this.context; if (!context || context.state !== "running") return;
    const oscillator = context.createOscillator(); const gain = context.createGain();
    oscillator.frequency.value = 740; gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(.025, context.currentTime + .015); gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .16);
    oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .17);
  }
  stop() { this.generation++; cancelAnimationFrame(this.frame); this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; const context = this.context; this.context = null; if (context) void context.close().catch(() => {}); }
}
