// All sound is synthesised with WebAudio oscillators: no audio files, no network.
// The bank stays silent until a player gesture creates its AudioContext, and M mutes it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Call from a user gesture (key or click) so the browser allows sound.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short oscillator note: frequency, length in seconds, wave shape, volume.
  tone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  plant() {
    this.tone(320, 0.12, 'triangle', 0.14);
    this.tone(210, 0.14, 'sine', 0.1, 0.05);
  }

  water() {
    this.tone(740, 0.1, 'sine', 0.09);
    this.tone(520, 0.14, 'sine', 0.09, 0.07);
    this.tone(360, 0.16, 'sine', 0.08, 0.14);
  }

  harvest() {
    this.tone(523, 0.1, 'triangle', 0.13);
    this.tone(659, 0.1, 'triangle', 0.13, 0.08);
    this.tone(784, 0.18, 'triangle', 0.13, 0.16);
  }

  squash() {
    this.tone(160, 0.12, 'square', 0.08);
    this.tone(90, 0.16, 'sawtooth', 0.07, 0.05);
  }

  bite() {
    this.tone(220, 0.2, 'sawtooth', 0.1);
    this.tone(147, 0.3, 'sawtooth', 0.1, 0.12);
  }

  dawn() {
    this.tone(392, 0.14, 'sine', 0.1);
    this.tone(587, 0.22, 'sine', 0.1, 0.1);
  }

  gameOver() {
    this.tone(392, 0.25, 'triangle', 0.12);
    this.tone(311, 0.25, 'triangle', 0.12, 0.22);
    this.tone(233, 0.5, 'triangle', 0.12, 0.44);
  }
}
