export const ease = {
  linear: (t) => t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  inBack: (t) => {
    const c1 = 1.70158;
    return (c1 + 1) * t * t * t - c1 * t * t;
  },
};

/** Minimal frame-driven tween runner. Durations are in seconds. */
export class Tweens {
  constructor() {
    this.items = [];
  }

  to(duration, fn, { delay = 0, ease: e = ease.inOutCubic } = {}) {
    return new Promise((resolve) => {
      this.items.push({ d: duration, delay, t: 0, fn, e, resolve });
    });
  }

  wait(seconds) {
    return this.to(seconds, () => {}, { ease: ease.linear });
  }

  update(dt) {
    for (const it of this.items.slice()) {
      let step = dt;
      if (it.delay > 0) {
        it.delay -= dt;
        if (it.delay > 0) continue;
        step = -it.delay;
        it.delay = 0;
      }
      it.t += step;
      const raw = Math.min(1, it.d <= 0 ? 1 : it.t / it.d);
      it.fn(it.e(raw), raw);
      if (raw >= 1) {
        this.items.splice(this.items.indexOf(it), 1);
        it.resolve();
      }
    }
  }

  clear() {
    this.items.length = 0;
  }
}
