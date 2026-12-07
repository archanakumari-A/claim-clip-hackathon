// Silence is measured only while listening; prompts pause the clock.
export class SilenceClock {
  private timers: ReturnType<typeof setTimeout>[] = [];
  private elapsed = 0;
  private started: number | null = null;
  private gentleSaid = false;
  private checkSaid = false;
  constructor(private onPrompt: (kind: "gentle" | "check" | "draft") => void, private now = () => Date.now()) {}
  start() {
    this.pause(); this.started = this.now();
    const schedule = (at: number, kind: "gentle" | "check" | "draft") => {
      this.timers.push(setTimeout(() => {
        this.pause();
        if (kind === "gentle") this.gentleSaid = true;
        if (kind === "check") this.checkSaid = true;
        this.onPrompt(kind);
      }, Math.max(0, at - this.elapsed)));
    };
    if (!this.gentleSaid) schedule(8000, "gentle");
    if (!this.checkSaid) schedule(20000, "check");
    schedule(30000, "draft");
  }
  pause() { if (this.started !== null) this.elapsed += this.now() - this.started; this.started = null; this.timers.forEach(clearTimeout); this.timers = []; }
  words() { this.pause(); this.elapsed = 0; this.checkSaid = false; this.start(); }
  stop() { this.pause(); }
}
