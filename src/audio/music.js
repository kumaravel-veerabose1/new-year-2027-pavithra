// Procedural romantic instrumental: music-box arpeggios, warm pads, soft reverb.
// Generated live with Web Audio (nothing to download). It only starts after a
// user gesture calls `startMusic()`.
//
// Built to stay clean while the page is busy rendering 3D:
//  - 'playback' latency hint  -> large audio buffers, no under-runs when the main thread is busy
//  - events are queued and dispatched a few at a time, never as one big burst of nodes
//  - late events are dropped instead of piling up and firing together after a stall
//  - short mono reverb + a gentle compressor (no pumping on the sparkle chimes)

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// K-drama OST "royal road": IV V iii vi | ii V I vi
const PROG = [
  { bass: 41, tones: [57, 60, 65, 69] }, // Fmaj7
  { bass: 43, tones: [55, 59, 62, 67] }, // G
  { bass: 40, tones: [55, 59, 62, 64] }, // Em7
  { bass: 45, tones: [57, 60, 64, 67] }, // Am7
  { bass: 38, tones: [57, 60, 62, 65] }, // Dm7
  { bass: 43, tones: [55, 59, 62, 65] }, // G7
  { bass: 48, tones: [60, 64, 67, 71] }, // Cmaj7
  { bass: 45, tones: [57, 60, 64, 67] }, // Am7
];

const BPM = 66;
const BEAT = 60 / BPM;
const CHORD = BEAT * 4;
const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
const LEVEL = 1.5; // peaks stay around -9 dBFS
const LOOKAHEAD = 2.5; // seconds of events handed to the audio thread ahead of time

/** Short, dark, mono reverb tail (cheap to convolve, smooth sounding). */
function makeImpulse(ctx, seconds = 2.2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 3);
    lp += (Math.random() * 2 - 1 - lp) * 0.35; // one-pole low-pass removes the hiss
    d[i] = lp * env;
  }
  return buf;
}

export function createMusic(ctx) {
  const out = ctx.createGain();
  out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 24;
  comp.ratio.value = 2.5;
  comp.attack.value = 0.03;
  comp.release.value = 0.45;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 7000;
  tone.Q.value = 0.2;
  const master = ctx.createGain();
  const rev = ctx.createConvolver();
  rev.buffer = makeImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.38;
  master.connect(tone);
  master.connect(rev);
  rev.connect(wet);
  wet.connect(tone);
  tone.connect(comp);
  comp.connect(out);
  out.connect(ctx.destination);

  function bell(freq, t, dur, vol) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    const o1 = ctx.createOscillator();
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.frequency.value = freq * 2.005;
    const g2 = ctx.createGain();
    g2.gain.value = 0.2;
    o1.connect(g);
    o2.connect(g2).connect(g);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  function pad(freq, t, dur, vol) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.0);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 800;
    f.connect(g);
    g.connect(master);
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = freq;
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 1.1);
    });
  }

  // ---- event queue -------------------------------------------------------
  const queue = [];
  let nextChordTime = 0;
  let chordIndex = 0;
  let lastMelody = 76;

  const push = (t, long, run) => queue.push({ t, long, run });

  function planChord(t) {
    const chord = PROG[chordIndex % PROG.length];
    chordIndex++;
    chord.tones.slice(0, 3).forEach((m) => push(t, true, (s) => pad(mtof(m), s, CHORD, 0.03)));
    push(t, true, (s) => pad(mtof(chord.bass), s, CHORD, 0.05));
    ARP.forEach((idx, i) => push(t + i * BEAT * 0.5, false, (s) => bell(mtof(chord.tones[idx] + 12), s, 1.8, 0.055)));
    const pool = chord.tones.map((m) => m + 24).concat(chord.tones.map((m) => m + 12));
    [0, 1.5, 2.5, 3].forEach((beat) => {
      if (Math.random() < 0.28) return;
      const near = pool.filter((m) => Math.abs(m - lastMelody) <= 5 && m >= 72 && m <= 88);
      const list = near.length ? near : pool;
      const m = list[Math.floor(Math.random() * list.length)];
      lastMelody = m;
      push(t + beat * BEAT, false, (s) => bell(mtof(m), s, 2.4, 0.05));
    });
  }

  function fill(until) {
    let added = false;
    while (nextChordTime < until) {
      planChord(nextChordTime);
      nextChordTime += CHORD;
      added = true;
    }
    if (added) queue.sort((a, b) => a.t - b.t);
  }

  /** Hand due events to the audio thread. Late short notes are dropped, not burst. */
  function pump(now) {
    fill(now + 8);
    while (queue.length && queue[0].t < now + LOOKAHEAD) {
      const e = queue.shift();
      if (e.t < now - 0.06 && !e.long) continue;
      e.run(Math.max(e.t, now + 0.01));
    }
  }

  /** Offline rendering helper: schedule everything up to `until` seconds. */
  function scheduleAll(until) {
    fill(until);
    queue.sort((a, b) => a.t - b.t);
    while (queue.length && queue[0].t < until) {
      const e = queue.shift();
      e.run(e.t);
    }
  }

  let timer = null;
  return {
    ctx,
    scheduleAll,
    start() {
      nextChordTime = ctx.currentTime + 0.25;
      pump(ctx.currentTime);
      timer = setInterval(() => pump(ctx.currentTime), 150);
    },
    setLevel(v, immediate = false) {
      if (immediate) out.gain.value = v;
      else out.gain.setTargetAtTime(v, ctx.currentTime, v === 0 ? 0.15 : 0.9);
    },
    chime() {
      const t = ctx.currentTime + 0.03;
      [84, 88, 91, 95, 96, 100].forEach((m, i) => bell(mtof(m), t + i * 0.07, 1.4, 0.035));
    },
    stop() {
      clearInterval(timer);
      ctx.close();
    },
  };
}

/* --------------------------- app-facing singleton -------------------------- */
let live = null;
let muted = false;

export function startMusic() {
  if (live) {
    if (live.ctx.state !== 'running') live.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC({ latencyHint: 'playback' });
  live = createMusic(ctx);
  ctx.resume();
  live.start();
  live.setLevel(muted ? 0 : LEVEL);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && live && live.ctx.state !== 'running') live.ctx.resume();
  });
}

export function setMuted(m) {
  muted = m;
  if (live) live.setLevel(m ? 0 : LEVEL);
}

export function isStarted() {
  return !!live;
}

/** Short ascending sparkle for big moments (gift opening, wish). */
export function sparkle() {
  if (live && !muted) live.chime();
}

export function stopMusic() {
  live?.stop();
  live = null;
}
