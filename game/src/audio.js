// Sound, synthesized live with WebAudio: no audio files, no network, and
// nothing to load. A plink for a nibble, a splash for a bite, a rising reel
// whirr while the line is under tension, and a little coin arpeggio.
let ctx = null;
let muted = false;
let whirr = null;

export function ensureAudio() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = false;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopWhirr();
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export function plink() {
  tone(880, 0.12, 'sine', 0.12);
  tone(1320, 0.1, 'sine', 0.06, 0.02);
}

export function splashSound(big = false) {
  if (!ctx || muted) return;
  const dur = big ? 0.5 : 0.28;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = big ? 900 : 1400;
  const g = ctx.createGain();
  g.gain.value = big ? 0.5 : 0.3;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
  tone(300, 0.18, 'sine', 0.1, 0, 120);
}

export function snapSound() {
  tone(220, 0.08, 'square', 0.16);
  tone(110, 0.22, 'sawtooth', 0.12, 0.02, 55);
}

export function coinSound() {
  tone(988, 0.1, 'sine', 0.14);
  tone(1319, 0.14, 'sine', 0.14, 0.07);
  tone(1568, 0.2, 'sine', 0.12, 0.14);
}

export function buySound() {
  tone(660, 0.1, 'triangle', 0.14);
  tone(880, 0.16, 'triangle', 0.14, 0.08);
}

/** A soft whirr while the player reels under tension; call every frame. */
export function reelWhirr(on, tension) {
  if (!ctx || muted) {
    stopWhirr();
    return;
  }
  if (on && whirr === null) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 90;
    g.gain.value = 0.0;
    o.connect(g).connect(ctx.destination);
    o.start();
    whirr = { o, g };
  }
  if (whirr !== null) {
    if (!on) {
      stopWhirr();
      return;
    }
    whirr.o.frequency.value = 70 + tension * 1.6;
    whirr.g.gain.value = 0.02 + (tension / 120) * 0.05;
  }
}

export function stopWhirr() {
  if (whirr !== null) {
    try {
      whirr.o.stop();
    } catch {
      /* already stopped */
    }
    whirr = null;
  }
}
