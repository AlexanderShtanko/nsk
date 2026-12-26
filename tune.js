// Keeps the game smooth on the device it runs on: what is too small to be seen is not drawn, and the picture follows the speed of the card and of the processor.

// ---- things that would cover less than a few pixels are left out of the picture (and of the shadows) before the card hears of them
export const CULL = { x: 0, z: 0, k: 0, sh: 0, on: false };   // k: metres of distance allowed for a metre of radius, 0 - switched off; sh: the same for shadows
export function installCull(THREE) { const is = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = function (s) { const k = CULL.k; if (k && CULL.on) { const q = s.radius * (this.shadowBox ? CULL.sh : k), dx = s.center.x - CULL.x, dz = s.center.z - CULL.z; if (dx * dx + dz * dz > q * q) return false; } return is.call(this, s); }; }
// hidden groups of the scene (rooms, stations, distant vehicles) are not walked through every frame; they are brought up to date in the frame they appear
export function lazyTree(scene) { scene.onBeforeRender = () => { CULL.on = true; }; scene.onAfterRender = () => { CULL.on = false; };   // only the city itself: the pictures laid over the whole screen are meshes too
  scene.matrixAutoUpdate = false; scene.updateMatrixWorld = function (force) { if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; force = true; } const C = this.children; for (let i = 0, n = C.length; i < n; i++) if (C[i].visible || force) C[i].updateMatrixWorld(force); }; }
// Meshes that never move against each other and share a material become one. keep(o) - those that must stay apart
export function mergeKids(THREE, G, keep) { const M = new Map(); for (const o of [...G.children]) { if (!o.isMesh) { if (o.isGroup) mergeKids(THREE, o, keep); continue; } if (o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !o.visible || o.castShadow || o.customDepthMaterial || Array.isArray(o.material) || Object.keys(o.userData).length || keep(o)) continue; const k = o.material.uuid + o.renderOrder + o.receiveShadow; (M.get(k) || M.set(k, []).get(k)).push(o); }
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(); for (const L of M.values()) { if (L.length < 2) continue; const P = [], N = [], T = [], I = []; for (const o of L) { o.updateMatrix(); nm.getNormalMatrix(o.matrix); const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, b = P.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); T.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); o.removeFromParent(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const a = L[0], m = new THREE.Mesh(g, a.material); m.renderOrder = a.renderOrder; m.receiveShadow = a.receiveShadow; m.frustumCulled = a.frustumCulled; G.add(m); } }

// ---- the level a device is started with: 0 low, 1 medium, 2 high (3, the highest, is only chosen by hand)
export function guessLevel(gl, touch) { if (touch) return 0; let r = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); r = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) {}
  const mem = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 4; if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(r) || mem <= 2 || cpu <= 2) return 0;
  if (/RTX|GTX 1[06][678]\d|\bRX [5-9]\d{3}|RX \d{4}|Radeon Pro|Quadro|Arc.{0,8}[AB]\d{3}|Apple M\d+ (Pro|Max|Ultra)/i.test(r)) return cpu >= 6 ? 2 : 1;
  if (/Intel/i.test(r) && !/Iris|Xe|Arc|UHD Graphics 7/i.test(r) || /GeForce (GT|[2-9]\d\dM?)\b|Radeon (HD|R[2-7])\b|Mali|Adreno|PowerVR/i.test(r)) return 0; return 1; }

// The sharpness of the picture follows the measured frame time as long as the card is what holds the game up. If the processor does (cpu - its share of a frame), sharpness is
// left alone and fewer people and cars are tried instead. If none of that is enough, the level is lowered by one.
export function createTuner({ min = 0.6, set, crowd, lower, keep }) {
  const S = { k: 1, c: 1, wait: 1.5, base: 0, steps: 0, good: 0, cap: 1, capT: 0, stage: 0, rest: 0, far: 60, up: 0, ms: 0, cpu: 0 }; let acc = 0, n = 0, cp = 0, worst = 0, gaps = 0;
  const reset = (w = 1.5) => { acc = n = worst = cp = 0; S.wait = w; };
  const apply = k => { S.k = Math.round(Math.max(min, Math.min(1, k)) * 100) / 100; set(S.k); reset(1); if (keep) keep(S.k); };
  return { S, reset, full() { S.steps = S.stage = S.good = S.rest = 0; S.cap = 1; if (S.k !== 1) apply(1); if (S.c !== 1) { S.c = 1; crowd(1); } }, start(k) { if (k < 1 && k >= min) apply(k); },
    // dt: seconds of real time since the last frame, cpu: seconds the processor worked on it
    frame(dt, cpu = 0) {
      if (dt > 0.5) { if (++gaps < 3) { reset(1); return; } dt = Math.min(dt, 2); } else gaps = 0;   // one gap: the tab was away; several in a row: the device is that slow
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.rest > 0) S.rest -= dt; if (S.capT > 0 && (S.capT -= dt) <= 0) S.cap = 1;
      if (dt > 0.12 && worst < 3) { worst++; return; }   // single hitches are not the speed of the card
      acc += dt; cp += cpu; n++; if (acc < 1.2 || n < (acc > 3 ? 4 : 8)) return;
      const ms = S.ms = acc / n * 1000, cm = S.cpu = cp / n * 1000; acc = n = worst = cp = 0;
      if (ms > 21) { S.good = 0; if (S.rest > 0) return;
        if (S.up) { S.cap = S.up; S.capT = S.far; S.far = Math.min(1800, S.far * 2); const u = S.up; S.up = 0; apply(u); return; }   // that was one step too many
        if (S.stage === 0) { if (!S.steps) S.base = ms; const slow = cm > ms * 0.72;
          if (slow || S.steps >= 3 && ms > S.base * 0.93) { S.stage = 1; S.steps = 0; S.base = ms; if (!slow) apply(1); S.c = 0.6; crowd(S.c); reset(4); return; }   // the processor is the slow one, or three steps down gained nothing
          if (S.k > min + 0.01) { S.steps++; S.cap = S.k - 0.02; S.capT = S.far; apply(S.k * (ms > 40 ? 0.75 : ms > 28 ? 0.84 : 0.92)); if (S.k > 0.7 || ms < 28) return; }
          if (ms > 28 && lower && lower()) { this.full(); reset(3); return; }
          if (S.k > min + 0.01) return; S.rest = 45; S.steps = 0; return; }
        if (ms > S.base * 0.93) { if (ms > 28 && lower && lower()) { this.full(); reset(3); return; } if (cm < ms * 0.6) { S.c = 1; crowd(1); } }   // fewer people did not help
        S.stage = 0; S.steps = 0; S.rest = S.far * 3; S.far = Math.min(900, S.far * 2); return; }
      if (ms < 18.5) { S.steps = 0; if (S.good >= 4) S.up = 0; if (S.k < Math.min(1, S.cap) && ++S.good >= 5) { S.good = 2; S.up = S.k; apply(Math.min(S.cap, S.k + 0.07)); } } else S.good = 0;
    } };
}
