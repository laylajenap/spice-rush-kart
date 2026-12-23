// Sound, all of it made by oscillators: no audio files. A low engine hum
// follows the player's speed, and short blips mark the countdown, a
// pickup, a boost, a spin and the finish. Nothing starts until the first
// user gesture, so a quiet page never complains.

export function createAudio() {
  let context = null;
  let engine = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      engine = context.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      engine.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(context.destination);
      engine.start();
      return true;
    } catch {
      return false;
    }
  }

  /** Call from any user gesture: unlocks the context. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function blip(frequency, seconds, type, volume, slideTo) {
    if (!ensure() || muted || context.state !== 'running') return;
    try {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, context.currentTime);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here never stops the race.
    }
  }

  return {
    unlock,
    /** The engine hum, following speed 0..1. Silent off the race. */
    engine(speedRatio, racing) {
      if (!ensure() || muted) return;
      if (context.state !== 'running') return;
      const target = racing ? 0.02 + speedRatio * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, context.currentTime, 0.1);
      engine.frequency.setTargetAtTime(55 + speedRatio * 130, context.currentTime, 0.1);
    },
    count(final) {
      blip(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.12);
    },
    pickup() {
      blip(660, 0.12, 'sine', 0.14, 990);
    },
    boost() {
      blip(220, 0.5, 'sawtooth', 0.12, 880);
    },
    spin() {
      blip(300, 0.45, 'square', 0.12, 90);
    },
    shield() {
      blip(520, 0.2, 'triangle', 0.12, 780);
    },
    finish() {
      blip(523, 0.16, 'square', 0.12);
      setTimeout(() => blip(659, 0.16, 'square', 0.12), 150);
      setTimeout(() => blip(784, 0.4, 'square', 0.14), 300);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain !== null) engineGain.gain.value = 0;
      return muted;
    },
  };
}
