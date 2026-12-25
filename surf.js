// Materials seen close by: granite, concrete, plaster, brick, painted metal with rust and hoarfrost, bronze, wood fibres, asphalt.
// One small tile is computed at the start and every material takes its grain, pores, cracks and stains from it at different sizes,
// so nothing is downloaded and the detail fades out by itself with the distance (mip levels).
// Channels: R - a random tone for every crystal / pebble, G - the rounded height of the pebbles, B - soft clouds, A - a network of cracks.
let T3 = null; const U = { tSf: { value: null }, sfO: { value: null }, sfK: { value: 1 } };
export const surfU = U;
export function initSurf(THREE, small) { T3 = THREE; const N = small ? 256 : 512, D = new Uint8Array(N * N * 4), rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const lat = (n, sd) => { const r = rnd(sd), a = Float32Array.from({ length: n * n }, r); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const w = q => ((q % n) + n) % n, a0 = w(i), a1 = w(i + 1), b0 = w(j) * n, b1 = w(j + 1) * n, p = a[b0 + a0] + (a[b0 + a1] - a[b0 + a0]) * f, q = a[b1 + a0] + (a[b1 + a1] - a[b1 + a0]) * f; return p + (q - p) * g; }; };
  const cells = (n, sd) => { const r = rnd(sd), P = Float32Array.from({ length: n * n * 3 }, r), o = [0, 0, 0]; return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9, id = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const k = ((((j + y) % n) + n) % n * n + ((i + x) % n + n) % n) * 3, dx = i + x + 0.1 + 0.8 * P[k] - u, dy = j + y + 0.1 + 0.8 * P[k + 1] - v, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = P[k + 2]; } else if (d < d2) d2 = d; } o[0] = Math.sqrt(d1); o[1] = Math.sqrt(d2) - o[0]; o[2] = id; return o; }; };
  const peb = cells(N / 8, 5), net = cells(5, 9), L = [lat(5, 1), lat(11, 2), lat(23, 3), lat(47, 4), lat(97, 6)], cl = (u, v) => L[0](u, v) * 0.36 + L[1](u, v) * 0.27 + L[2](u, v) * 0.18 + L[3](u, v) * 0.12 + L[4](u, v) * 0.07, st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, k = (y * N + x) * 4, p = peb(u, v), id = p[2], ed = p[1], c = cl(u, v), wu = u + (L[1](u, v) - 0.5) * 0.09 + (L[3](u, v) - 0.5) * 0.02, wv = v + (L[1](v, u) - 0.5) * 0.09 + (L[3](v, u) - 0.5) * 0.02, e = net(wu, wv)[1];
    D[k] = id * 255; D[k + 1] = st(0, 0.45, ed) * (0.6 + 0.4 * id) * 255; D[k + 2] = st(0.24, 0.76, c) * 255; D[k + 3] = (1 - st(0.0, 0.022 + 0.02 * L[2](u, v), e)) * st(0.34, 0.52, L[0](v, u)) * 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 2 : 8; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: N, height: N, data: null }; };
  U.tSf.value = t; U.sfO.value = new THREE.Vector3(); }
// the origin of the detail follows the player in steps of 64 m: small numbers stay exact far from the centre of the map (every scale below repeats within 64 m)
export function followSurf(p, q) { const o = U.sfO.value; o.set(Math.round(p.x / 64) * 64, 0, Math.round(p.z / 64) * 64); U.sfK.value = q; }

