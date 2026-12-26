// Car parks, squares and pedestrian areas of the city, from the map. A plough clears them: no drifts and no trees inside, trodden snow over asphalt, a heap of
// snow in a corner, cars in the marked rows. The rows were laid out beforehand from the outline of every car park, the houses around it and the drives across it.
const G = 50, key = (a, b) => (a + 512) * 2048 + b + 512;
export function createLots(D, dec, hash2) {
  const L = [], grid = new Map();
  for (const [t, a, r] of D.lots || []) { const p = dec(a, 0); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, s = 0; const n = p.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]); s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
    const o = { t, p, r, x0, x1, z0, z1, area: Math.abs(s) / 2, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; L.push(o);
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) { const k = key(gx, gz), l = grid.get(k); if (l) l.push(o); else grid.set(k, [o]); } }
  const pip = (p, x, z) => { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (p[j * 2] - p[i * 2]) * (z - zi) / (zj - zi) + p[i * 2]) c = !c; } return c; };
  function at(x, z) { const l = grid.get(key(Math.floor(x / G), Math.floor(z / G))); if (!l) return null; for (const o of l) if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(o.p, x, z)) return o; return null; }
  // every place of the rows: x, z, heading of the car, 1 when it stands along the kerb
  function* stalls(o) { const r = o.r; let X = 0, Y = 0; for (let i = 0; i < r.length; i += 4) { X += r[i]; Y += r[i + 1]; const a = r[i + 2] * Math.PI / 180, c = r[i + 3], al = c < 0, st = al ? 6.2 : 2.6, ca = Math.cos(a), sa = Math.sin(a), h = al ? Math.atan2(ca, -sa) : Math.atan2(-sa, -ca); for (let k = 0; k < Math.abs(c); k++) yield [X / 10 + ca * st * k, -(Y / 10 + sa * st * k), h, al ? 1 : 0]; } }
  const path = (g, o, X, Z) => { const p = o.p; g.moveTo(X(p[0]), Z(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1])); g.closePath(); };
  // t: 0 only car parks, 1 only squares, nothing: both
  function draw(g, X, Z, ax, bx, az, bz, t) { g.beginPath(); for (const o of L) if ((t === undefined || o.t === t) && o.x1 > ax && o.x0 < bx && o.z1 > az && o.z0 < bz) path(g, o, X, Z); g.fill('nonzero'); }
  // the corner where the plough leaves its heap: deep enough inside the outline and away from the drives
  function corner(o, ok, skip) { const n = o.p.length / 2; let best = null, bs = 0; for (let i = 0; i < n; i++) { const x = o.p[i * 2], z = o.p[i * 2 + 1], a = (i + n - 1) % n, b = (i + 1) % n; let ax = o.p[a * 2] - x, az = o.p[a * 2 + 1] - z, bx = o.p[b * 2] - x, bz = o.p[b * 2 + 1] - z; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 5 || lb < 5) continue; ax /= la; az /= la; bx /= lb; bz /= lb; const c = ax * bx + az * bz; if (c > 0.6 || c < -0.7) continue; const l = Math.hypot(ax + bx, az + bz), cx = x + (ax + bx) / l * 3.1, cz = z + (az + bz) / l * 3.1; if (!pip(o.p, cx, cz) || skip && Math.hypot(cx - skip[0], cz - skip[1]) < 14 || !ok(cx, cz)) continue; const s = hash2(cx, cz) + 0.01; if (s > bs) { bs = s; best = [cx, cz]; } } return best; }
  return { L, at, stalls, draw, corner, pip };
}
// a heap of ploughed snow: rings of a mound with uneven sides
export function heap(A, x, z, r, h, C, rnd) { const n = 11, R = [[1, -0.12], [0.86, 0.16], [0.62, 0.52], [0.36, 0.84], [0.12, 1]], q = [], a0 = rnd() * 6.28, sq = 0.75 + rnd() * 0.25; for (let i = 0; i < n; i++) q.push(0.82 + rnd() * 0.36); const P = (j, i) => { const k = q[i % n], a = a0 + i * 6.2832 / n, d = R[j][0] * r * (j < 3 ? k : 1); return [x + Math.cos(a) * d, R[j][1] * h * (j > 0 && j < 4 ? 1.1 - 0.2 * k : 1), z + Math.sin(a) * d * sq]; };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = P(j, i), b = P(j, i + 1), c = P(j + 1, i + 1), d = P(j + 1, i), e = C[j ? 0 : 3], f = C[0]; A.tri(...a, ...b, ...c, a[0] - x, 1, a[2] - z, e, e, f); A.tri(...a, ...c, ...d, a[0] - x, 1, a[2] - z, e, f, f); }
  const t = [x, h * 1.02, z]; for (let i = 0; i < n; i++) A.tri(...P(4, i), ...P(4, i + 1), ...t, 0, 1, 0, C[0], C[0], C[0]); }
