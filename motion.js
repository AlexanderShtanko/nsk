// Driving and skiing physics. Everything counts on the flat map (y = height above the ground); the relief comes in through terrH / terrG as the
// component of gravity along the slope and as the absolute height of the ground, which lets a car or a skier fly off a crest.
const G0 = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angN = a => a - Math.round(a / 6.283185) * 6.283185;

export function createMotion(W) {   // W: terrH, terrG, nearestEdge, solidAt, obstAt, iceN, inSquare, inW, weather(), cars() -> flat list of [x, z, yaw, half length, vx, vz, ref]
  const S = { mu: 0.6, rr: 0.015, dv: 0, rough: 0, k: 'road' };
  function surface(x, z, o = S) {
    const n = W.nearestEdge(x, z, 14, e => e.cls < 14); let k = 'snow';
    if (n && n.d < n.e.w / 2 + 0.5) k = n.e.cls <= 3 ? 'road' : n.e.cls <= 7 ? 'lane' : 'path'; else if (W.inSquare(x, z)) k = 'path';
    if (W.deck) k = W.deck(x, z) || k; o.k = k; o.dv = 0;
    if (k === 'road') { o.mu = 0.64; o.rr = 0.014; o.rough = 0.004; } else if (k === 'lane') { o.mu = 0.46; o.rr = 0.02; o.rough = 0.012; } else if (k === 'path') { o.mu = 0.4; o.rr = 0.025; o.rough = 0.014; } else { o.mu = 0.4; o.rr = 0.075; o.dv = 0.045; o.rough = 0.045; }
    if (k !== 'road' && k !== 'snow' && 0.6 * W.iceN(x * 0.16, z * 0.16) + 0.4 * W.iceN(x * 0.45 + 17, z * 0.45 + 17) > 0.56) { o.mu = 0.17; o.k = 'ice'; }
    if (W.weather() === 2) o.mu *= 0.85; return o;
  }
  const solid = (x, z, r) => W.solidAt(x, z) || W.obstAt(x, z, r) || !W.inW(x, z, -15);
  // direction out of whatever stands at (x, z): the average of the free directions around the point
  function outward(x, z, r, o) { let nx = 0, nz = 0; for (const q of [0.35, 0.8, 1.5]) { for (let i = 0; i < 16; i++) { const a = i * 0.3927, c = Math.cos(a), s = Math.sin(a); if (!solid(x + c * q, z + s * q, r)) { nx += c; nz += s; } } if (Math.hypot(nx, nz) > 1) break; } const l = Math.hypot(nx, nz); if (l < 0.5) return false; o[0] = nx / l; o[1] = nz / l; return true; }
  // ---------------------------------------------------------------- car: single-track model with tyre slip, a friction circle, weight transfer, gearbox
  const M = 1350, IZ = 2100, LA = 1.25, LB = 1.42, L = LA + LB, HCG = 0.52, RW = 0.31, FD = 4.1, GR = [3.6, 2.05, 1.36, 0.97, 0.76], RIM = [[0.82, 1.95], [-0.82, 1.95], [0.82, -1.95], [-0.82, -1.95], [0.86, 0.75], [-0.86, 0.75], [0.86, -0.75], [-0.86, -0.75], [0, 2.05], [0, -2.05]], sF = {}, sR = {}, _n = [0, 0];
  const torque = r => r < 900 ? 150 : r < 4000 ? 158 + 52 * Math.sin((r - 900) / 3100 * 1.5708) : 210 - (r - 4000) * 0.03;
  function carReset(c) { Object.assign(c, { w: 0, st: 0, gear: 0, rpm: 900, shT: 0, ax: 0, slip: 0, spin: 0, Y: null, vY: 0, air: 0, bz: 0, bzv: 0, bp: 0, bpv: 0, br: 0, brv: 0, thr: 0, brake: 0, hitV: 0, surf: 'road', gp: 0, gr: 0 }); }
  // help = true: studded winter tyres and stability control. The steering asks for no more than the tyres can give, the turn follows the front wheels and a slide is
  // caught before it grows; the handbrake still breaks the rear loose. help = false: the bare car.
  const HELP = { on: true };
  function car(c, dt, thr, steer, hb) {
    const help = HELP.on && !hb;
    if (c.w === undefined) carReset(c); c.hitV = 0; if (c.sx !== undefined && Math.hypot(c.sx - c.x, c.sz - c.z) > 12) { c.sx = undefined; c.w = 0; c.Y = null; c.air = 0; }
    let fx = Math.sin(c.h), fz = Math.cos(c.h); surface(c.x + fx * LA, c.z + fz * LA, sF); surface(c.x - fx * LB, c.z - fz * LB, sR); if (HELP.on) for (const o of [sF, sR]) o.mu = Math.max(o.mu * 1.25, 0.34); c.surf = sR.k;
    const g = W.terrG(c.x, c.z, 2), gx = g[0], gz = g[1], n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    c.gp = gx * fx + gz * fz; c.gr = gx * -fz + gz * fx;   // slope along the car and towards its right side
    const v0 = c.vx * fx + c.vz * fz, braking = thr < 0 && v0 > 0.6 || thr > 0 && v0 < -0.6, drive = braking ? 0 : thr; c.thr = thr; c.brake = braking || hb ? 1 : 0;
    const sp0 = Math.abs(v0), beta = sp0 > 3 ? Math.atan2(c.vx * -fz + c.vz * fx, sp0) : 0, mu = Math.min(sF.mu, sR.mu), lim = HELP.on ? Math.min(0.6, Math.atan(L * mu * G0 * 0.74 / Math.max(3, v0 * v0)) + 0.012) : Math.min(0.6, Math.atan(L * sF.mu * G0 * 1.25 / Math.max(4, v0 * v0)) + 0.09);
    let stT = clamp(steer, -1, 1) * lim; if (v0 > 4) stT = clamp(stT + clamp(beta, -0.45, 0.45) * (HELP.on ? 0.25 : 0.55), -0.62, 0.62);   // the driver steers into a skid a little by himself
    if (HELP.on) { const q = lim / 0.17 + (Math.abs(stT) < Math.abs(c.st) ? 0.9 : 0.25); c.st += clamp((stT - c.st) * Math.min(1, dt * 11), -q * dt, q * dt); }   // lock to lock takes about as long at any speed, the wheel comes back quicker
    else c.st += clamp(stT - c.st, -2.6 * dt, 2.6 * dt);
    // gearbox
    c.shT = Math.max(0, c.shT - dt); if (v0 < -0.3 || drive < 0) c.gear = 0; else if (!c.shT) { const r = sp0 / RW * FD * GR[c.gear] * 9.55, up = 2600 + 2700 * Math.abs(thr); if (r > up && c.gear < 4) { c.gear++; c.shT = 0.25; } else if (c.gear > 0 && sp0 / RW * FD * GR[c.gear - 1] * 9.55 < up * 0.62) { c.gear--; c.shT = 0.2; } }
    const ratio = FD * GR[c.gear], rw = Math.max(900, sp0 / RW * ratio * 9.55); let spin = 0, slipV = 0;
    for (let i = 0; i < n; i++) {
      fx = Math.sin(c.h); fz = Math.cos(c.h); const rx = -fz, rz = fx; let vx = c.vx * fx + c.vz * fz, vy = c.vx * rx + c.vz * rz; const av = Math.abs(vx), sg = vx < 0 ? -1 : 1;
      let axT = 0, azT = 0;
      if (c.air < 0.12) {
        const N = M * G0 / (1 + gx * gx + gz * gz), tr = clamp(c.ax, -8, 8) * M * HCG / L, Nf = Math.max(500, N * LB / L - tr - N * c.gp * HCG / L), Nr = Math.max(500, N * LA / L + tr + N * c.gp * HCG / L), Pf = sF.mu * Nf, Pr = sR.mu * Nr;
        let Ff = 0, Fr = 0;
        if (drive) { const F = drive < 0 ? drive * 5200 * clamp(1.25 - av / 7, 0, 1) : c.shT > 0.08 ? 0 : Math.min(torque(rw) * ratio * 0.88 / RW, 95000 / Math.max(3, av)) * drive; Ff = F * 0.45; Fr = F * 0.55; }
        else if (!braking) { const eb = av > 0.4 ? -sg * (140 + 26 * GR[c.gear] * Math.min(av, 14)) : 0; Ff = eb / 2; Fr = eb / 2; }   // engine braking
        if (braking) { const B = 11500 * Math.abs(thr); Ff = -sg * B * 0.64; Fr = -sg * B * 0.36; }
        const cap = (F, P) => { const lm = help && !braking ? 0.6 : 0.93; if (Math.abs(F) > P * lm) { spin = Math.max(spin, help && !braking ? 0 : Math.abs(F) / P - 0.93); return Math.sign(F) * P * (help ? braking ? 0.86 : 0.6 : 0.9); } return F; };   // ABS and traction control keep a rest of the grip for steering
        Ff = cap(Ff, Pf); Fr = cap(Fr, Pr);
        const d = Math.max(0.6, av), af = Math.atan2(vy + LA * c.w, d) - c.st * sg, ar = Math.atan2(vy - LB * c.w, d), Cf = 8.5, Cr = 9.5;
        let Yf = -Pf * Math.tanh(Cf * af) * Math.sqrt(Math.max(0.12, 1 - (Ff / Pf) ** 2)), Yr = -Pr * Math.tanh(Cr * ar) * Math.sqrt(Math.max(0.12, 1 - (Fr / Pr) ** 2));
        if (hb) { const wy = vy - LB * c.w, l = Math.hypot(vx, wy); if (l > 0.3) { Fr = -Pr * vx / l; Yr = -Pr * 0.8 * wy / l; spin = Math.max(spin, 0.5); } else { Fr = clamp(-vx * M / h * 0.3, -Pr, Pr); } }
        slipV = Math.max(slipV, Math.max(Math.abs(ar), Math.abs(af)) > 0.1 ? Math.abs(vy) + Math.abs(c.w) * 0.6 : 0);
        const cs = Math.cos(c.st), sn = Math.sin(c.st), rr = (sF.rr + sR.rr) / 2, res = -sg * Math.min(av / h * M * 0.5, M * (G0 * rr + (sF.dv + sR.dv) / 2 * av)) - 0.42 * vx * av;
        const X = Ff * cs - Yf * sn + Fr + res, Y = Yf * cs + Ff * sn + Yr; axT = X / M; azT = Y / M; c.ax += (axT - c.ax) * Math.min(1, h * 14); c.w += (LA * (Yf * cs + Ff * sn) - LB * Yr) / IZ * h; c.ay = azT;
        vx += axT * h; vy += azT * h; if (Math.sign(vx) !== sg && av < 0.4 && !drive) vx = 0;
        if (help && av > 2.5) { const wt = clamp(vx * Math.tan(c.st) / (L * (1 + av * av / 1400)), -mu * G0 / av, mu * G0 / av), q = sstep(2.5, 6, av); c.w += clamp((wt - c.w) * 7, -5, 5) * h * q;   // yaw moment of the single braked wheels
          const vk = wt * LB * 0.6 - wt * av * av * 0.004, dv = vy - vk, a = Math.max(1.5, mu * G0 * 0.55); vy -= clamp(dv * 5, -a, a) * h * q; }
        const k = sstep(0.8, 3.2, Math.abs(vx)), wk = vx * Math.tan(c.st) / L; if (k < 1) { const q = 1 - (1 - k) * Math.min(1, h * 25); c.w = wk + (c.w - wk) * q; vy = wk * LB + (vy - wk * LB) * q; }
        c.vx = fx * vx + rx * vy - G0 * gx * h; c.vz = fz * vx + rz * vy - G0 * gz * h;
        if (!drive && Math.abs(vx) < 0.35 && Math.abs(vy) < 0.4 && Math.hypot(gx, gz) < sR.mu * 0.95) { c.vx = c.vz = c.w = 0; }   // the brakes hold the car on a slope
      } else { c.ax *= 0.98; c.w *= 1 - 0.2 * h; }
      c.h -= c.w * h; c.x += c.vx * h; c.z += c.vz * h;
    }
    c.rpm += ((spin > 0.2 && drive ? Math.min(5600, rw + 2200 * Math.min(1, spin)) : rw) - c.rpm) * Math.min(1, dt * 9); c.spin = spin; c.slip = slipV + (hb && sp0 > 1 ? sp0 * 0.4 : 0) + (braking && spin > 0 ? sp0 * 0.2 : 0);
    // hops: the body flies on along its trajectory when the ground falls away faster
    const H = W.terrH(c.x, c.z), hv = Math.hypot(c.vx, c.vz); if (c.Y === null || Math.abs(c.Y - H) > 6) { c.Y = H; c.vY = 0; } const climb = c.vx * gx + c.vz * gz; c.vY -= G0 * dt; c.Y += c.vY * dt; c.air = c.Y - H;
    if (c.air <= 0.03 || c.air < 0.1 && c.vY <= climb) { const d = climb - c.vY; if (d > 1.2) { c.bzv -= Math.min(2.6, d * 0.45); if (d > 2.5) c.land = d; } c.Y = H; c.vY = climb; c.air = 0; }
    // collisions: impulse at the touching point, the car slides along walls and is turned by the blow
    const hit = (px, pz, nx, nz, ovx, ovz, push) => { const lx = px - c.x, lz = pz - c.z, pvx = c.vx - c.w * -lz - ovx, pvz = c.vz - c.w * lx - ovz, vn = pvx * nx + pvz * nz; c.x += nx * push; c.z += nz * push; if (vn >= 0) return; const rn = lx * nz - lz * nx, tx = -nz, tz = nx, vt = pvx * tx + pvz * tz, j = -(1 + 0.22) * vn / (1 / M + rn * rn / IZ), jt = clamp(-vt * M * 0.5, -0.35 * j, 0.35 * j), rt = lx * tz - lz * tx; c.vx += (nx * j + tx * jt) / M; c.vz += (nz * j + tz * jt) / M; c.w -= clamp((rn * j + rt * jt) / IZ, -2.5, 2.5) * 0.8; c.hitV = Math.max(c.hitV, -vn); };
    const x0 = c.x - c.vx * dt, z0 = c.z - c.vz * dt;
    for (let it = 0; it < 4; it++) { const s = Math.sin(c.h), q = Math.cos(c.h); let any = false; for (const [a, b] of RIM) { const px = c.x - q * a + s * b, pz = c.z + s * a + q * b; if (!solid(px, pz, 0.55)) continue; any = true; if (!outward(px, pz, 0.55, _n)) { const dx = c.x - px, dz = c.z - pz, l = Math.hypot(dx, dz) || 1; _n[0] = dx / l; _n[1] = dz / l; } if (_n[0] * (c.x - px) + _n[1] * (c.z - pz) < -0.6) { _n[0] *= -1; _n[1] *= -1; } hit(px, pz, _n[0], _n[1], 0, 0, 0.05); } if (!any) break; }
    if (solid(c.x, c.z, 0.5)) { c.x = c.sx ?? x0; c.z = c.sz ?? z0; c.h = c.sh ?? c.h; c.vx = c.vz = c.w = 0; } else { let ok = true; const s = Math.sin(c.h), q = Math.cos(c.h); for (const [a, b] of RIM) if (solid(c.x - q * a + s * b, c.z + s * a + q * b, 0.55)) { ok = false; break; } if (ok) { c.sx = c.x; c.sz = c.z; c.sh = c.h; } }
    for (const o of W.cars(c.x, c.z)) { const s = Math.sin(o[2]), q = Math.cos(o[2]), m = Math.max(1, Math.round(o[3] / 1.05) - 1); for (let i = -m; i <= m; i++) { const ox = o[0] + s * i * (o[3] - 0.95) / m, oz = o[1] + q * i * (o[3] - 0.95) / m; for (const f of [-1.15, 0, 1.15]) { const mx = c.x + Math.sin(c.h) * f, mz = c.z + Math.cos(c.h) * f, dx = mx - ox, dz = mz - oz, d = Math.hypot(dx, dz); if (d > 1.85 || d < 0.01) continue; hit(mx - dx / d * 0.9, mz - dz / d * 0.9, dx / d, dz / d, o[4], o[5], Math.min(0.12, 1.85 - d)); if (o[6]) o[6].v *= 0.4; } } }
    // body on its springs: squat, dive, lean, shaking on rough ground
    const rough = (sF.rough + sR.rough) / 2, ph = (c.x * 1.7 + c.z * 1.3), wob = rough * Math.min(1, hv / 6) * (Math.sin(ph) + 0.7 * Math.sin(ph * 2.3 + 1)), wob2 = rough * Math.min(1, hv / 6) * Math.sin(ph * 1.4 + 2);
    const m = Math.max(1, Math.ceil(dt / 0.012)), e = dt / m, pT = clamp(-c.ax * 0.0085, -0.055, 0.055) + wob * 0.35, rT = clamp((c.ay || 0) * 0.0115, -0.075, 0.075) + wob2 * 0.5; for (let i = 0; i < m; i++) { c.bzv += ((wob - c.bz) * 170 - c.bzv * 13) * e; c.bz = clamp(c.bz + c.bzv * e, -0.13, 0.15); c.bpv += ((pT - c.bp) * 95 - c.bpv * 9) * e; c.bp += c.bpv * e; c.brv += ((rT - c.br) * 85 - c.brv * 8) * e; c.br += c.brv * e; }
  }
  // ---------------------------------------------------------------- skis: h = direction of the skis (same sense as the look yaw: 0 looks to -z)
  const sk = {}; let fell = 0;
  function skiReset(s, yaw) { Object.assign(s, { h: yaw, vx: 0, vz: 0, Y: null, vY: 0, air: 0, ph: 0, push: 0, lean: 0, crouch: 0, fall: 0, edge: 0, v: 0, hop: false }); }
  const KIT0 = { push: 1, mu: 1, top: 1 };
  function ski(p, s, dt, f, r, yaw, sprint, jump) {
    surface(p.x, p.z, sk); const g = W.terrG(p.x, p.z, 1.5), gx = g[0], gz = g[1]; if (s.fall > 0) { s.fall -= dt; f = r = 0; }
    const dh = angN(yaw - s.h), v0 = Math.hypot(s.vx, s.vz), rate = 3.4 / (1 + v0 * 0.12); const oh = s.h; s.h += clamp(dh, -rate * dt, rate * dt); s.turn = (s.h - oh) / Math.max(dt, 1e-3);
    const ux = -Math.sin(s.h), uz = -Math.cos(s.h), rx = -uz, rz = ux; let v = s.vx * ux + s.vz * uz, l = s.vx * rx + s.vz * rz; const slope = gx * ux + gz * uz, side = gx * rx + gz * rz;
    s.slope = slope; s.side = side; s.surf = sk.k; const onSnow = sk.k !== 'road', mu = W.run && W.run(p.x, p.z) ? 0.014 : sk.k === 'snow' ? 0.038 : sk.k === 'ice' ? 0.02 : sk.k === 'road' ? 0.16 : 0.032, kt = s.kit || KIT0;
    if (s.air < 0.06) {
      const plough = f < 0 ? -f : 0, vm = (sprint ? 8.5 : 5.6) * kt.top; let a = -G0 * slope; s.push = 0;
      if (f > 0) { const w = Math.max(0, 1 - Math.max(0, v) / vm); a += (sprint ? 3.4 : 2.3) * kt.push * f * w; s.push = v < vm ? f * (0.4 + 0.6 * w) : 0; if (slope > 0.02 && v < 1.5) { const climb = clamp(1.3 - slope * 1.8, 0.35, 1.2); if (v < climb) { v += (climb - v) * Math.min(1, dt * 5); a = Math.max(a, 0); } } }   // herringbone steps up a slope
      const fr = G0 * mu * kt.mu + plough * 3.6 + Math.abs(s.turn) * Math.min(v0, 12) * 0.05 + 0.0042 * v * v; if (f <= 0 && Math.abs(v) < 0.25 && G0 * Math.abs(slope) < G0 * (mu + 0.045) + plough * 5) { v = 0; a = 0; } else { v += a * dt; v -= Math.sign(v) * Math.min(Math.abs(v), fr * dt); }
      if (v < 0) v = Math.max(v, f > 0 ? 0 : -1.2);
      const grip = onSnow ? 13 : 7, dl = Math.min(Math.abs(l), grip * dt), nl = l - Math.sign(l) * dl; s.edge = dl / Math.max(dt, 1e-3) / grip * Math.min(1, v0 / 5); if (v > 0) v += Math.max(0, Math.hypot(v, l) - Math.hypot(v, nl)) * 0.8; l = nl; l -= Math.abs(side) > 0.35 ? G0 * side * 0.25 * dt : 0;   // carving: edges turn the motion along the skis, most of the speed stays
      s.vx = ux * v + rx * l; s.vz = uz * v + rz * l; if (jump) { s.vY = Math.max(s.vY, 0) + 2.9; s.air = 0.07; s.Y = W.terrH(p.x, p.z) + 0.07; s.hop = true; }
    } else s.push = 0;
    s.v = v; const nx = p.x + s.vx * dt, nz = p.z + s.vz * dt, bad = (x, z) => solid(x, z, 0.5) || solid(x + ux * 0.6, z + uz * 0.6, 0.45);
    if (!bad(nx, nz)) { p.x = nx; p.z = nz; } else { const sp = Math.hypot(s.vx, s.vz); if (!bad(nx, p.z)) { p.x = nx; s.vz = 0; } else if (!bad(p.x, nz)) { p.z = nz; s.vx = 0; } else { s.vx = s.vz = 0; if (solid(p.x, p.z, 0.5) && outward(p.x, p.z, 0.5, _n)) { p.x += _n[0] * 0.1; p.z += _n[1] * 0.1; } } const lost = sp - Math.hypot(s.vx, s.vz); if (lost > 5) { s.fall = 1.4; s.vx = s.vz = 0; s.crash = lost; } }
    const H = W.terrH(p.x, p.z), g2 = W.terrG(p.x, p.z, 1.5), climb = s.vx * g2[0] + s.vz * g2[1]; if (s.Y === null || Math.abs(s.Y - H) > 8) { s.Y = H; s.vY = 0; s.air = 0; } s.vY -= G0 * dt; s.Y += s.vY * dt; s.air = s.Y - H;
    if (s.air <= 0.02 || !s.hop && s.air < 0.14 && s.vY <= climb + 0.6) { const d = climb - s.vY; if (d > 1.5) { s.landed = d; s.crouch = Math.min(1, d * 0.16); if (d > 11) { s.fall = 1.4; s.vx *= 0.2; s.vz *= 0.2; } } s.Y = H; s.vY = climb; s.air = 0; s.hop = false; } else if (s.air > 0.14) s.hop = true;
    s.ph += dt * (s.push > 0 ? (sprint ? 1.15 : 0.85) : 0); s.crouch += ((v > 9 && f >= 0 ? 0.75 : v > 3.5 ? 0.35 : 0.12) - s.crouch) * Math.min(1, dt * 4); s.lean += (clamp(-s.turn * Math.min(v0, 14) * 0.05, -0.42, 0.42) - s.lean) * Math.min(1, dt * 7);
  }
  return { HELP, surface, car, carReset, ski, skiReset };
}
