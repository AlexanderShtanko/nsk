// Keeps the game smooth on the device it runs on. The sharpness of the picture follows the measured frame time; if a smaller picture does not help
// (the processor or a 30 Hz power saving mode is the limit), it is given back and fewer people and cars are tried instead; if that does not help either, all is left as it was.
export function createTuner({ min = 0.6, set, crowd, lower }) {
  const S = { k: 1, c: 1, wait: 1.5, base: 0, steps: 0, good: 0, cap: 1, capT: 0, stage: 0, rest: 0, far: 60, up: 0 }; let acc = 0, n = 0, worst = 0, gaps = 0;
  const reset = (w = 1.5) => { acc = n = worst = 0; S.wait = w; };
  const apply = k => { S.k = Math.round(Math.max(min, Math.min(1, k)) * 100) / 100; set(S.k); reset(1); };
  return { S, reset, full() { S.steps = S.stage = S.good = S.rest = 0; S.cap = 1; if (S.k !== 1) apply(1); if (S.c !== 1) { S.c = 1; crowd(1); } },
    // dt: seconds of real time since the last frame
    frame(dt) {
      if (dt > 0.5) { if (++gaps < 3) { reset(1); return; } dt = Math.min(dt, 2); } else gaps = 0;   // one gap: the tab was away; several in a row: the device is that slow
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.rest > 0) S.rest -= dt; if (S.capT > 0 && (S.capT -= dt) <= 0) S.cap = 1;
      if (dt > 0.12 && worst < 3) { worst++; return; }   // single hitches are not the speed of the card
      acc += dt; n++; if (acc < 1.2 || n < (acc > 3 ? 4 : 8)) return;
      const ms = acc / n * 1000; acc = n = worst = 0;
      if (ms > 24) { S.good = 0; if (S.rest > 0) return;
        if (S.up) { S.cap = S.up; S.capT = S.far; S.far = Math.min(1800, S.far * 2); const u = S.up; S.up = 0; apply(u); return; }   // that was one step too many
        if (S.stage === 0) { if (!S.steps) S.base = ms;
          if (S.steps >= 3 && ms > S.base * 0.93) { S.stage = 1; S.steps = 0; S.base = ms; apply(1); S.c = 0.6; crowd(S.c); reset(4); return; }   // three steps down and nothing gained
          if (S.k > min + 0.01) { S.steps++; S.cap = S.k - 0.02; S.capT = S.far; apply(S.k * (ms > 40 ? 0.8 : 0.86)); return; }
          if (ms > 34 && lower && lower()) { this.full(); reset(3); return; }
          S.rest = 45; S.steps = 0; return; }
        if (ms > S.base * 0.93) { S.c = 1; crowd(1); if (ms > 36 && lower && lower()) { this.full(); reset(3); return; } }   // fewer people did not help: the screen itself is slow
        S.stage = 0; S.steps = 0; S.rest = S.far * 3; S.far = Math.min(900, S.far * 2); return; }
      if (ms < 18.5) { S.steps = 0; if (S.good >= 4) S.up = 0; if (S.k < Math.min(1, S.cap) && ++S.good >= 5) { S.good = 2; S.up = S.k; apply(Math.min(S.cap, S.k + 0.07)); } } else S.good = 0;
    } };
}