export const SURF_FN = `uniform sampler2D tSf; uniform float sfK; float sfH = 0.0, sfR = -1.0, sfM = -1.0; vec2 sfu, sfx, sfy;
  vec4 sfT(float f){ return textureGrad(tSf, sfu * f, sfx * f, sfy * f); }
  vec4 sfS(vec2 f){ return textureGrad(tSf, sfu * f, sfx * f, sfy * f); }
  void sfAt(vec3 p, vec3 n){ vec3 a = abs(n), dx = dFdx(p), dy = dFdy(p); if (a.y > 0.62) { sfu = p.xz; sfx = dx.xz; sfy = dy.xz; } else if (a.x > a.z * 1.03) { sfu = p.zy; sfx = dx.zy; sfy = dy.zy; } else { sfu = p.xy; sfx = dx.xy; sfy = dy.xy; } }
  // k: 1 close by, 0 far away; c: colour; the height in metres is added to sfH
  void sfGranite(float k, float pol, inout vec3 c){ vec4 a = sfT(2.5), b = sfT(6.0); float cl = sfT(0.5).b, t = a.r * 0.7 + b.r * 0.3; float mica = 1.0 - smoothstep(0.20, 0.27, t), qz = smoothstep(0.70, 0.80, t);
    vec3 g = c * (0.78 + 0.44 * t) * mix(1.0, 0.30, mica); g = mix(g, vec3(dot(c, vec3(0.333))) * 1.45 + 0.03, qz * 0.65); c = mix(c, g * (0.86 + 0.28 * cl), k); float fr = smoothstep(0.52, 0.85, cl + 0.25 * (b.b - 0.5));
    c = mix(c, vec3(0.62, 0.66, 0.72), fr * 0.22 * k); sfR = mix(mix(0.72, 0.24, pol) + 0.10 * a.r + 0.12 * mica, 0.85, fr * 0.7); sfH += (a.g * 0.0008 * (1.0 - pol) + b.g * 0.0003 * (1.0 - pol) - mica * 0.0002) * k; }
  void sfConcrete(float k, float up, inout vec3 c){ vec4 a = sfT(8.0), b = sfT(1.5), d = sfT(0.25), e = sfT(3.0); float cl = sfT(0.5).b, pore = smoothstep(0.93, 0.97, e.r) * smoothstep(0.35, 0.8, e.g) * smoothstep(0.35, 0.65, b.b), ck = d.a * smoothstep(0.45, 0.62, d.b);
    c *= 1.0 + k * (0.30 * (a.r - 0.5) + 0.12 * (b.b - 0.5)) + 0.26 * (cl - 0.42) + 0.16 * (d.b - 0.42); c *= 1.0 - k * (0.55 * pore + 0.60 * ck);
    if (up < 0.5) { float run = sfS(vec2(1.515625, 0.125)).b * (0.62 + 0.55 * sfS(vec2(0.234375, 0.0625)).b), r2 = sfS(vec2(5.0, 0.25)).b; c *= 1.0 - 0.26 * smoothstep(0.52, 0.86, run) * (0.5 + r2 * 0.6); c = mix(c, vec3(0.60, 0.60, 0.58), 0.12 * smoothstep(0.66, 0.92, sfS(vec2(3.0, 0.1875)).b)); }
    sfR = 0.93 - 0.12 * a.r; sfH += k * (a.g * 0.0007 + b.b * 0.0012 - pore * 0.0014 - ck * 0.0030); }
  void sfPlaster(float k, inout vec3 c){ vec4 a = sfT(6.0), d = sfT(0.25); float m = sfT(1.0).b, ck = d.a * smoothstep(0.40, 0.60, d.b); c *= 1.0 + k * (0.16 * (a.r - 0.5) + 0.16 * (m - 0.5)); c *= 1.0 - 0.42 * ck * k; sfR = 0.94 - 0.08 * a.r; sfH += k * (a.g * 0.0011 + m * 0.0018 - ck * 0.0020); }
  // cr: where the paint may come off
  void sfPaint(float k, float up, float cr, inout vec3 c){ vec4 a = sfT(6.0), b = sfT(1.0); float m = sfT(3.0).b, cw = smoothstep(0.62, 0.92, sfT(0.21875).b + cr) * 0.27 + sfT(2.609375).b * 0.42 + sfT(9.0).b * 0.30, chip = smoothstep(0.735, 0.765, cw), halo = smoothstep(0.64, 0.75, cw), run = up < 0.5 ? smoothstep(0.60, 0.86, sfS(vec2(3.828125, 0.1875)).b) * smoothstep(0.55, 0.85, sfS(vec2(0.234375, 0.0625)).b + cr) : 0.0;
    vec3 rust = mix(vec3(0.040, 0.017, 0.010), vec3(0.155, 0.060, 0.024), a.r * 0.7 + m * 0.3); c *= 0.90 + 0.20 * b.b; c = mix(c, c * vec3(0.80, 0.52, 0.34) + rust * 0.12, max(halo * 0.6, run * 0.45) * k); c = mix(c, rust, chip * k); sfR = mix(0.36 + 0.16 * m, 0.95, chip); sfM = 0.0;
    float fr = smoothstep(0.50, 0.95, sfT(0.5).b * 0.5 + a.r * 0.18 + up * 0.55) * (1.0 - chip * 0.5); c = mix(c, vec3(0.66, 0.71, 0.78), fr * 0.50 * k); sfR = mix(sfR, 0.88, fr);   // hoarfrost settles from above
    sfH += k * (m * 0.0005 - chip * 0.0009 + chip * a.g * 0.0007 + fr * a.g * 0.0008); }
  void sfSteel(float k, inout vec3 c){ vec4 a = sfT(0.75), s = sfS(vec2(0.5, 14.0)); float cl = sfT(0.5).b; c *= 0.80 + 0.30 * a.r + 0.16 * (s.b - 0.5) * k; sfR = 0.30 + 0.26 * a.r + 0.16 * cl; sfM = 0.75; float rs = smoothstep(0.72, 0.86, cl * 0.6 + sfT(2.0).b * 0.4); c = mix(c, vec3(0.15, 0.055, 0.02), rs * 0.8 * k); sfR = mix(sfR, 0.95, rs); sfM *= 1.0 - rs; }
  void sfBronze(float k, float up, inout vec3 c){ vec4 a = sfT(4.0), b = sfT(1.0); float cl = sfT(0.5).b, run = sfS(vec2(3.0, 0.25)).b, pt = smoothstep(0.46, 0.74, cl * 0.45 + b.b * 0.35 + run * 0.28); vec3 br = vec3(0.115, 0.066, 0.034) * (0.75 + 0.5 * b.b), ve = vec3(0.075, 0.150, 0.125) * (0.7 + 0.6 * a.r); c = mix(c, mix(br, ve, pt * 0.8), 0.85); sfM = mix(0.78, 0.12, pt); sfR = mix(0.36 + 0.14 * a.r, 0.82, pt); sfH += k * (b.b * 0.0014 + a.g * 0.0004); }
  void sfWood(float k, inout vec3 c){ vec4 g = sfS(vec2(1.0, 12.0)), f = sfS(vec2(2.0, 40.0)); float ck = smoothstep(0.80, 0.90, sfS(vec2(0.5, 24.0)).b); c *= mix(1.0, (0.55 + 0.75 * g.b) * (0.80 + 0.40 * f.b) * (1.0 - 0.6 * ck), k); sfR = 0.80 + 0.12 * f.b; sfH += k * (g.b * 0.0014 + f.b * 0.0006 - ck * 0.0020); }
  void sfSnow(float k, inout vec3 c){ vec4 a = sfT(3.0), b = sfT(1.0); c *= mix(1.0, (0.90 + 0.13 * a.r) * (0.88 + 0.20 * b.b), k); sfR = 0.95; sfH += k * (a.b * 0.0030 + b.b * 0.0060); }
  // stones in bitumen, sealed and open cracks, salt, damp patches; amt: how much bare asphalt there is
  void sfAsphalt(float k, float amt, inout vec3 c){ vec4 a = sfT(1.25), b = sfT(4.0), d = sfT(0.125); float cl = sfT(0.25).b, m = sfT(1.0).b, st = smoothstep(0.25, 0.7, a.g), w = smoothstep(0.42, 0.72, cl);
    vec3 stn = mix(vec3(0.055), mix(vec3(0.20, 0.185, 0.17), vec3(0.26, 0.27, 0.285), b.r), a.r) * (0.85 + 0.3 * b.r), q = mix(vec3(0.030, 0.030, 0.033), stn, st * 0.60); float L = dot(c, vec3(0.333)); vec3 g = mix(c, c * (q / 0.085), 0.55);
    float dark = d.a * smoothstep(0.42, 0.58, d.b), ck = sfT(0.5).a * smoothstep(0.55, 0.70, cl); g = mix(g, vec3(0.012), dark * 0.85); g *= 1.0 - 0.75 * ck; g = mix(g, vec3(0.34, 0.35, 0.37), 0.30 * smoothstep(0.60, 0.95, m * 0.5 + sfT(0.375).b * 0.5) * (1.0 - dark)); g *= mix(1.0, 0.66, w);
    c = mix(c, g, k * amt); sfR = mix(mix(0.92 - 0.10 * a.r, 0.30 + 0.25 * m, w * 0.8), 0.34, dark); sfH += k * amt * (a.g * mix(0.0013, 0.0008, w) * (1.0 - dark) + m * 0.0030 - ck * 0.0030); }
  vec3 sfBump(vec3 n, vec3 vp){ vec3 sx = dFdx(-vp), sy = dFdy(-vp), r1 = cross(sy, n), r2 = cross(n, sx); float dt = dot(sx, r1); vec2 h = clamp(vec2(dFdx(sfH), dFdy(sfH)), -vec2(length(sx), length(sy)) * 0.8, vec2(length(sx), length(sy)) * 0.8); return normalize(abs(dt) * n - sign(dt) * (h.x * r1 + h.y * r2)); }
  // painted solids carry only a colour: the material is guessed from it. met: everything that is not snow or wood is metal
  void sfAuto(vec3 p, vec3 n, float met, float d, vec3 o, inout vec3 c){ sfAt(p, n); float k = 1.0 - smoothstep(12.0, 30.0, d), mx = max(o.r, max(o.g, o.b)), mn = min(o.r, min(o.g, o.b)), sat = (mx - mn) / max(mx, 0.002), L = dot(o, vec3(0.333));
    if (L > 0.60 && sat < 0.22 && n.y > 0.3) { sfSnow(k, c); return; }
    if (o.r > o.g && o.g > o.b && o.b < o.r * 0.52 && o.g > o.r * 0.42 && o.g < o.r * 0.86 && L < 0.34) { sfWood(k, c); return; }
    if (met > 2.5 && n.y > 0.8) { if (L > 0.24) sfSnow(k, c); else { sfAsphalt(k, 1.0, c); } return; }
    if (L > 0.60 && met > -0.5 && met < 2.5) { sfPaint(k, n.y, -1.0, c); return; }
    if (met > 0.5 && met < 2.5 || sat > 0.42 || L < 0.045) sfPaint(k, n.y, met > 1.5 && met < 2.5 ? -0.30 : -0.05, c); else if (met < -0.5) sfGranite(k, 0.5, c); else sfConcrete(k, n.y, c); }
`;
const VAR = 'uniform vec3 sfO; varying vec3 vSfP, vSfN;\n';
// kind: 0 - guessed from the colour, 1 - metal, 2 - neat metal without rust, -1 - granite; local: the object moves, so the detail is tied to the object
export function rich(m, kind = 0, local = false) { if (!T3 || m.userData.sf === m.onBeforeCompile) return m; const base = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
  const f = function (sh, r) { base.call(m, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = VAR + sh.vertexShader.replace('#include <project_vertex>', `{ vec4 sp = vec4(position, 1.0); vec3 sn = normal;
${local ? 'vSfP = sp.xyz; vSfN = sn;' : `#ifdef USE_INSTANCING
 sp = instanceMatrix * sp; sn = mat3(instanceMatrix) * sn;
#endif
 vSfP = (modelMatrix * sp).xyz - sfO; vSfN = mat3(modelMatrix) * sn;`} }\n#include <project_vertex>`);
    sh.fragmentShader = VAR + sh.fragmentShader.replace('void main() {', SURF_FN + 'void main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float sfD = length(vViewPosition); if (sfK > 0.5 && sfD < 30.0) {
#ifdef USE_COLOR
 vec3 sfO0 = vColor.rgb;
#else
 vec3 sfO0 = diffuseColor.rgb;
#endif
 vec3 sfn = normalize(vSfN); if (dot(sfn, cross(dFdx(vSfP), dFdy(vSfP))) < 0.0) sfn = -sfn;   // some solids are wound the other way round
 sfAuto(vSfP, sfn, ${kind.toFixed(1)}, sfD, sfO0, diffuseColor.rgb); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float sfW = 1.0 - smoothstep(18.0, 30.0, sfD); if (sfR >= 0.0) roughnessFactor = mix(roughnessFactor, sfR, sfW);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (sfM >= 0.0) metalnessFactor = mix(metalnessFactor, sfM, sfW);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (sfK > 0.5 && sfD < 14.0) { sfH *= 1.0 - smoothstep(7.0, 14.0, sfD); normal = sfBump(normal, vViewPosition); }'); };
  m.onBeforeCompile = m.userData.sf = f; m.customProgramCacheKey = () => m.onBeforeCompile === f ? 'sf' + kind + local + (own ? own.call(m) : base.toString()) : m.onBeforeCompile.toString(); m.needsUpdate = true; return m; }
// what the lists of materials are run through: plain coloured solids get the detail, glass, ice, fur and snow do not
export function autoRich(m, local = false) { if (!m.isMeshStandardMaterial || m.map || !m.vertexColors || m.userData.sf || m.userData.noSf || m.transparent || m.roughness > 0.93 || m.roughness < 0.2 || m.metalness > 0.55 || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return m; return rich(m, m.metalness > 0.06 ? (local ? 2 : 1) : 0, local); }
