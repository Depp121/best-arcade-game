// Tiny WebAudio sounds, synthesized with oscillators: no audio files, no network. Every
// function is safe to call before any user gesture (the context is created lazily and any
// failure is swallowed, so headless play-tests never break on sound).

let context = null;
let master = null;
let muted = false;

function audio() {
  if (context !== null) return context;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, dur, type, slideTo, when = 0) {
  const ctx = audio();
  if (ctx === null || master === null || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound is decoration: never let it break the game.
  }
}

function noise(dur, when = 0) {
  const ctx = audio();
  if (ctx === null || master === null || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(gain);
    gain.connect(master);
    src.start(t0);
  } catch {
    // Sound is decoration: never let it break the game.
  }
}

export function setMuted(value) {
  muted = value;
  if (master !== null) master.gain.value = value ? 0 : 0.16;
}

export function isMuted() {
  return muted;
}

export const sfx = {
  /** Pitch rises with the combo, so a streak sounds like it climbs. */
  pickup(combo) {
    const base = 620 + Math.min(combo, 20) * 22;
    tone(base, 0.09, 'sine', base * 1.5);
  },
  gold() {
    tone(784, 0.1, 'sine');
    tone(988, 0.1, 'sine', undefined, 0.07);
    tone(1175, 0.16, 'sine', undefined, 0.14);
  },
  hurt() {
    tone(220, 0.22, 'sawtooth', 60);
    noise(0.12);
  },
  dash() {
    noise(0.14);
    tone(300, 0.14, 'sine', 900);
  },
  waveClear() {
    tone(523, 0.12, 'triangle');
    tone(659, 0.12, 'triangle', undefined, 0.1);
    tone(784, 0.2, 'triangle', undefined, 0.2);
  },
  click() {
    tone(700, 0.05, 'sine', 500);
  },
  gameover() {
    tone(392, 0.25, 'triangle', 370);
    tone(311, 0.25, 'triangle', 290, 0.22);
    tone(233, 0.5, 'triangle', 200, 0.44);
  },
};
