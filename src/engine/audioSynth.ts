/**
 * Sintetizador de audio retro procedural mediante Web Audio API.
 * Genera efectos sonoros estilo chip SID / Sound Blaster sin archivos externos:
 * clics de interfaz, tecleo al programar, bebida de café, descanso y fanfarria de lanzamiento.
 */

class RetroAudioSynth {
  private ctx: AudioContext | null = null;
  private volume = 0.6;
  private muted = false;

  setConfig(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainScale = 0.14, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const peak = this.volume * gainScale;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.tone(540, 0.055, 'square', 0.08);
  }

  playConfirm(): void {
    this.tone(440, 0.07, 'triangle', 0.12, 0);
    this.tone(660, 0.11, 'triangle', 0.12, 0.06);
  }

  playKeystroke(): void {
    const jitter = 260 + Math.random() * 140;
    this.tone(jitter, 0.03, 'square', 0.035);
  }

  playCoffee(): void {
    this.tone(330, 0.08, 'sine', 0.1, 0);
    this.tone(495, 0.12, 'sine', 0.1, 0.07);
    this.tone(660, 0.16, 'triangle', 0.1, 0.14);
  }

  playRest(): void {
    this.tone(262, 0.16, 'sine', 0.11, 0);
    this.tone(330, 0.18, 'sine', 0.11, 0.14);
    this.tone(392, 0.24, 'sine', 0.1, 0.28);
  }

  playReleaseFanfare(score: number): void {
    if (score >= 7.5) {
      this.tone(523.25, 0.1, 'square', 0.11, 0);
      this.tone(659.25, 0.1, 'square', 0.11, 0.1);
      this.tone(783.99, 0.12, 'square', 0.11, 0.2);
      this.tone(1046.5, 0.28, 'triangle', 0.14, 0.32);
    } else if (score >= 5.0) {
      this.tone(392, 0.12, 'triangle', 0.12, 0);
      this.tone(440, 0.12, 'triangle', 0.12, 0.12);
      this.tone(493.88, 0.22, 'triangle', 0.12, 0.24);
    } else {
      this.tone(293.66, 0.14, 'sawtooth', 0.08, 0);
      this.tone(261.63, 0.16, 'sawtooth', 0.08, 0.14);
      this.tone(220, 0.28, 'sawtooth', 0.09, 0.28);
    }
  }
}

export const audioSynth = new RetroAudioSynth();
