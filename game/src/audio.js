// Tiny bleeps from the Web Audio oscillator, no sound files needed:
// a rising chirp when a scan answers, a warm chord on warp, a low
// thud when the expedition strands. Silent until the first gesture,
// and never fatal if audio is unavailable.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, at, dur, type, gain) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime + at);
      amp.gain.setValueAtTime(0.0001, ac.currentTime + at);
      amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + at + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start(ac.currentTime + at);
      osc.stop(ac.currentTime + at + dur + 0.05);
    } catch {
      // A blip that cannot play is simply skipped.
    }
  }

  return {
    unlock() { ensure(); },
    discovery() {
      tone(660, 0, 0.16, 'sine', 0.12);
      tone(880, 0.1, 0.2, 'sine', 0.12);
      tone(1320, 0.2, 0.3, 'sine', 0.08);
    },
    warp() {
      tone(220, 0, 0.4, 'triangle', 0.1);
      tone(330, 0.12, 0.4, 'triangle', 0.1);
      tone(440, 0.24, 0.5, 'triangle', 0.1);
    },
    stranded() {
      tone(140, 0, 0.5, 'sawtooth', 0.07);
      tone(90, 0.2, 0.7, 'sawtooth', 0.07);
    },
    click() {
      tone(520, 0, 0.07, 'square', 0.05);
    },
  };
}
