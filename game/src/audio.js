// All sound is synthesised with WebAudio oscillators: no audio files, no
// network. The bank stays silent until a player gesture creates its
// AudioContext, and M mutes it.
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

  // One short oscillator note: frequency, length in seconds, wave shape,
  // volume, and an optional delay before it starts.
  tone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const t0 = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  // A soft downward patter, like water from a can.
  water() {
    this.tone(920, 0.09, 'sine', 0.07);
    this.tone(740, 0.1, 'sine', 0.06, 0.07);
    this.tone(580, 0.12, 'sine', 0.05, 0.14);
  }

  // A warm two-note pluck for a seed going into the soil.
  plant() {
    this.tone(330, 0.12, 'triangle', 0.1);
    this.tone(495, 0.14, 'triangle', 0.09, 0.08);
  }

  // A bright little arpeggio for a harvest, higher when it is a season bonus.
  harvest(bonus = false) {
    this.tone(523, 0.1, 'triangle', 0.1);
    this.tone(659, 0.1, 'triangle', 0.1, 0.07);
    this.tone(784, 0.16, 'triangle', 0.11, 0.14);
    if (bonus) this.tone(1047, 0.2, 'triangle', 0.1, 0.21);
  }

  // Two gold clinks for coins changing hands.
  coin() {
    this.tone(1319, 0.07, 'square', 0.05);
    this.tone(1760, 0.1, 'square', 0.045, 0.06);
  }

  // A dull thud for squashing a beetle.
  squash() {
    this.tone(180, 0.12, 'sawtooth', 0.09);
    this.tone(90, 0.14, 'sawtooth', 0.08, 0.05);
  }

  // A rising dawn chord for a new day and a new season.
  dawn() {
    this.tone(392, 0.25, 'sine', 0.09);
    this.tone(523, 0.25, 'sine', 0.09, 0.1);
    this.tone(659, 0.35, 'sine', 0.09, 0.2);
  }

  // A low, slow phrase for the garden's end.
  gameOver() {
    this.tone(392, 0.3, 'sine', 0.09);
    this.tone(330, 0.3, 'sine', 0.09, 0.25);
    this.tone(262, 0.5, 'sine', 0.09, 0.5);
  }
}
