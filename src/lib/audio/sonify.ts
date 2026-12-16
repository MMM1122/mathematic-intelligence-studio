/**
 * Optional sonification engine (Web Audio API). Never starts without a user gesture.
 * Mappings are design choices, not inherent "musical meanings" of the numbers.
 */
export interface Voice {
  osc: OscillatorNode;
  gain: GainNode;
  pan: StereoPannerNode;
}

export class Sonifier {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: Voice[] = [];

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  /** Must be called from a click/keypress handler. */
  async start(nVoices: number, volume: number): Promise<void> {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      // gentle low-pass for a softer, less mechanical timbre
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2200;
      this.master.connect(lp).connect(this.ctx.destination);
    }
    await this.ctx.resume();
    while (this.voices.length < nVoices) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const gain = this.ctx.createGain();
      gain.gain.value = 0.5 / nVoices;
      const pan = this.ctx.createStereoPanner();
      osc.connect(gain).connect(pan).connect(this.master!);
      osc.start();
      this.voices.push({ osc, gain, pan });
    }
    this.setVolume(volume);
  }

  setVolume(v: number): void {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * 0.25, this.ctx.currentTime, 0.08);
  }

  /** Smoothly glide voice i to a frequency (Hz), stereo position (−1…1) and level (0…1). */
  set(i: number, freq: number, pan = 0, level = 1): void {
    const v = this.voices[i];
    if (!v || !this.ctx) return;
    const now = this.ctx.currentTime;
    v.osc.frequency.setTargetAtTime(Math.max(20, Math.min(4000, freq)), now, 0.05);
    v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.05);
    v.gain.gain.setTargetAtTime((0.5 / this.voices.length) * Math.max(0, Math.min(1, level)), now, 0.05);
  }

  async stop(): Promise<void> {
    if (!this.ctx) return;
    this.setVolume(0);
    const c = this.ctx;
    await new Promise((r) => setTimeout(r, 200));
    this.voices.forEach((v) => v.osc.stop());
    this.voices = [];
    await c.close();
    this.ctx = null;
    this.master = null;
  }
}

/** Map a frequency ratio onto a musical base pitch (A3 = 220 Hz) — a chosen mapping. */
export function ratioToPitch(ratio: number, base = 220): number {
  return base * ratio;
}
