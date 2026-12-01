// Tiny synthesised sound effects through WebAudio: no audio files to ship.
// The context is created on the first user gesture only, so a headless
// screenshot run stays silent and never blocks.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  /** A short blip: a sine that slides from `from` Hz to `to` Hz. */
  function blip(from, to, seconds, gainValue, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { blip(300, 520, 0.1, 0.1); },
    harvest(combo) {
      const base = 540 + Math.min(combo, 20) * 16;
      blip(base, base * 1.5, 0.1, 0.12);
      blip(base * 1.5, base * 2, 0.12, 0.08, 0.08);
    },
    squash() { blip(220, 90, 0.12, 0.12); },
    wither() { blip(200, 70, 0.35, 0.16); },
    day() {
      blip(523, 523, 0.1, 0.08);
      blip(659, 659, 0.1, 0.08, 0.09);
    },
    over() {
      blip(392, 392, 0.18, 0.12);
      blip(311, 311, 0.18, 0.12, 0.16);
      blip(233, 220, 0.34, 0.12, 0.32);
    },
  };
}
