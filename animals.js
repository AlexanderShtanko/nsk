// Animals: dogs and foxes on a real skeleton with recorded gaits, squirrels and birds modelled feather by feather, and fur made of thin shells.
// The dogs and the fox are adapted from 0 A.D. (Wildfire Games, CC BY-SA 3.0); squirrels and birds are our own. Data: zoo/animals.json, zoo/*.jpg
const MAXB = 64;   // bones in one 16 x 16 matrix texture

export async function loadAnimals(THREE, base = './zoo/') {
  const r = await fetch(base + 'animals.json'); if (!r.ok) throw new Error('animals.json'); const J = await r.json(), s = atob(J.b), raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i);
  const at = (T, [o, n]) => new T(raw.buffer, o, n), M = {};
  for (const k in J.m) { const e = J.m[k], g = new THREE.BufferGeometry(), p = Float32Array.from(at(Int16Array, e.p), v => v * e.s / 32767);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(at(Int8Array, e.n), 3, true)); g.setIndex(new THREE.BufferAttribute(at(Uint16Array, e.i), 1));
    { const N = g.attributes.normal.array, I = g.index.array, F = new Map(), key = i => p[i * 3] + ',' + p[i * 3 + 1] + ',' + p[i * 3 + 2]; let lost = false; for (let i = 0; i < N.length; i += 3) if (Math.abs(N[i]) + Math.abs(N[i + 1]) + Math.abs(N[i + 2]) < 8) lost = true;   // vertices without a normal get one from the faces around them
      if (lost) { for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let j = 0; j < 3; j++) { const k = key(I[t + j]), f = F.get(k) || [0, 0, 0]; for (let i = 0; i < 3; i++) f[i] += n[i]; F.set(k, f); } }
        for (let i = 0; i < N.length; i += 3) if (Math.abs(N[i]) + Math.abs(N[i + 1]) + Math.abs(N[i + 2]) < 8) { const f = F.get(key(i / 3)) || [0, 1, 0], l = Math.hypot(...f); for (let j = 0; j < 3; j++) N[i + j] = l > 1e-12 ? Math.round(f[j] / l * 127) : j === 1 ? 127 : 0; } } }
    if (e.uv) g.setAttribute('uv', new THREE.BufferAttribute(at(Uint16Array, e.uv), 2, true));
    if (e.c) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(at(Uint8Array, e.c), v => (v / 255) ** 2), 3));
    if (e.t) g.setAttribute('aT', new THREE.BufferAttribute(Float32Array.from(at(Uint8Array, e.t), (v, i) => i % 2 ? v / 255 : v / 60), 2));
    const m = M[k] = { g, str: e.str, nb: e.nb, clips: {} };
    if (e.h) { g.setAttribute('aH', new THREE.BufferAttribute(Float32Array.from(at(Int8Array, e.h), v => v * e.hs / 127), 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(at(Uint8Array, e.j), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(at(Uint8Array, e.w), 4, true)); for (const c in e.clips) { const q = e.clips[c]; m.clips[c] = { n: q.n, q: Float32Array.from(at(Int16Array, q.q), v => v / 32767), t: Float32Array.from(at(Int16Array, q.t), v => v * q.s / 32767) }; } }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.6); }
  const L = new THREE.TextureLoader(), tex = {}; await Promise.all(['husky', 'shepherd', 'hound', 'mastiff', 'fox'].map(async n => { const t = tex[n] = await L.loadAsync(base + n + '.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }));
  return { M, tex };
}

// ---- fur: the skin drawn several times, each copy a little further out, with everything between the hairs cut away
export function furMaterial(THREE, { map = null, color = 0xffffff, dens = 420, after = '', head = '', uniforms = null, key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, color, vertexColors: !map, roughness: 0.86, metalness: 0 });
  m.onBeforeCompile = sh => { if (uniforms) Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = head + '\nattribute vec3 aH; attribute float aS; varying vec3 vFp; varying vec2 vFs;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFp = position; vFs = vec2(aS, length(aH)); transformed += (normal * vFs.y * 0.62 + aH * aS * 0.75) * aS;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + after);
    sh.fragmentShader = `varying vec3 vFp; varying vec2 vFs;
      float fH(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vFp * ${dens.toFixed(1)}; vec3 w = fwidth(q); q *= exp2(-floor(max(0.0, log2(max(w.x, max(w.y, w.z)) * 1.1))));   // far away the hairs merge into locks instead of flickering
        vec3 c = floor(q); float h = fH(c), len = 0.35 + 0.65 * h, lock = fH(floor(q * 0.23 + 7.0));
        if (vFs.x > 0.001) { if (vFs.y < 0.0012 || vFs.x > len || length(fract(q) - 0.5) > 0.78 * (1.0 - vFs.x / len * 0.72)) discard; }
        float on = smoothstep(0.0, 0.006, vFs.y); diffuseColor.rgb *= mix(1.0, (0.56 + 0.62 * vFs.x) * (0.82 + 0.24 * h + 0.2 * lock), on); }`); };
  m.customProgramCacheKey = () => 'fur' + key + dens + (map ? 'm' : 'c'); return m;
}

export function createBeasts({ THREE, scene, Z, quality = () => 2 }) {
  const cache = new Map(), qq = new Float32Array(MAXB * 4), tt = new Float32Array(MAXB * 3);
  const geoOf = (name, n) => { const k = name + n; if (cache.has(k)) return cache.get(k); const s = Z.M[name].g, g = new THREE.InstancedBufferGeometry(); g.index = s.index; for (const a in s.attributes) g.setAttribute(a, s.attributes[a]); const v = new Float32Array(n || 1); for (let i = 0; i < n; i++) v[i] = (i + 1) / n; g.setAttribute('aS', new THREE.InstancedBufferAttribute(v, 1)); g.instanceCount = n || 1; g.boundingSphere = s.boundingSphere; cache.set(k, g); return g; };
  const LV = [0, 4, 8, 16];
  class Beast {
    constructor(name, mat) { const bm = new Float32Array(1024), t = new THREE.DataTexture(bm, 16, 16, THREE.RGBAFormat, THREE.FloatType); this.sk = { bones: [], boneMatrices: bm, boneTexture: t, update() {}, dispose() {} }; this.bm = bm; this.t = t; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.lv = -1; this.mesh = [0, 1].map(i => { const m = new THREE.SkinnedMesh(geoOf(name, 0), mat); m.bindMode = 'detached'; m.skeleton = this.sk; m.castShadow = !i; m.receiveShadow = true; m.boundingSphere = Z.M[name].g.boundingSphere; this.g.add(m); return m; }); this.w = {}; this.set(name); this.g.visible = false; scene.add(this.g); }
    set(name) { if (this.name === name) return; this.name = name; this.M = Z.M[name]; this.mesh[0].geometry = geoOf(name, 0); this.lv = -1; this.w = {}; }
    mat(m) { for (const o of this.mesh) o.material = m; }
    lod(d) { const s = this.g.scale.x, k = d / Math.max(0.35, s), q = quality(), l = Math.max(0, (k < 7 ? 3 : k < 18 ? 2 : k < 42 ? 1 : 0) - (q === 0 ? 1 : 0)); if (l === this.lv) return; this.lv = l; this.mesh[1].visible = l > 0; if (l) this.mesh[1].geometry = geoOf(this.name, LV[l]); }
    // want: { clip: phase 0..1 }, the first one is the aim; weights slide towards it so that gaits melt into each other
    pose(clip, phase, dt, speed = 7) { const W = this.w; for (const c in W) W[c].w = Math.max(0, W[c].w - dt * speed * (c === clip ? 0 : 1)); (W[clip] = W[clip] || { w: Object.keys(W).length ? 0 : 1, p: 0 }).p = phase; W[clip].w = Math.min(1, W[clip].w + dt * speed);
      const nb = this.M.nb; qq.fill(0); tt.fill(0); let S = 0; for (const c in W) { if (W[c].w <= 0) { if (c !== clip) delete W[c]; continue; } S += W[c].w; }
      for (const c in W) { const C = this.M.clips[c], w = W[c].w / (S || 1); if (!C || !w) continue; const f = ((W[c].p % 1) + 1) % 1 * C.n, a = Math.floor(f) % C.n, b = (a + 1) % C.n, u = f - Math.floor(f); for (let j = 0; j < nb; j++) { const A = (a * nb + j) * 4, B = (b * nb + j) * 4, o = j * 4; let d = 0, e = 0; for (let i = 0; i < 4; i++) { d += C.q[A + i] * C.q[B + i]; } const s = d < 0 ? -u : u; const x = C.q[A] * (1 - u) + C.q[B] * s, y = C.q[A + 1] * (1 - u) + C.q[B + 1] * s, z = C.q[A + 2] * (1 - u) + C.q[B + 2] * s, r = C.q[A + 3] * (1 - u) + C.q[B + 3] * s; e = qq[o] * x + qq[o + 1] * y + qq[o + 2] * z + qq[o + 3] * r; const k = e < 0 ? -w : w; qq[o] += x * k; qq[o + 1] += y * k; qq[o + 2] += z * k; qq[o + 3] += r * k; const P = (a * nb + j) * 3, Q = (b * nb + j) * 3; for (let i = 0; i < 3; i++) tt[j * 3 + i] += (C.t[P + i] * (1 - u) + C.t[Q + i] * u) * w; } }
      const m = this.bm; for (let j = 0; j < nb; j++) { let x = qq[j * 4], y = qq[j * 4 + 1], z = qq[j * 4 + 2], w = qq[j * 4 + 3]; const l = 1 / (Math.hypot(x, y, z, w) || 1), o = j * 16; x *= l; y *= l; z *= l; w *= l; m[o] = 1 - 2 * (y * y + z * z); m[o + 1] = 2 * (x * y + z * w); m[o + 2] = 2 * (x * z - y * w); m[o + 4] = 2 * (x * y - z * w); m[o + 5] = 1 - 2 * (x * x + z * z); m[o + 6] = 2 * (y * z + x * w); m[o + 8] = 2 * (x * z + y * w); m[o + 9] = 2 * (y * z - x * w); m[o + 10] = 1 - 2 * (x * x + y * y); m[o + 12] = tt[j * 3]; m[o + 13] = tt[j * 3 + 1]; m[o + 14] = tt[j * 3 + 2]; m[o + 15] = 1; } this.t.needsUpdate = true; }
  }
  return { Beast };
}

// ---- birds: one instanced mesh for a kind; aF = (angle of the wings, 0 folded .. 1 spread)
export function birdMaterial(THREE, { uniforms = null, head = '', after = '' } = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { if (uniforms) Object.assign(sh.uniforms, uniforms); sh.vertexShader = head + '\nattribute vec2 aT; attribute vec2 aF; varying vec3 vBp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vBp = position; { float sp = smoothstep(0.35, 0.65, aF.y), sx = position.x < 0.0 ? -1.0 : 1.0;
        if (aT.x > 0.5 && aT.x < 1.5) { float r = abs(position.x), a = aF.x * (0.75 + 0.55 * aT.y); transformed.x = sx * r * cos(a) * sp; transformed.y += r * sin(a) * sp; transformed.z *= mix(0.2, 1.0, sp); if (sp < 0.02) transformed = vec3(0.0, 0.03, 0.0); }
        else if (aT.x > 1.5 && aT.x < 2.5) transformed = mix(transformed, vec3(0.0, 0.04, 0.0), step(0.5, sp));
        else if (aT.x > 2.5) transformed = mix(transformed, vec3(0.0, 0.05, -0.02), step(0.5, sp)); }\n` + after);
    sh.fragmentShader = 'varying vec3 vBp;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vBp * vec3(300.0, 220.0, 170.0); float w = max(fwidth(q.x), max(fwidth(q.y), fwidth(q.z))); q.z += sin(q.x * 1.9) * 0.5; diffuseColor.rgb *= 1.0 + 0.09 * (sin(q.z * 2.2 + sin(q.x + q.y)) * sin(q.x * 1.3 + q.y)) * (1.0 - smoothstep(0.5, 1.6, w)); }`); };
  m.customProgramCacheKey = () => 'bird' + (after ? 's' : ''); return m; }
export function birdMesh(THREE, Z, name, n, mat) { const F = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), mk = s => { const g = new THREE.BufferGeometry(); g.index = s.index; for (const a in s.attributes) g.setAttribute(a, s.attributes[a]); g.setAttribute('aF', F); return g; }, g = mk(Z.M[name].g), far = Z.M[name + '_l'] ? mk(Z.M[name + '_l'].g) : g; const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.castShadow = true; im.userData.F = F; im.userData.far = v => { im.geometry = v ? far : g; }; return im; }
