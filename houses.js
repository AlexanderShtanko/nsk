// Detailed houses: real window openings with reveals, sills, balconies, bay windows, shop floors, roofs. Everything is generated from a short
// description per house (SPEC). Outlines are OpenStreetMap; materials, colours and the rhythm of bays were set by eye after street photographs
// (no photograph is used as a texture). Houses without a description of their own get a typical one for their size (autoSpec) - an assumption.
import { kitOf, CITY, KPK } from './marks.js';
import { createLandmarks } from './lenin.js';
import { SIGHTS } from './sights.js';
import { slim } from './mem.js';
import { surfU, SURF_FN } from './surf.js';
export const FAROB = new Map();   // solid points of a landmark that lie in another 250 m square than the building itself: 5 m cell -> [x, z, ...]
export function createHouses({ THREE, scene, D, buildings, nearestEdge, solidAt, pip, mulberry, small, placesOf = () => [], bLevel, terrH, uPom, rooms, passes = [] }) {
  const C = h => new THREE.Color(h), hex = h => '#' + h.toString(16).padStart(6, '0');
  // ---------------------------------------------------------------- surface layers (texture array): colour + roughness in alpha, normals
  const L = { plain: 0, old: 1, red: 2, sil: 3, tile: 4, stone: 5, panel: 6, corr: 7, wood: 8, granite: 9, brick: 10, snow: 11, siding: 12, bars: 13, lattice: 14, pan2: 15 }, NL = 16;
  const TS = [3, 4, 1.04, 1.6, 1.8, 2.4, 3, 1.2, 1.6, 1.8, 1.04, 3, 1.2, 0.9, 1.5, 3];   // metres per repeat
  const S = small ? 256 : 512;
  const drawLayer = (g, k, hgt) => { const r = mulberry(900 + k), U = S / 512, f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x * U, y * U, w * U, h * U); }, gr = v => `rgb(${v | 0},${v | 0},${v | 0})`;
    const speck = (n, a, sz) => { for (let i = 0; i < n; i++) f(`rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * a})`, r() * 512, r() * 512, r() * sz + 1, r() * sz + 1); };
    if (k === L.plain) { f(hgt ? gr(160) : gr(236), 0, 0, 512, 512); speck(1200, 0.05, 16); speck(9000, hgt ? 0.22 : 0.07, 3); }
    else if (k === L.old) { f(hgt ? gr(170) : gr(232), 0, 0, 512, 512); speck(3000, 0.07, 7); for (let i = 0; i < 16; i++) { const x = r() * 512, y = r() * 512, R = 12 + r() * 46; for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.fillStyle = hgt ? gr(110) : ['#c9c3b8', '#b7aea2', '#d6d2c8'][i % 3]; g.beginPath(); const q = mulberry(i * 7 + 3); for (let a = 0; a < 14; a++) { const t = a / 14 * 6.283, w = R * (0.55 + q() * 0.7); g.lineTo((x + ox + Math.cos(t) * w) * U, (y + oy + Math.sin(t) * w * 0.7) * U); } g.fill(); } } }
    else if (k === L.red || k === L.brick || k === L.sil) { const sil = k === L.sil, nx = sil ? 6 : 4, ny = sil ? 18 : 14, bw = 512 / nx, bh = 512 / ny; f(hgt ? gr(70) : k === L.red ? '#cdbdb0' : sil ? '#8f8a80' : gr(200), 0, 0, 512, 512);
      for (let y = 0; y < ny; y++) for (let x = -1; x <= nx; x++) { const o = sil ? 0 : (y % 2) * bw / 2, v = mulberry(((x + nx) % nx) * 31 + y * 7 + k)(); let c;
        if (hgt) c = gr(178 + v * 40); else if (k === L.red) { const t = 0.8 + v * 0.36; { const u = mulberry(x * 13 + y * 101 + 5)(); c = u < 0.1 ? `rgb(${150 * t | 0},${112 * t | 0},${98 * t | 0})` : `rgb(${Math.min(255, 204 * t) | 0},${(146 + u * 12) * t | 0},${(124 + u * 12) * t | 0})`; } } else c = gr((sil ? 200 : 206) + v * 44);
        f(c, x * bw + o + 3, y * bh + 2.5, bw - 6, bh - 5); }
      if (sil) { const c = hgt ? gr(20) : '#6f6b63'; for (let i = 0; i < 2; i++) { f(c, 0, i * 256, 512, 5); f(c, i * 256, 0, 5, 512); } }   // Novosibirsk block facing: squares of flush brick
      speck(3500, 0.07, 3); }
    else if (k === L.tile || k === L.stone || k === L.granite) { const nx = k === L.granite ? 2 : 3, ny = k === L.stone ? 4 : k === L.granite ? 4 : 3, bw = 512 / nx, bh = 512 / ny; f(hgt ? gr(40) : gr(120), 0, 0, 512, 512); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = r(); f(hgt ? gr(195 + v * 12) : gr(224 + v * 24), x * bw + 1.6, y * bh + 1.6, bw - 3.2, bh - 3.2); } speck(k === L.granite ? 9000 : 1800, k === L.granite ? 0.2 : 0.05, k === L.granite ? 3 : 7); }
    else if (k === L.panel) { f(hgt ? gr(170) : gr(226), 0, 0, 512, 512); speck(9000, 0.16, 3); f(hgt ? gr(30) : gr(120), 0, 0, 512, 5); f(hgt ? gr(30) : gr(130), 0, 0, 5, 512); }
    else if (k === L.pan2) { f(hgt ? gr(170) : gr(205), 0, 0, 512, 512); speck(16000, 0.3, 4); f(hgt ? gr(110) : '#f4efdf', 0, 0, 512, 15); f(hgt ? gr(110) : '#f4efdf', 0, 0, 15, 512); }
    else if (k === L.corr || k === L.siding || k === L.wood) { const n = k === L.corr ? 8 : k === L.wood ? 11 : 7; for (let i = 0; i < n; i++) { const w = 512 / n, v = r(); if (k === L.siding) { for (let j = 0; j < 12; j++) f(hgt ? gr(90 + j * 12) : gr(244 - (j > 10 ? 70 : 0)), 0, i * w + j * w / 12, 512, w / 12 + 1); } else for (let j = 0; j < 12; j++) { const t = Math.sin(j / 12 * 6.283); f(k === L.corr ? hgt ? gr(128 + t * 110) : gr(212 + t * 30) : hgt ? gr(j < 1 ? 40 : 190) : gr((j < 1 ? 90 : 176) + v * 60), i * w + j * w / 12, 0, w / 12 + 1, 512); } } speck(2500, 0.1, 6); }
    else if (k === L.snow) { f(hgt ? gr(150) : gr(250), 0, 0, 512, 512); speck(1500, 0.05, 14); }
    else if (k === L.bars) { f('#000', 0, 0, 512, 512); for (let i = 0; i < 7; i++) f('#e6e6e6', i * 73.1 + 26, 0, 17, 512); f('#fff', 0, 0, 512, 34); f('#fff', 0, 470, 512, 30); }
    else { f(hgt ? gr(190) : gr(240), 0, 0, 512, 512); g.fillStyle = '#000'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = (x * 128 + 64) * U, Y = (y * 128 + 64) * U; for (let a = 0; a < 4; a++) { g.save(); g.translate(X, Y); g.rotate(a * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.ellipse(33 * U, 0, 21 * U, 13 * U, 0, 0, 6.3); g.fill(); g.restore(); } g.beginPath(); g.arc(X + 64 * U, Y + 64 * U, 13 * U, 0, 6.3); g.fill(); } } };
  const RG = [0.92, 0.96, 0.9, 0.9, 0.42, 0.62, 0.95, 0.8, 0.9, 0.5, 0.9, 0.8, 0.55, 0.5, 0.7, 0.95], NK = [0.9, 1.4, 1.5, 1.4, 1, 0.9, 1.2, 1.6, 1.2, 0.9, 1.5, 0.6, 1, 1, 1.2, 1.3];
  const albA = new Uint8Array(S * S * 4 * NL), nrmA = new Uint8Array(S * S * 4 * NL);
  { const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true });
    for (let k = 0; k < NL; k++) { drawLayer(g, k, false); const a = g.getImageData(0, 0, S, S).data, o = k * S * S * 4; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = (y * S + x) * 4, t = o + ((S - 1 - y) * S + x) * 4; albA[t] = a[q]; albA[t + 1] = a[q + 1]; albA[t + 2] = a[q + 2]; albA[t + 3] = RG[k] * 255; }
      drawLayer(g, k, true); if ([2, 3, 4, 5, 6, 9, 10, 15].includes(k)) { const c2 = document.createElement('canvas'); c2.width = c2.height = S; const q = c2.getContext('2d'), sharp = k === 2 || k === 3 || k === 10; q.filter = `blur(${(sharp ? 1.7 : 1.3) * S / 512}px)`; q.drawImage(cv, 0, 0); g.globalAlpha = 0.8; g.drawImage(c2, 0, 0); g.globalAlpha = 1; if (sharp) { const r = mulberry(70 + k); for (let i = 0; i < 2600; i++) { const v = r() < 0.6 ? 0 : 255, z = (1 + r() * 4) * S / 512; g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * S, r() * S, z * 1.5, z, 0, 0, 6.3); g.fill(); } } }
      const h = g.getImageData(0, 0, S, S).data, H = (x, y) => h[(((y + S) % S) * S + (x + S) % S) * 4], K = NK[k] / 110 * S / 512;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * K, dy = (H(x, y + 1) - H(x, y - 1)) * K, l = 1 / Math.hypot(dx, dy, 1), t = o + ((S - 1 - y) * S + x) * 4; nrmA[t] = (-dx * l * 0.5 + 0.5) * 255; nrmA[t + 1] = (dy * l * 0.5 + 0.5) * 255; nrmA[t + 2] = (l * 0.5 + 0.5) * 255; nrmA[t + 3] = H(x, y); } } }
  const arr = (d, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: S, height: S, depth: NL, data: null }; }; return t; };   // the copy in memory is not needed after the upload
  const DP = [0.004, 0.012, 0.015, 0.018, 0.012, 0.012, 0.022, 0.04, 0.02, 0.01, 0.015, 0, 0.026, 0, 0, 0.014];   // depth of the relief in metres
  const U = { tA: { value: arr(albA, true) }, tN: { value: arr(nrmA, false) }, uDp: { value: DP.map((d, i) => d / TS[i]) }, uPom: uPom || { value: 0 } };
  const wallShader = sh => { Object.assign(sh.uniforms, U, surfU);
    sh.vertexShader = 'attribute vec3 aT; varying vec3 vT; varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray tA, tN; uniform float uDp[16], uPom; const float hTS[16] = float[16](${TS.map(v => v.toFixed(3)).join(', ')}); vec2 hUV, hG0, hG1; vec3 hTt, hBt, hNn; float hHt, hSh, hSW = 0.0; vec2 hTl = vec2(0.0); varying vec3 vT; varying vec3 vWP; float hH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float hN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hH(i), hH(i + vec2(1, 0)), f.x), mix(hH(i + vec2(0, 1)), hH(i + vec2(1, 1)), f.x), f.y); }
` + SURF_FN + sh.fragmentShader.replace('#include <map_fragment>', `float lay = floor(vT.z + 0.5); hUV = vT.xy; hG0 = dFdx(vT.xy); hG1 = dFdy(vT.xy); hHt = 1.0; hSh = 0.0;
#ifndef LOWQ
      { float fd = length(vViewPosition), dp = uDp[int(lay)]; if (fd < 60.0) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); hNn = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0); vec3 a1 = cross(q1, hNn), a0 = cross(hNn, q0); hTt = a1 * hG0.x + a0 * hG1.x; hBt = a1 * hG0.y + a0 * hG1.y; float dt = max(dot(hTt, hTt), dot(hBt, hBt)), sc = dt == 0.0 ? 0.0 : inversesqrt(dt); hTt *= sc; hBt *= sc;
        // the view ray is followed into the wall until it meets the brick, the joint or the edge of the panel
        if (uPom > 0.5 && fd < 26.0 && dp > 0.0) { vec3 V = normalize(vViewPosition); float ns = max(5.0, uPom * (1.0 - fd / 40.0)), ly = 1.0 / ns, cd = 0.0, k = 1.0 - smoothstep(18.0, 26.0, fd); vec2 st = vec2(dot(V, hTt), dot(V, hBt)) / max(dot(V, hNn), 0.24) * dp * ly * k, cu = hUV; float hd = 1.0 - textureGrad(tN, vec3(cu, lay), hG0, hG1).a, ph = hd; for (int i = 0; i < 24; i++) { if (cd >= hd || float(i) >= ns) break; cu -= st; ph = hd; hd = 1.0 - textureGrad(tN, vec3(cu, lay), hG0, hG1).a; cd += ly; } float af = hd - cd, bf = ph - (cd - ly); hUV = cu + st * clamp(af / (af - bf - 1e-5), 0.0, 1.0); hSh = k; }
        hHt = textureGrad(tN, vec3(hUV, lay), hG0, hG1).a; } }
#endif
      vec4 hT = textureGrad(tA, vec3(hUV, lay), hG0, hG1); if (lay > 12.5 && lay < 14.5 && hT.g < 0.3) discard; diffuseColor.rgb *= hT.rgb; if (hSh > 0.0 && lay < 13.0) diffuseColor.rgb *= mix(1.0, 0.62 + 0.46 * smoothstep(0.05, 0.62, hHt), hSh); if (lay == 2.0) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.68);
      { float h = vWP.x * 0.8 + vWP.z * 0.6, grime = hN(vec2(h * 0.35, vWP.y * 0.22)), run = hN(vec2(h * 2.6, vWP.y * 0.13)); float w = lay == 11.0 ? 0.0 : 1.0;   // weathering: soft blotches, vertical runs, splashed base
        diffuseColor.rgb *= mix(1.0, 0.84 + 0.2 * grime + 0.1 * run, w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.42, 0.42), w * 0.45 * smoothstep(1.1, 0.0, vWP.y + grime * 0.5));
#ifndef LOWQ
        float fd = length(vViewPosition); if (sfK > 0.5 && fd < 32.0) { int li = int(lay); float ts = hTS[li], k = 1.0 - smoothstep(13.0, 32.0, fd); sfu = hUV * ts; sfx = hG0 * ts; sfy = hG1 * ts; hSW = k; float uy = (vec4(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), 0.0) * viewMatrix).y; vec3 c = diffuseColor.rgb;
#ifdef USE_COLOR
          vec3 c0 = vColor.rgb;
#else
          vec3 c0 = c;
#endif
          float L0 = dot(c0, vec3(0.333));
          if (li == 0) { if (L0 > 0.045 && L0 < 0.066 && c0.g > c0.r * 1.05 && c0.g > c0.b * 1.05) sfBronze(k, uy, c); else if (L0 < 0.045) sfPaint(k, uy, -0.05, c); else sfPlaster(L0 > 0.72 ? k * 0.25 : k, c); }
          else if (li == 1) { sfPlaster(k, c); }
          else if (li == 2 || li == 3 || li == 10) {   // brick: burnt skin with pits, chipped edges, sandy joints with frost in them
            vec4 a = sfT(4.0), b = sfT(1.0), s = sfS(vec2(2.0, 12.0)); float f = uPom > 0.5 ? smoothstep(0.42, 0.62, hHt) : 0.85, pit = smoothstep(0.86, 0.93, a.r) * f, ch = f * smoothstep(0.66, 0.78, b.b * 0.7 + s.b * 0.3);
            c *= 1.0 + k * f * (0.34 * (a.r - 0.5) + 0.36 * (b.b - 0.5) + 0.24 * (s.b - 0.5)); c *= 1.0 - 0.5 * pit * k; c = mix(c, c * vec3(1.30, 1.22, 1.15) + 0.02, ch * 0.5 * k); c = mix(c, vec3(0.42, 0.42, 0.43) * (0.7 + 0.5 * a.r), (1.0 - f) * 0.32 * k * smoothstep(0.3, 0.7, b.b)); c = mix(c, vec3(0.62, 0.63, 0.64), 0.30 * smoothstep(0.62, 0.86, sfT(0.25).b * 0.7 + b.b * 0.3) * k); sfR = 0.92 - 0.14 * f * s.b; sfH += k * (f * (a.g * 0.0007 + s.b * 0.0010 + b.b * 0.0012) - pit * 0.0018 + (1.0 - f) * a.g * 0.0010 - ch * 0.0012); }
          else if (li == 4) { vec4 b = sfT(1.0); vec2 ce = floor(hUV * 3.0); float id = hH(ce + 0.5); c *= 1.0 + k * (0.16 * (id - 0.5) + 0.10 * (b.b - 0.5)); float cr = smoothstep(0.78, 0.86, hH(ce + 7.5)) * sfT(0.5).a; c *= 1.0 - 0.55 * cr * k; sfR = 0.20 + 0.22 * b.b; hTl = k * (vec2(id, hH(ce + 3.5)) - 0.5) * 0.045; sfH += k * (b.b * 0.0004 - cr * 0.0010); }   // glazed tiles, no two of them quite in one plane
          else if (li == 5) { sfConcrete(k, uy, c); sfR = 0.74; float v = sfS(vec2(0.5, 4.0)).b; c *= 1.0 + k * 0.10 * (v - 0.5); }
          else if (li == 6 || li == 15) { sfConcrete(k, uy, c); vec4 g = sfT(1.0); float ex = smoothstep(0.38, 0.62, sfT(0.25).b + (li == 15 ? 0.25 : 0.0)), st = smoothstep(0.2, 0.6, g.g) * ex; c *= mix(1.0, (0.62 + 0.75 * g.r) * (0.62 + 0.5 * st), 0.62 * k * ex); sfH += k * ex * g.g * 0.0034; }   // crushed stone showing through the face of a panel
          else if (li == 7 || li > 11) sfPaint(k, uy, li == 12 ? -1.0 : -0.10, c);
          else if (li == 8) sfWood(k, c);
          else if (li == 9) sfGranite(k, 0.75, c);
          else if (li == 11) sfSnow(k, c);
          diffuseColor.rgb = c; }
#endif
        if (lay == 0.0 && dot(diffuseColor.rgb, vec3(0.33)) < 0.12) { float up = (vec4(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), 0.0) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.95), smoothstep(0.62, 0.86, up + (hN(vec2(vWP.x * 5.0 + vWP.y * 3.0, vWP.z * 5.0)) - 0.5) * 0.5)); }   // snow lies on bronze shoulders
        if (lay != 11.0 && lay < 12.5) { float sk = hN(vec2(h * 5.5, 1.0 + floor(vWP.y / 2.9))), fy = fract(vWP.y / 2.9); diffuseColor.rgb *= 1.0 - 0.20 * smoothstep(0.62, 0.95, sk) * smoothstep(0.05, 0.75, fy) * hN(vec2(h * 14.0, vWP.y * 0.7));   // dark tongues of water under the sills
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.80, 0.78), 0.22 * smoothstep(0.70, 0.95, hN(vec2(h * 0.9 + 11.0, vWP.y * 0.55))) * (0.5 + 0.5 * hN(vec2(h * 7.0, vWP.y * 6.0))));   // salt coming out of the masonry
          float up = (vec4(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), 0.0) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.87, 0.90, 0.955), smoothstep(0.70, 0.86, up + 0.08 * hN(vec2(vWP.x, vWP.z) * 7.0))); }   // snow on ledges
        float dr = hN(vec2(h * 1.7, 3.0)) * 0.30 + hN(vec2(h * 9.0, vWP.y * 9.0)) * 0.16; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.91, 0.96), w * 0.9 * smoothstep(dr + 0.05, dr - 0.07, vWP.y)); }   // snow blown against the foot of the wall`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hT.a; if (sfR >= 0.0) roughnessFactor = mix(roughnessFactor, sfR, hSW);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (sfM > 0.0) metalnessFactor = mix(metalnessFactor, sfM, hSW);')
      .replace('#include <normal_fragment_maps>', `#ifndef LOWQ
        float fD = length(vViewPosition); if (fD < 60.0) { vec3 mN = textureGrad(tN, vec3(hUV, lay), hG0, hG1).xyz * 2.0 - 1.0; mN.xy *= 1.35 * (1.0 - smoothstep(30.0, 60.0, fD)); normal = normalize(mat3(hTt, hBt, hNn) * mN); }
        if (hSW > 0.0) { normal = normalize(normal + hTl.x * hTt + hTl.y * hBt); if (fD < 14.0) { sfH *= 1.0 - smoothstep(7.0, 14.0, fD); normal = sfBump(normal, vViewPosition); } }
#endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if !defined(LOWQ) && NUM_DIR_LIGHTS > 0
      if (hSh > 0.0 && uPom > 0.5) { vec3 L = directionalLights[0].direction; float lz = dot(L, hNn); if (lz > 0.02) { vec2 st = vec2(dot(L, hTt), dot(L, hBt)) / max(lz, 0.2) * uDp[int(lay)] / 7.0; float s = 0.0, z = 1.0 - hHt; for (int i = 1; i < 7; i++) { float q = float(i) / 7.0; s = max(s, (z * (1.0 - q) - (1.0 - textureGrad(tN, vec3(hUV + st * float(i) * z, lay), hG0, hG1).a)) * (1.3 - q)); } reflectedLight.directDiffuse *= mix(1.0, 1.0 - smoothstep(0.03, 0.22, s) * 0.8, hSh); reflectedLight.directSpecular *= 1.0 - smoothstep(0.03, 0.2, s) * hSh; } }   // bricks throw shadows into the joints
#endif`); };
  const matWall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }); matWall.onBeforeCompile = wallShader;
  // ---------------------------------------------------------------- windows atlas 8 x 8
  const AT = { w2: 0, w3: 1, w1: 2, old: 3, gl: 4, cur: 5, off: 6, misc: 7 }, AS = small ? 1024 : 2048, CS = AS / 8;
  const cvs = () => { const c = document.createElement('canvas'); c.width = c.height = AS; return c; }, cA = cvs(), cE = cvs(), cM = cvs(), gA = cA.getContext('2d'), gE = cE.getContext('2d'), gM = cM.getContext('2d');
  gE.fillStyle = '#000'; gE.fillRect(0, 0, AS, AS);
  { const r = mulberry(4242), WARM = ['#ffce85', '#ffe0a6', '#f8c08c', '#fff0cc', '#dfe8ff'], CUR = ['#e9e4da', '#d8c9b0', '#c7d0d2', '#e8d6d2', '#cfd6bd', '#f2f0ea'];
    const cell = (cx, cy, fn) => { for (const g of [gA, gE, gM]) { g.save(); g.beginPath(); g.rect(cx * CS, cy * CS, CS, CS); g.clip(); g.translate(cx * CS, cy * CS); g.scale(CS / 256, CS / 256); } fn(); for (const g of [gA, gE, gM]) g.restore(); };
    const box = (x, y, w, h, c, ro = 0.5, me = 0) => { gA.fillStyle = c; gA.fillRect(x, y, w, h); gM.fillStyle = `rgb(0,${ro * 255 | 0},${me * 255 | 0})`; gM.fillRect(x, y, w, h); gE.fillStyle = '#000'; gE.fillRect(x, y, w, h); };
    const glass = (x, y, w, h, o) => { const G = gA.createLinearGradient(x, y, x + w * 0.3, y + h); G.addColorStop(0, o.a || '#8b9cb0'); G.addColorStop(1, o.b || '#3a4757'); gA.fillStyle = G; gA.fillRect(x, y, w, h); gM.fillStyle = `rgb(255,14,${(o.m ?? 0.55) * 255 | 0})`; gM.fillRect(x, y, w, h);
      if (o.cur) { gA.globalAlpha = 0.82; gA.fillStyle = o.cur; for (const [s, k] of [[0, o.c0], [1, o.c1]]) { const cw = w * k; gA.fillRect(s ? x + w - cw : x, y, cw, h); gA.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < cw; i += 9) gA.fillRect((s ? x + w - cw : x) + i, y, 3, h); gA.fillStyle = o.cur; } if (o.tul) { gA.globalAlpha = 0.45; gA.fillStyle = '#fff'; gA.fillRect(x, y, w, h); } gA.globalAlpha = 1; gM.fillStyle = 'rgb(150,20,90)'; if (o.tul) gM.fillRect(x, y, w, h); gM.fillStyle = 'rgb(70,20,60)'; gM.fillRect(x, y, w * o.c0, h); gM.fillRect(x + w - w * o.c1, y, w * o.c1, h); }
      gA.fillStyle = 'rgba(0,0,0,.35)'; gA.fillRect(x, y, w, 9); gA.fillRect(x, y, 5, h);
      if (o.lit) { gE.fillStyle = o.lit; gE.fillRect(x, y, w, h); if (o.cur) { gE.fillStyle = 'rgba(90,40,10,.45)'; gE.fillRect(x, y, w * o.c0, h); gE.fillRect(x + w - w * o.c1, y, w * o.c1, h); } gE.fillStyle = 'rgba(0,0,0,.35)'; gE.fillRect(x, y + h * 0.72, w, h * 0.28); } };
    const sash = (x, y, w, h, fr, o, t = 13) => { box(x, y, w, h, fr); glass(x + t, y + t, w - 2 * t, h - 2 * t, o); gA.lineWidth = 2.2; gA.strokeStyle = 'rgba(25,27,30,.8)'; gA.strokeRect(x + t, y + t, w - 2 * t, h - 2 * t); gA.lineWidth = 2; gA.strokeStyle = 'rgba(70,74,82,.45)'; gA.strokeRect(x + 1, y + 1, w - 2, h - 2); gA.fillStyle = 'rgba(60,64,74,.16)'; gA.fillRect(x, y, w, t); gA.fillRect(x, y, t * 0.6, h); if (h > 150) { gA.fillStyle = '#b9bbbd'; gA.fillRect(x + w - t * 0.72, y + h * 0.5, t * 0.44, 22); } };
    for (let v = 0; v < 8; v++) { const lit = v < 3 ? WARM[(r() * 5) | 0] : null, o = () => ({ cur: r() < 0.75 ? CUR[r() * 6 | 0] : null, c0: 0.1 + r() * 0.4, c1: 0.06 + r() * 0.3, tul: r() < 0.5, lit });
      cell(v, AT.w2, () => { box(0, 0, 256, 256, '#f3f3f1'); const q = o(); sash(6, 6, 122, 244, '#fbfbf9', q); sash(130, 6, 120, 244, '#fbfbf9', { ...q, c0: q.c1, c1: q.c0 }); });
      cell(v, AT.w3, () => { box(0, 0, 256, 256, '#f3f3f1'); const q = o(); sash(4, 6, 80, 244, '#fbfbf9', { ...q, c1: 0 }); sash(86, 6, 84, 244, '#fbfbf9', { ...q, c0: 0, c1: 0 }); sash(172, 6, 80, 244, '#fbfbf9', { ...q, c0: 0 }); });
      cell(v, AT.w1, () => { box(0, 0, 256, 256, '#f3f3f1'); sash(10, 6, 236, 244, '#fbfbf9', o(), 18); });
      cell(v, AT.old, () => { const fr = ['#5b3d2a', '#e9e6dc', '#6a4a34', '#dcd8cc', '#4a5a4c', '#efece2', '#5b3d2a', '#e4e0d4'][v]; box(0, 0, 256, 256, fr, 0.8); const q = o(); for (let i = 0; i < 2; i++) { sash(12 + i * 118, 78, 114, 168, fr, { ...q, c0: i ? 0 : q.c0, c1: i ? q.c1 : 0 }, 9); sash(12 + i * 118, 10, 114, 64, fr, { ...q, cur: null }, 9); } });
      cell(v, AT.gl, () => { const fr = v === 6 ? '#6b4a32' : v === 7 ? '#7e8c6a' : '#f7f7f5'; box(0, 0, 256, 256, fr); const l2 = v < 2 ? lit : null; for (let i = 0; i < 4; i++) glass(5 + i * 63, 6, 57, 244, { a: '#c6d0da', b: '#75818e', cur: r() < 0.3 ? CUR[r() * 6 | 0] : null, c0: 0.4, c1: 0.3, lit: l2, m: 0.5 }); });
      cell(v, AT.cur, () => { box(0, 0, 256, 256, '#3a3f47', 0.35, 0.5); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) glass(4 + i * 85, j ? 92 : 4, 79, j ? 160 : 84, { a: ['#adbdd0', '#9fb1c6', '#b6c5d5'][(i + v) % 3], b: '#5a6e88', m: 0.7, lit: v < 2 && j ? WARM[1] : null }); });
      cell(v, AT.off, () => { box(0, 0, 256, 256, '#26282c', 0.4); const q = o(); for (let i = 0; i < 4; i++) { glass(5 + i * 63, 70, 57, 180, { a: '#93a4b4', b: '#46535f', cur: v % 2 ? '#dfe0dc' : null, c0: v % 2 ? 0.5 : 0, c1: v % 2 ? 0.5 : 0, lit: v < 2 ? '#eef2ff' : null }); glass(5 + i * 63, 6, 57, 58, { a: '#93a4b4', b: '#6a7986', lit: v < 2 ? '#eef2ff' : null }); } }); }
    cell(0, 7, () => { box(0, 0, 256, 256, '#4a3a34', 0.6); box(12, 10, 150, 246, '#5b4238', 0.45, 0.2); box(170, 10, 74, 246, '#503a32', 0.45, 0.2); box(148, 120, 8, 40, '#c8c8c8', 0.3, 0.8); box(120, 90, 22, 26, '#9aa0a6', 0.3, 0.7); box(30, 40, 60, 50, '#efeade', 0.9); });   // steel door
    for (const [c, tone] of [[1, '#a88f68'], [2, '#a39a84'], [3, '#8f979f'], [4, '#a5854e']]) cell(c, 7, () => { box(0, 0, 256, 256, c === 3 ? '#e9e9e6' : '#2a2c30', 0.4); const door = c === 2 || c === 4; for (let i = 0; i < 3; i++) { const x = 6 + i * 83, y = door && i === 1 ? 40 : 10; glass(x, y, 78, 246 - y, { a: '#7f8d9b', b: '#39434e', lit: tone }); gA.fillStyle = 'rgba(255,235,200,.28)'; gA.fillRect(x, y, 78, 246 - y); if (!(door && i === 1)) { for (let k = 0; k < 3; k++) { const sy = 176 + k * 34; let qx = x + 4; while (qx < x + 70) { const n = 2 + r() * 4 | 0, bw = 3 + r() * 4, bh = 9 + r() * 14, cc = `hsl(${r() * 360 | 0},${5 + r() * 16 | 0}%,${34 + r() * 40 | 0}%)`; for (let j = 0; j < n && qx < x + 72; j++, qx += bw) { gA.fillStyle = cc; gA.fillRect(qx, sy - bh, bw - 0.8, bh); gM.fillStyle = 'rgb(70,20,40)'; gM.fillRect(qx, sy - bh, bw - 0.8, bh); gE.fillStyle = 'rgba(20,14,8,.45)'; gE.fillRect(qx, sy - bh, bw - 0.8, bh); } qx += r() * 6; } gA.fillStyle = '#cfcabd'; gA.fillRect(x + 2, sy, 74, 2); gM.fillStyle = 'rgb(70,20,40)'; gM.fillRect(x + 2, sy, 74, 2); } } else box(x + 62, 130, 6, 50, '#d0d0d0', 0.3, 0.8); } });
    cell(5, 7, () => { box(0, 0, 256, 256, '#e4e4e0', 0.55); gA.fillStyle = '#5a5d60'; gA.beginPath(); gA.arc(98, 128, 84, 0, 6.3); gA.fill(); gA.strokeStyle = '#d8d8d4'; gA.lineWidth = 4; for (let i = 1; i < 7; i++) { gA.beginPath(); gA.arc(98, 128, i * 13, 0, 6.3); gA.stroke(); } gA.fillStyle = '#bcbcb8'; for (let i = 0; i < 9; i++) gA.fillRect(196, 20 + i * 24, 50, 7); });   // air conditioner
    cell(6, 7, () => { box(0, 0, 256, 256, '#8a857c', 0.9); sash(14, 20, 84, 236, '#f3f3f1', { cur: '#d8c9b0', c0: 0.3, c1: 0.1 }); sash(100, 20, 142, 140, '#f3f3f1', { cur: '#e9e4da', c0: 0.25, c1: 0.2 }); });   // balcony door and window
    cell(7, 7, () => { box(0, 0, 256, 256, '#e2e0da', 0.6); for (let j = 0; j < 3; j++) glass(12, 10 + j * 82, 232, 74, { a: '#93a2b0', b: '#4a5662', lit: '#ffe9bd' }); }); }   // staircase
  const tx = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 4 : 8; return slim(t); }, tMR = tx(cM);
  const matWin = new THREE.MeshStandardMaterial({ map: tx(cA, true), emissiveMap: tx(cE, true), emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: tMR, metalnessMap: tMR, roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // a furnished room is seen behind every pane of open glass (rooms.js)
  const ROOM = rooms.GLSL;
  matWin.onBeforeCompile = sh => { Object.assign(sh.uniforms, rooms.U); sh.fragmentShader = `${ROOM}
float wSd = 0.0, wPk = 0.0;
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float a8 = floor(vColor.a * 255.0 + 0.5); if (a8 > 127.5 && a8 < 248.5) { wPk = floor((a8 - 128.0) / 11.0 + 0.01) + 1.0; wSd = (a8 - 117.0 - wPk * 11.0 + 0.5) / 11.0; } else wSd = a8 / 127.0;
        float m = texture2D(roughnessMap, vMapUv).r, fd = length(vViewPosition); rmG = smoothstep(0.05, 0.22, m); vec2 ce = floor(vMapUv * 8.0); float ro = 7.0 - ce.y, shop = ce.y < 0.5 && ce.x > 0.5 && ce.x < 4.5 ? 1.0 : 0.0, kind = shop > 0.5 ? 1.0 : ro > 6.5 ? (ce.x > 6.5 ? 3.0 : 0.0) : ro > 5.5 ? 2.0 : ro > 4.5 && ro < 5.5 && wSd > 0.4 ? 2.0 : 0.0; if (wPk > 0.5 && (kind < 0.5 || kind > 1.5) && kind < 2.5) kind = 10.0 + wPk;
        vec3 n = normalize((vec4(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), 0.0) * viewMatrix).xyz); vec3 rc = vec3(0.12, 0.11, 0.10); float nr = 1.0 - smoothstep(RM_A, RM_Z, fd); rmO = smoothstep(0.32, 0.95, m);
        if (rmG > 0.01 && nr > 0.0 && abs(n.y) < 0.2) { vec3 q = room(vMapUv, vMapUv, n, wSd, kind, 0.0, vViewPosition); vec2 g1 = dFdx(vMapUv), g2 = dFdy(vMapUv);
          // the painted curtain moves back from the pane by a hand's breadth
          vec2 cu = (ce + clamp(fract(vMapUv * 8.0) + rmV.xy * 0.13, 0.03, 0.97)) / 8.0; float mc = textureGrad(roughnessMap, cu, g1, g2).r, k = mc < 0.12 ? smoothstep(0.32, 0.95, m) : smoothstep(0.30, 0.52, mc) * 0.66 + smoothstep(0.68, 0.95, mc) * 0.34; if (wPk > 0.5 && wPk != 5.0) { k = smoothstep(0.05, 0.22, mc); mc = 0.0; } else if (fwidth(mc) > 0.1) { k = smoothstep(0.32, 0.95, m); mc = 0.0; } rmO = mix(rmO, k * rmG, nr); vec3 cl = textureGrad(map, cu, g1, g2).rgb;
          float fo = 0.5 + 0.5 * sin(cu.x * 8.0 * 60.0 + 1.7 * sin(cu.x * 8.0 * 17.0 + wSd * 40.0)); if (mc >= 0.12 && shop < 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, cl * mix(1.0, 0.55 + 0.5 * fo, 1.0 - smoothstep(20.0, 45.0, fd)), nr * rmG);
          rc = mix(rc, q * 0.62, nr); rmV.z = nr * rmG; rmE = mix(cl * vec3(1.0, 0.88, 0.70) * (0.35 + 0.4 * fo), rmE * 1.7, rmO); }
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.75, rmG), rc, rmO); }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.045, rmG);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor *= 1.0 - rmG;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 rl = vec3(vMapUv * 8.0, wSd * 30.0); normal = normalize(normal + rmG * 0.012 * vec3(sin(rl.x * 6.3 + rl.z), sin(rl.y * 5.1 + rl.z * 2.0), 0.0) + rmG * 0.02 * vec3(wSd - 0.5, fract(wSd * 7.0) - 0.5, 0.0)); }   // panes are never perfectly flat or parallel`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance = mix(totalEmissiveRadiance, rmLit(totalEmissiveRadiance, emissive.r) * rmE, clamp(rmV.z, 0.0, 1.0)); if (floor(vMapUv.y * 8.0) < 0.5 && floor(vMapUv.x * 8.0) > 0.5 && floor(vMapUv.x * 8.0) < 4.5) totalEmissiveRadiance += mix(diffuseColor.rgb * 0.38, rmE * 0.22, rmO) * vec3(1.0, 0.95, 0.86) * step(0.3, rmG);   // shops keep the light on by day`).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor = mix(material.specularColor, vec3(0.15), rmG);`); };
  const PAR = [0xf0efe9, 0xf0efe9, 0xe7e3d6, 0xc9b892, 0x7d4f37, 0x6f8a84, 0x9aa7b0, 0xb9b4a8, 0x7f93a6].map(C);
  // the same number decides about a window in the near model and in the far shader, so nothing changes when they swap
  const hsh = (a, f) => { let h = (Math.imul(a, 1664525) + Math.imul(f, 1013904223)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; };
  Object.assign(U, { tWA: { value: matWin.map }, tWE: { value: matWin.emissiveMap }, tWM: { value: tMR }, uEm: { value: 0 }, uPar: { value: PAR } });
  // far houses: one rectangle per column of windows. aW = across the bay, floors up, what is drawn, seed; aR = extent of the opening inside a floor.
  // what: 0-6 atlas row with a random cell, 16-23 cell of the last row, 24 open balcony, 32 balconies each in its own way, 48 blue glazing; the fraction darkens the frame
  const matLo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  matLo.onBeforeCompile = sh => { wallShader(sh);
    sh.vertexShader = 'attribute vec4 aW; attribute vec4 aR; varying vec4 vW; varying vec4 vR;\n' + sh.vertexShader.replace('vT = aT;', 'vT = aT; vW = aW; vR = aR;');
    sh.fragmentShader = `uniform sampler2D tWA, tWE, tWM; uniform float uEm; uniform vec3 uPar[9]; varying vec4 vW; varying vec4 vR; vec3 hEm; vec3 hMR;
uint hsh(uint a, uint f){ uint h = a * 1664525u + f * 1013904223u; h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; return h; }
` + sh.fragmentShader.replace('float lay = floor(vT.z + 0.5);', `float lay = floor(vT.z + 0.5); hEm = vec3(0.0); hMR = vec3(0.0); vec3 hTx = vec3(0.0); float hCo = 0.0;
      { vec2 gx = dFdx(vW.xy), gy = dFdy(vW.xy); if (vW.z > -0.5) { float code = floor(vW.z + 0.01), dk = max(0.0, vW.z - code) * 2.0, fl = floor(vW.y); uint h = hsh(uint(vW.w + 0.5), uint(max(fl, 0.0))); float row = code, col = float(h & 7u); vec3 tint = vec3(1.0 - dk);
        if (code > 47.5) { row = 5.0; tint = code > 50.5 ? vec3(0.86, 0.84, 0.78) : code > 49.5 ? vec3(0.72, 0.50, 0.38) : code > 48.5 ? vec3(0.60, 0.92, 0.84) : vec3(0.62, 0.82, 1.0); } else if (code > 31.5) { diffuseColor.rgb = uPar[int((h >> 5) % 9u)]; row = 4.0; if (float((h >> 9) & 255u) > 158.0) { row = 7.0; col = 6.0; tint = vec3(0.6); } } else if (code > 23.5) { row = 7.0; col = 6.0; tint = vec3(0.6); } else if (code > 15.5) { row = 7.0; col = code - 16.0; }
        vec2 sz = vR.yw - vR.xz, p = (vec2(vW.x, vW.y - fl) - vR.xz) / sz, fw = max(abs(gx) + abs(gy), vec2(1e-5)), e = clamp(min(p, 1.0 - p) * sz / fw + 0.5, 0.0, 1.0);
        hCo = mix(e.x * e.y, sz.x * sz.y, smoothstep(0.3, 0.9, max(fw.x, fw.y))); vec2 q = (vec2(col, 7.0 - row) + clamp(p, 0.02, 0.98)) / 8.0, g1 = gx / sz / 8.0, g2 = gy / sz / 8.0;
        hTx = textureGrad(tWA, q, g1, g2).rgb * tint; hMR = vec3(hCo, textureGrad(tWM, q, g1, g2).gb); hEm = textureGrad(tWE, q, g1, g2).rgb * tint * uEm * hCo; } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>').replace('float roughnessFactor = hT.a;', 'float roughnessFactor = mix(hT.a, hMR.y, hMR.x); diffuseColor.rgb = mix(diffuseColor.rgb, hTx, hMR.x);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = hMR.x * hMR.z; if (vW.z < -2.5) { metalnessFactor = 0.86; roughnessFactor = 0.30 + 0.14 * hN(vWP.xz * 1.7 + vWP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb, 0.8); }   // leaf gold').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += hEm; if (vW.z < -1.5) totalEmissiveRadiance += vW.z > -2.4 && vW.z < -2.1 ? (vW.z < -2.22 ? diffuseColor.rgb / max(0.03, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))) * 0.85 : diffuseColor.rgb * 1.15) * uEm : diffuseColor.rgb * vec3(1.0, 0.82, 0.58) * uEm * 0.3;'); };
  // ---------------------------------------------------------------- geometry collector (indexed quads, compact attributes)
  class Buf { constructor(far) { this.w = far ? [] : null; this.r = []; this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
    // a house stands level whatever the ground does: the ground height the relief shader will add is taken off in advance (landmarks: only within the house itself)
    lev(q) { const b = this.b; if (this.lm) { const m = this.lm; for (const v of q) if (v[0] < b.x0 - m || v[0] > b.x1 + m || v[2] < b.z0 - m || v[2] > b.z1 + m) return q; } return q.map(v => [v[0], v[1] + b.lv - terrH(v[0], v[2]), v[2]]); }
    gnd(x, z) { return this.b ? terrH(x, z) - this.b.lv : 0; }   // the ground at a point, measured from the floor of the house
    plinth(b, lay, col) { bLevel(b); const y = b.lo - b.lv - 0.4, o = b.outer, n = o.length / 2; if (b.lv - b.lo < 0.02) return; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x1 = o[i * 2], z1 = o[i * 2 + 1], x2 = o[j * 2], z2 = o[j * 2 + 1], l = Math.hypot(x2 - x1, z2 - z1); if (l < 0.05) continue; this.quad([x1, y, z1], [x2, y, z2], [x2, 0.02, z2], [x1, 0.02, z1], [(z2 - z1) / l, 0, (x1 - x2) / l], lay, col, [0, y / 3, l / 3, y / 3, l / 3, 0, 0, 0]); } }
    // an archway through the house: what falls into the opening is cut away, piece by piece (planes: a x + b y + c z > d is outside)
    cut(a, b, c, d, n, lay, col, uv, W, R) { let P = [a, b, c, d].map((q, i) => [q[0], q[1], q[2], uv[i * 2], uv[i * 2 + 1], W ? W[i === 1 || i === 2 ? 1 : 0] : 0, W ? W[i > 1 ? 3 : 2] : 0]), hit = false; const out = [];
      let L = [P]; for (const { pl: pr } of this.arch) { const N = []; for (let Q of L) { if (pr.some(e => Q.every(v => v[0] * e[0] + v[1] * e[1] + v[2] * e[2] - e[3] > -0.01))) { N.push(Q); continue; } hit = true;
        for (const e of pr) { const A = [], B = [], m = Q.length; for (let i = 0; i < m; i++) { const p = Q[i], q = Q[(i + 1) % m], dp = p[0] * e[0] + p[1] * e[1] + p[2] * e[2] - e[3], dq = q[0] * e[0] + q[1] * e[1] + q[2] * e[2] - e[3]; (dp > 0 ? A : B).push(p); if (dp > 0 !== dq > 0) { const t = dp / (dp - dq), x = p.map((v, k) => v + (q[k] - v) * t); A.push(x); B.push(x); } } if (A.length > 2) N.push(A); Q = B; if (Q.length < 3) break; } } L = N; }
      if (!hit) return false; const sA = this.arch; this.arch = null; for (const Q of L) for (let i = 1; i < Q.length - 1; i += 2) { const q = [Q[0], Q[i], Q[i + 1], Q[Math.min(i + 2, Q.length - 1)]]; this.quad(...q.map(v => [v[0], v[1], v[2]]), n, lay, col, q.flatMap(v => [v[3], v[4]]), W, R, W && q.map(v => [v[5], v[6]])); } this.arch = sA; return true; }
    // alpha of the colour (sdA) is the number of a window: 1-127 a home, then eleven numbers for every purpose of a public building (rooms.js)
    quad(a, b, c, d, n, lay, col, uv, W, R, wv) { if (this.arch && this.cut(a, b, c, d, n, lay, col, uv, W, R)) return; if (this.b) [a, b, c, d] = this.lev([a, b, c, d]); const k = this.p.length / 3, sdR = this.sd ? Math.abs(Math.sin(a[0] * 12.9 + a[1] * 78.2 + a[2] * 37.7) * 43758.5) % 1 : 0, pk = this.sd && this.b && this.b.pk, sdA = !this.sd ? 255 : pk ? 117 + pk * 11 + (sdR * 11 | 0) : 1 + (sdR * 126 | 0); if (this.w) { if (wv) for (const q of wv) this.w.push(q[0], q[1], W[4], W[5]); else if (W) this.w.push(W[0], W[2], W[4], W[5], W[1], W[2], W[4], W[5], W[1], W[3], W[4], W[5], W[0], W[3], W[4], W[5]); else for (let i = 0; i < 4; i++) this.w.push(0, 0, -1, 0); for (let i = 0; i < 4; i++) if (R) this.r.push(R[0] * 255, R[1] * 255, R[2] * 255, R[3] * 255); else this.r.push(0, 0, 0, 0); } this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); for (let i = 0; i < 4; i++) { const m = n.v ? n.v[i] : n; this.n.push(m[0] * 127, m[1] * 127, m[2] * 127, 0); this.c.push(Math.min(255, col.r * 255), Math.min(255, col.g * 255), Math.min(255, col.b * 255), this.sd ? sdA : 255); this.t.push(uv[i * 2], uv[i * 2 + 1], lay); }
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    geo(win) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); if (this.w) { g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 4)); g.setAttribute('aR', new THREE.BufferAttribute(new Uint8Array(this.r), 4, true)); }
      if (win) { const u = new Float32Array(this.t.length / 3 * 2); for (let i = 0; i < u.length / 2; i++) { u[i * 2] = this.t[i * 3]; u[i * 2 + 1] = this.t[i * 3 + 1]; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } else g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 3));
      g.setIndex(this.i); g.computeBoundingSphere(); return g; } }
  const SN = C(0xf1f5fa), DARK = C(0x2b2d31), WHT = C(0xffffff), GREY = C(0x8b8d90), PLN = C(0x8a8782), FRAME = C(0xe6e6e2), ICE = C(0xc4d8ee), PLB = C(0x77746f), ZINC = C(0x9ca2a8);
  // ---------------------------------------------------------------- bay kinds: width, opening [w, h, sill], atlas row
  const K = { a: { w: 2.7, o: [1.35, 1.5, 0.85], c: 'w2' }, A: { w: 3.3, o: [2.0, 1.5, 0.85], c: 'w3' }, k: { w: 2.1, o: [0.85, 1.4, 0.95], c: 'w1' }, o: { w: 2.9, o: [1.15, 1.6, 0.85], c: 'old' }, B: { w: 4.2, o: [3.0, 1.9, 0.8], c: 'off' }, W: { w: 3.0, o: [2.0, 1.9, 0.75], c: 'w2' },
    s: { w: 2.7, st: 1 }, M: { w: 3.4, bal: 1 }, O: { w: 3.4, bal: 1, open: 1 }, G: { w: 3.5, bal: 1, gl: 1 }, F: { w: 2.6, cur: 1 }, R: { w: 4.6, rnd: 1 }, Q: { w: 4.8, rnd: 1, gl: 1 }, V: { w: 4.0, vee: 1 }, T: { w: 3.2, tech: 1 }, H: { w: 3.0, lat: 1 }, g: { w: 3.3, gate: 1 }, D: { w: 1.7, door: 1 }, '-': { w: 1.1 }, '=': { w: 3 } };
  const parse = s => { const o = []; for (let i = 0; i < s.length; i++) { const k = K[s[i]]; if (!k) continue; let ci = 0; if (s[i + 1] >= '0' && s[i + 1] <= '9') ci = +s[++i]; o.push({ k, ci, ch: s[i] }); } return o; };
  const DOORC = C(0xffffff);
  function layout(l, pat, seed) {   // fit whole repeats of the pattern to the wall; short walls take as many bays as fit
    if (!pat || l < 1.9) return []; const T = parse(pat), sum = T.reduce((a, t) => a + t.k.w, 0); let list = [];
    const n = Math.round(l / sum); if (n >= 1 && Math.abs(l / (n * sum) - 1) < 0.2) for (let i = 0; i < n; i++) list.push(...T);
    else { let w = 0, i = l < sum * 0.9 ? seed % T.length : 0; for (let g = 0; g < 400; g++, i++) { const t = T[i % T.length]; if (w + t.k.w > l * 1.04 + 0.3) { if (l - w < 1.2 || g > 390) break; if (T.every(q => w + q.k.w > l * 1.04 + 0.3)) break; continue; } list.push(t); w += t.k.w; if (list.length > 300) break; } }
    const w = list.reduce((a, t) => a + t.k.w, 0); if (!w) return []; const sc = Math.min(1.22, l / w), m = (l - w * sc) / 2; let d = m; return list.map(t => { const q = { ...t, d0: d, d1: d + t.k.w * sc }; d = q.d1; return q; }); }
  // ---------------------------------------------------------------- one house
  const dims = s => { const gh = s.gh || s.fh, roofY = gh + (s.nf - 1) * s.fh; return { nf: s.nf, fh: s.fh, gh, roofY, top: roofY + (s.par ?? 0.9) }; };
  const paint = s => { const soft = h => { const c = C(h), g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.lerp(new THREE.Color(g, g, g), 0.32).multiplyScalar(1.16); }, cols = s.c.map(q => ({ l: L[q[0]], c: soft(q[1]) })), base = s.base ? { l: L[s.base[0]], c: soft(s.base[1]), n: s.base[2] } : null, parC = (s.pc || PAR).map(q => q.isColor ? q : C(q).lerp(WHT, s.pl === 'brick' ? 0.16 : 0)); return { cols, base, parC }; };
  const wt = (s, d = WHT) => s.wt ? C(s.wt) : d, stairY = -0.75;
  const HG = new Map(); for (const b of buildings) for (let x = Math.floor(b.x0 / 60); x <= Math.floor(b.x1 / 60); x++) for (let z = Math.floor(b.z0 / 60); z <= Math.floor(b.z1 / 60); z++) { const k = x * 4096 + z, l = HG.get(k); if (l) l.push(b); else HG.set(k, [b]); }
  const hAt = (x, z, me) => { let h = 0; for (const b of HG.get(Math.floor(x / 60) * 4096 + Math.floor(z / 60)) || []) if (b !== me && b.h > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(b.outer, x, z)) h = b.h; return h; };
  // archways: every way that leads through a house (they are on the map) is a real opening with walls and a ceiling
  const PB = passes.map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [p, x0, x1, z0, z1]; });
  const HWA = 2.9, isIn = (b, x, z) => pip(b.outer, x, z) && !b.holes.some(h => pip(h, x, z));
  function archesOf(b, h, fh) { const out = []; for (const [p, x0, x1, z0, z1] of PB) { if (x1 < b.x0 - 1 || x0 > b.x1 + 1 || z1 < b.z0 - 1 || z0 > b.z1 + 1) continue; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], l = Math.hypot(p[i] - ax, p[i + 1] - az); if (l < 0.5) continue; const tx = (p[i] - ax) / l, tz = (p[i + 1] - az) / l; let s0 = 1e9, s1 = -1e9; const e = l * 0.15; for (let s = -e; s <= l + e; s += 0.2) if (isIn(b, ax + tx * s, az + tz * s)) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); } if (s1 - s0 < 0.6) continue;
        const free = (s, d) => ![-HWA, 0, HWA].some(o => isIn(b, ax + tx * (s + d) - tz * o, az + tz * (s + d) + tx * o)), g0 = free(s0, -2.2) ? 2.2 : 0.5, g1 = free(s1, 2.2) ? 2.2 : 0.5, H = h < 3.1 ? 1e4 : Math.min(h > 8 ? 4 : 3.6, h - 0.55);
        out.push({ ax, az, tx, tz, s0, s1, H, pl: [[-tz, 0, tx, -tz * ax + tx * az + HWA], [tz, 0, -tx, tz * ax - tx * az + HWA], [-tx, 0, -tz, -(tx * ax + tz * az) - s0 + g0], [tx, 0, tz, tx * ax + tz * az + s1 + g1], [0, 1, 0, H]] }); } } return out.length ? out : null; }
  const inArch = (H, x, z, r) => !!H.arch && H.arch.some(q => { const s = (x - q.ax) * q.tx + (z - q.az) * q.tz, o = Math.abs((x - q.ax) * -q.tz + (z - q.az) * q.tx); return s > q.s0 - 3 && s < q.s1 + 3 && o < HWA + r; });
  function tunnels(H, B) { const sv = B.arch; B.arch = null; const { b } = H, W = [0, 0, 0, 0, -1, 0], wl = C(0xd8d2c4), dk = C(0x9a958c), T = TS[L.plain], y0 = Math.min(0, b.lo - b.lv - 0.4);
    for (const q of H.arch) { if (q.H > 100) continue; const P = (s, o, y) => [q.ax + q.tx * s - q.tz * o, y, q.az + q.tz * s + q.tx * o], Q = (a, e, f, g, n, col, u, v) => B.quad(a, e, f, g, n, L.plain, col, [0, 0, u / T, 0, u / T, v / T, 0, v / T], B.w ? W : undefined, undefined), n = Math.max(1, Math.round((q.s1 - q.s0) / 1.5)), ds = (q.s1 - q.s0) / n;
      for (let i = 0; i < n; i++) { const a = q.s0 + ds * i, e = a + ds, m = (a + e) / 2; const I = o => { const v = P(m, o, 0); return isIn(b, v[0], v[2]); };
        for (const k of [-1, 1]) if (I(k * (HWA + 0.25))) { const N = [q.tz * k, 0, -q.tx * k]; Q(P(a, k * HWA, y0), P(e, k * HWA, y0), P(e, k * HWA, 1.1), P(a, k * HWA, 1.1), N, dk, ds, 1.1 - y0); Q(P(a, k * HWA, 1.1), P(e, k * HWA, 1.1), P(e, k * HWA, q.H), P(a, k * HWA, q.H), N, wl, ds, q.H - 1.1); }
        for (let j = -2; j < 2; j++) { const o0 = j * HWA / 2, o1 = o0 + HWA / 2; if (I((o0 + o1) / 2)) Q(P(a, o0, q.H), P(e, o0, q.H), P(e, o1, q.H), P(a, o1, q.H), [0, -1, 0], wl, ds, HWA / 2); } }
      // the frame of the opening on both fronts
      for (const [s, d] of [[q.s0, -1], [q.s1, 1]]) { const f = 0.34, w = 0.16, N = [q.tx * d, 0, q.tz * d], ok = o => { const v = P(s - d * 0.8, o, 0); return isIn(b, v[0], v[2]); }; const s0 = s - d * 0.3, s1 = s + d * w; for (const k of [-1, 1]) if (ok(k * (HWA + 0.5))) { const i0 = k * HWA, i1 = k * (HWA + f); Q(P(s1, i0, y0), P(s1, i1, y0), P(s1, i1, q.H + f), P(s1, i0, q.H + f), N, wl, f, q.H); Q(P(s0, i0, y0), P(s1, i0, y0), P(s1, i0, q.H), P(s0, i0, q.H), [q.tz * k, 0, -q.tx * k], wl, w, q.H); Q(P(s0, i1, y0), P(s1, i1, y0), P(s1, i1, q.H + f), P(s0, i1, q.H + f), [-q.tz * k, 0, q.tx * k], wl, w, q.H); }
        if (ok(0)) { Q(P(s1, -HWA, q.H), P(s1, HWA, q.H), P(s1, HWA, q.H + f), P(s1, -HWA, q.H + f), N, wl, 2 * HWA, f); Q(P(s0, -HWA, q.H), P(s1, -HWA, q.H), P(s1, HWA, q.H), P(s0, HWA, q.H), [0, -1, 0], wl, w, HWA); Q(P(s0, -HWA - f, q.H + f), P(s1, -HWA - f, q.H + f), P(s1, HWA + f, q.H + f), P(s0, HWA + f, q.H + f), [0, 1, 0], SN, w, HWA); } } }
    B.arch = sv; }
  // which side is which, what bays every wall gets and where the entrances are
  function* walls(H) { let oneD = 0; const { b, s } = H; let ring = 0; for (const R of [b.outer, ...b.holes]) { const m = R.length / 2; ring++; let uo = 0;
      for (let i = 0; i < m; i++) { const j = (i + 1) % m, x1 = R[i * 2], z1 = R[i * 2 + 1], l = Math.hypot(R[j * 2] - x1, R[j * 2 + 1] - z1); if (l < 0.05) continue; const tx = (R[j * 2] - x1) / l, tz = (R[j * 2 + 1] - z1) / l, nx = tz, nz = -tx, mx = x1 + tx * l / 2, mz = z1 + tz * l / 2;
        const w0 = ring === 1 ? H.walls[i] : null, blind = w0 && l > 3 && (w0.bl ??= hAt(mx + nx * 1.2, mz + nz * 1.2, b) > b.h * 0.7), face = blind ? 'x' : w0 ? w0.f : 'y', pat = face === 'x' ? '' : face === 's' ? s.st : face === 'e' ? s.en ?? '' : s.yd ?? s.st;
        let bays = layout(l, pat, i * 5 + b.i); if (s.bf === 9) bays = bays.map(q => q.k !== K.D ? q : oneD++ ? { ...q, k: K.o } : q); const shop = face === 's' && s.shop ? s.shop : 0, stairs = []; if (!shop) { if (face !== 'e') for (const q of bays) if (q.k.st) stairs.push((q.d0 + q.d1) / 2); if (s.door !== 0 && face !== 'e' && face !== 'x' && !stairs.length && l > (s.dl || 14) && (face === 'y' || !s.yd)) stairs.push(l * 0.5); }
        if (H.arch) { for (let q = stairs.length; q--;) if (inArch(H, x1 + tx * stairs[q], z1 + tz * stairs[q], 1.8)) stairs.splice(q, 1); bays = bays.map(q => (q.k.door || q.k.gate || q.k.st) && inArch(H, x1 + tx * (q.d0 + q.d1) / 2, z1 + tz * (q.d0 + q.d1) / 2, (q.d1 - q.d0) / 2) ? { ...q, k: K.a } : q); }
        yield { i, l, x1, z1, tx, tz, nx, nz, mx, mz, face, bays, shop, stairs, uo, wc: (s.fc && s.fc[face] !== undefined) ? s.fc[face] : 0 }; uo += l; } } }
  function* build(H) {
    const hi = true, { b, s } = H, Bw = new Buf(), Wn = new Buf(), _lv = (Wn.sd = 1, bLevel(b), Bw.b = Wn.b = b, Bw.arch = Wn.arch = H.arch, H.arch && tunnels(H, Bw), Bw.plinth(b, L.plain, PLN)), r = mulberry(b.i * 7919 + 17), o = b.outer, { nf, fh, gh, roofY, top } = dims(s), { cols, base, parC } = paint(s), WT = wt(s);
    const cellUV = (cx, cy) => { const e = 2 / 256; return [(cx + e) / 8, 1 - (cy + 1 - e) / 8, (cx + 1 - e) / 8, 1 - (cy + e) / 8]; };
    for (const w0 of walls(H)) { const { i, l, x1, z1, tx, tz, nx, nz, face, bays, shop, stairs, uo, wc } = w0, N = [nx, 0, nz], Tn = [tx, 0, tz], Tm = [-tx, 0, -tz], UP = [0, 1, 0], DN = [0, -1, 0];
        const P = (d, y, of) => [x1 + tx * d + nx * of, y, z1 + tz * d + nz * of];
        const wq = (d0, d1, y0, y1, of, lay, col) => { const q = TS[lay]; Bw.quad(P(d0, y0, of), P(d1, y0, of), P(d1, y1, of), P(d0, y1, of), N, lay, col, [(uo + d0) / q, y0 / q, (uo + d1) / q, y0 / q, (uo + d1) / q, y1 / q, (uo + d0) / q, y1 / q]); };
        const hq = (d0, d1, o0, o1, y, up, lay, col) => { const q = TS[lay]; Bw.quad(P(d0, y, o0), P(d1, y, o0), P(d1, y, o1), P(d0, y, o1), up > 0 ? UP : DN, lay, col, [d0 / q, o0 / q, d1 / q, o0 / q, d1 / q, o1 / q, d0 / q, o1 / q]); };
        const sq = (d, y0, y1, o0, o1, s0, lay, col) => { const q = TS[lay]; Bw.quad(P(d, y0, o0), P(d, y0, o1), P(d, y1, o1), P(d, y1, o0), s0 > 0 ? Tn : Tm, lay, col, [o0 / q, y0 / q, o1 / q, y0 / q, o1 / q, y1 / q, o0 / q, y1 / q]); };
        const bx = (d0, d1, y0, y1, o0, o1, lay, col, snow = 1) => { wq(d0, d1, y0, y1, o1, lay, col); sq(d0, y0, y1, o0, o1, -1, lay, col); sq(d1, y0, y1, o0, o1, 1, lay, col); hq(d0, d1, o0, o1, y1, 1, snow ? L.snow : lay, snow ? SN : col); if (y0 > 0.4) hq(d0, d1, o0, o1, y0, -1, lay, col); };
        const win = (d0, d1, y0, y1, of, cx, cy, col = WHT) => { const [u0, v0, u1, v1] = cellUV(cx, cy); Wn.quad(P(d0, y0, of), P(d1, y0, of), P(d1, y1, of), P(d0, y1, of), N, 0, col, [u1, v0, u0, v0, u0, v1, u1, v1]); };
        const tube = (d, of, rad, ya, yb, lay, col) => { for (let g = 0; g < 6; g++) { const a = g / 6 * 6.2832, e = (g + 1) / 6 * 6.2832, m = (a + e) / 2, ca = Math.cos(a) * rad, sa = Math.sin(a) * rad, cb = Math.cos(e) * rad, sb = Math.sin(e) * rad; if (Math.sin(m) < -0.6) continue; Bw.quad(P(d + ca, ya, of + sa), P(d + cb, ya, of + sb), P(d + cb, yb, of + sb), P(d + ca, yb, of + sa), [tx * Math.cos(m) + nx * Math.sin(m), 0, tz * Math.cos(m) + nz * Math.sin(m)], lay, col, [0, ya, 0.1, ya, 0.1, yb, 0, yb]); } };
        const ice = (da, db, of, y, n) => { if (small || y > 16) return; for (let g = 0; g < n; g++) { const d = da + (db - da) * r(), h = 0.08 + r() * r() * 0.42, w = 0.012 + h * 0.035; for (const e of [0, 1]) Bw.quad(P(d - (e ? 0 : w), y, of - (e ? w : 0)), P(d + (e ? 0 : w), y, of + (e ? w : 0)), P(d, y - h, of), P(d, y - h, of), e ? Tn : N, L.snow, ICE, [0, 0, 0.02, 0, 0.01, 0.1, 0.01, 0.1]); } };
        const surf = (f, ci) => base && f < base.n ? base : cols[ci || wc] || cols[0];
        if (!bays.length) { const y0 = base ? gh + (base.n - 1) * fh : 0; if (base) wq(0, l, 0, y0, 0, base.l, base.c); wq(0, l, y0, top, 0, cols[wc].l, cols[wc].c); }
        else { for (let f = 0; f < nf; f++) { const y0 = f ? gh + (f - 1) * fh : 0, y1 = gh + f * fh, a = surf(f, 0); if (bays[0].d0 > 0.02) { wq(0, bays[0].d0, y0, y1, 0, a.l, a.c); wq(bays[bays.length - 1].d1, l, y0, y1, 0, a.l, a.c); } } wq(0, l, roofY, top, 0, cols[wc].l, cols[wc].c); }
        const hole = (q, y0, y1, a0, a1, b0, b1, dep, Sf) => { { const m = Math.max(y0, b0 - 0.75), tn = (d0, d1, k) => { const q0 = TS[Sf.l], cc = Sf.c; if (d1 - d0 < 0.02) return; Bw.quad(P(d0, m, 0), P(d1, m, 0), P(d1, b0, 0), P(d0, b0, 0), N, Sf.l, cc, [(uo + d0) / q0, m / q0, (uo + d1) / q0, m / q0, (uo + d1) / q0, b0 / q0, (uo + d0) / q0, b0 / q0]); if (k < 1) for (let v = Bw.c.length - 8, z = 0; z < 8; z++) if (z % 4 < 3) Bw.c[v + z] *= k; };   // dirt washed down from the ends of the sill
          wq(q.d0, q.d1, y0, m > y0 ? m + 0.012 : m, 0, Sf.l, Sf.c); if (small || y0 > 18) tn(q.d0, q.d1, 1); else { tn(q.d0, a0 - 0.06, 1); tn(a0 - 0.06, a0 + 0.14, 0.72); tn(a0 + 0.14, a1 - 0.14, 0.9); tn(a1 - 0.14, a1 + 0.06, 0.76); tn(a1 + 0.06, q.d1, 1); } } wq(q.d0, q.d1, b1, y1 + 0.012, 0, Sf.l, Sf.c); wq(q.d0, a0, b0, b1, 0, Sf.l, Sf.c); wq(a1, q.d1, b0, b1, 0, Sf.l, Sf.c); sq(a0, b0, b1, -dep, 0, 1, L.plain, s.rev || FRAME); sq(a1, b0, b1, -dep, 0, -1, L.plain, s.rev || FRAME); hq(a0, a1, -dep, 0, b1, -1, L.plain, s.rev || FRAME); hq(a0, a1, -dep, 0.05, b0, 1, L.snow, SN);
          if (!small) { const e0 = a0 - 0.04, e1 = a1 + 0.04; wq(e0, e1, b0 - 0.035, b0 + 0.005, 0.085, L.plain, ZINC); hq(e0, e1, 0, 0.085, b0 - 0.035, -1, L.plain, ZINC); const h = 0.025 + r() * 0.05, n = y0 > 12 ? 0 : y0 > 6 ? 1 : 3; for (let g = 0; g < n; g++) { const u = a0 + 0.02 + (a1 - a0 - 0.04) * g / n, v = a0 + 0.02 + (a1 - a0 - 0.04) * (g + 1) / n, H1 = h * (0.7 + 0.6 * Math.abs(Math.sin(u * 5 + y0))), H2 = h * (0.7 + 0.6 * Math.abs(Math.sin(v * 5 + y0)));   // zinc sill with a cushion of snow
              Bw.quad(P(u, b0, 0.075), P(v, b0, 0.075), P(v, b0 + H2, 0.03), P(u, b0 + H1, 0.03), [nx * 0.7, 0.7, nz * 0.7], L.snow, SN, [u, 0, v, 0, v, 0.1, u, 0.1]); Bw.quad(P(u, b0 + H1, 0.03), P(v, b0 + H2, 0.03), P(v, b0 + H2, -dep), P(u, b0 + H1, -dep), UP, L.snow, SN, [u, 0, v, 0, v, 0.1, u, 0.1]); } if (r() < 0.12) ice(a0, a1, 0.08, b0 - 0.03, 3); } };
        for (let bi = 0; bi < bays.length; bi++) { const q = bays[bi], k = q.k, c = (q.d0 + q.d1) / 2, bw = q.d1 - q.d0, seed = seedOf(b, i, bi); yield;
          if (!shop && !k.gate && !k.door && !(k.st && nf > 1 && stairs.some(e => Math.abs(e - c) < 1.6)) && !s.plinth) { const st = stairs.find(e => e + 1.5 > q.d0 && e - 1.5 < q.d1), v0 = q.d0, v1 = q.d1, seg = (a, e) => { if (e - a > 0.05) { bx(a, e, 0, 0.48, 0, 0.055, L.old, PLB, 0); hq(a, e, 0, 0.055, 0.485, 1, L.snow, SN); } }; if (st === undefined) { seg(v0, v1); if (k.o && !small && (seed >>> 3) % 3 === 0) { wq(c - 0.3, c + 0.3, 0.14, 0.38, 0.06, L.plain, DARK); wq(c - 0.3, c + 0.3, 0.14, 0.38, 0.064, L.bars, GREY); } } else { seg(v0, Math.min(v1, st - 0.8)); seg(Math.max(v0, st + 0.8), v1); } }
          for (let f = 0; f < nf; f++) { const y0 = f ? gh + (f - 1) * fh : 0, y1 = gh + f * fh, Sf = surf(f, q.ci), hs = hsh(seed, f), v = hs & 7, full = () => { if (hi) wq(q.d0, q.d1, y0, y1, 0, Sf.l, Sf.c); };
            if (f < (shop || 0)) {   // shop floor: glazing between piers
              const a0 = q.d0 + 0.22, a1 = q.d1 - 0.22, b0 = 0.25 + (f ? y0 - 0.1 : 0), b1 = y1 - (f === shop - 1 ? 0.95 : 0.3), cell = 1 + (b.i + bi * 3 + f) % 4; if (hi) hole(q, y0, y1, a0, a1, b0, b1, 0.18, Sf); win(a0, a1, b0, b1, hi ? -0.18 : 0.03, cell, 7); continue; }
            if (k.st) { if (f === 0) full(); else { full(); const hy = y0 - 0.75; win(c - 0.6, c + 0.6, hy, hy + 1.7, 0.03, 7, 7); if (hi) bx(c - 0.68, c + 0.68, hy - 0.08, hy, 0, 0.08, L.plain, FRAME); } continue; }
            if (k.gate || k.door) { full(); if (f === 0) { if (k.gate) { const gc = GATE[s.gate ?? hs % GATE.length], e = Math.min(1.35, bw / 2 - 0.15), t = Math.min(2.35, fh - 0.3); bx(c - e - 0.1, c + e + 0.1, 0, t + 0.1, 0, 0.04, L.plain, DARK, 0); wq(c - e, c - 0.02, 0.05, t, 0.07, L.corr, gc); wq(c + 0.02, c + e, 0.05, t, 0.07, L.corr, gc); } else win(c - 0.5, c + 0.5, 0.05, 2.1, 0.04, 0, 7); } continue; }
            if (k.o) { const [ow, oh, sl] = k.o, e = Math.min(ow, bw - 0.3) / 2, ohh = Math.min(oh, fh - sl - 0.3), b0 = y0 + sl, b1 = b0 + ohh; if (hi) { hole(q, y0, y1, c - e, c + e, b0, b1, s.dep || 0.14, Sf); wq(c - e - 0.05, c + e + 0.05, b0 - 0.05, b0 + 0.01, 0.06, L.plain, FRAME); if (s.trim) { wq(c - e - 0.12, c - e, b0 - 0.05, b1 + 0.12, 0.03, L.plain, WHT); wq(c + e, c + e + 0.12, b0 - 0.05, b1 + 0.12, 0.03, L.plain, WHT); wq(c - e, c + e, b1, b1 + 0.12, 0.03, L.plain, WHT); } }
              win(c - e, c + e, b0, b1, hi ? -(s.dep || 0.14) : 0.03, v, AT[s.old && k.c === 'w2' && v % 2 ? 'old' : k.c], WT); if (hi && s.ac && f > 0 && r() < s.ac) { const a = c + e + 0.12, y = b0 + 0.05; if (a + 0.8 < q.d1 + 0.5) { bx(a, a + 0.78, y, y + 0.54, 0.08, 0.36, L.plain, FRAME); win(a, a + 0.78, y, y + 0.54, 0.365, 5, 7); for (const e of [0.12, 0.6]) bx(a + e, a + e + 0.03, y - 0.1, y, 0, 0.36, L.plain, DARK, 0); if (r() < 0.4) ice(a, a + 0.78, 0.34, y, 3); } } continue; }
            if (k.cur) { const h0 = f < (base ? base.n : 1) ? 0 : 1; if (h0) { win(q.d0 + 0.12, q.d1 - 0.12, y0, y1, 0.16, v, AT.cur, s.ct ? BLUE : WHT); if (hi) { sq(q.d0 + 0.12, y0, y1, 0, 0.16, -1, L.plain, DARK); sq(q.d1 - 0.12, y0, y1, 0, 0.16, 1, L.plain, DARK); wq(q.d0, q.d1, y0, y1, 0, Sf.l, Sf.c); } } else { if (hi) hole(q, y0, y1, c - 0.9, c + 0.9, y0 + 0.7, y1 - 0.5, 0.15, Sf); win(c - 0.9, c + 0.9, y0 + 0.7, y1 - 0.5, hi ? -0.15 : 0.03, v, AT.off); } continue; }
            if (k.lat) { full(); if (f) { const e = 0.5; wq(q.d0, q.d1, y0, y1, e, L.lattice, C(0xe6d9b8)); if (hi) { sq(q.d0, y0, y1, 0, e, -1, L.lattice, C(0xe6d9b8)); sq(q.d1, y0, y1, 0, e, 1, L.lattice, C(0xe6d9b8)); } } continue; }
            if (k.bal || k.rnd || k.vee || k.tech) {
              const b0f = s.bf ?? 1; if (f < b0f) { const e = Math.min(1.9, bw - 0.7) / 2, b0 = y0 + 0.9, b1 = b0 + 1.5; if (hi) hole(q, y0, y1, c - e, c + e, b0, b1, 0.14, Sf); win(c - e, c + e, b0, b1, hi ? -0.14 : 0.03, v, AT.w3); continue; }
              const mixd = k.bal && !k.gl && !k.open, glz = k.gl || k.vee || (mixd && ((hs >>> 9) & 255) <= 158), pc = mixd ? PAR[(hs >>> 5) % 9] : parC[q.ci] || parC[0], pl = mixd ? [L.plain, L.siding, L.siding, L.plain, L.corr][(hs >>> 17) % 5] : L[s.pl || 'plain'], a0 = q.d0 + 0.12, a1 = q.d1 - 0.12, W = a1 - a0;
              if (k.tech) { full(); wq(a0, a1, y0 + 0.2, y1 - 0.12, 0.012, L.plain, C(0x3a3c40)); bx(a0, a1, y0 - 0.12, y0 + 0.06, 0, 1.1, L.plain, WHT); if (hi) { wq(a0, a1, y0 + 0.06, y0 + 1.1, 1.08, L.bars, DARK); } continue; }
              const segs = k.rnd ? (hi ? 7 : 4) : k.vee ? 3 : 1, dep = k.rnd ? 1.35 : k.vee ? 0.95 : 0.92, pr = []; for (let g = 0; g <= segs; g++) { const t = g / segs; pr.push(k.rnd ? [a0 + W * (0.5 - 0.5 * Math.cos(t * Math.PI)), Math.pow(Math.sin(t * Math.PI), 0.7) * dep] : k.vee ? [a0 + W * [0, 0.24, 0.76, 1][g], [0, dep, dep, 0][g]] : [a0 + W * t, dep]); }
              if (!k.rnd && !k.vee) { pr.unshift([a0, 0]); pr.push([a1, 0]); }
              full(); if (!glz) { const da = a0 + 0.25, dw = a1 - 0.25 - da, ya = y0 + 0.08, dh = Math.min(2.45, fh - 0.3) - 0.08; for (const [p0, p1, t0, t1] of [[14, 98, 20, 254], [100, 242, 20, 160]]) { const e0 = da + dw * (1 - p1 / 256), e1 = da + dw * (1 - p0 / 256), g0 = ya + dh * (1 - t1 / 256), g1 = ya + dh * (1 - t0 / 256), um = q => (6 + q / 256) / 8, vm = q => 1 - (7 + q / 256) / 8;
                  Wn.quad(P(e0, g0, 0.03), P(e1, g0, 0.03), P(e1, g1, 0.03), P(e0, g1, 0.03), N, 0, WHT, [um(p1), vm(t1), um(p0), vm(t1), um(p0), vm(t0), um(p1), vm(t0)]); if (!small && p0 === 100) bx(e0 - 0.04, e1, g0 - 0.05, g0, 0, 0.1, L.plain, ZINC); } }
              const strip = (ya, yb, lay, col, wn) => { let ln = 0; for (let g = 0; g < pr.length - 1; g++) { const [da, oa] = pr[g], [db, ob] = pr[g + 1], sl = Math.hypot(db - da, ob - oa); if (sl < 0.03) continue; const nd = -(ob - oa) / sl, no = (db - da) / sl, n3 = [tx * nd + nx * no, 0, tz * nd + nz * no], A = P(da, ya, oa), B = P(db, ya, ob), Cc = P(db, yb, ob), Dd = P(da, yb, oa);
                  if (wn !== undefined) { const [u0, v0, u1, v1] = cellUV(wn, s.bg === undefined ? AT.gl : AT[s.bg]), side = sl < 1.1 ? 0.34 : 1, uu = u0 + (u1 - u0) * side; Wn.quad(A, B, Cc, Dd, n3, 0, WHT, [u0, v0, uu, v0, uu, v1, u0, v1]); } else { const t = TS[lay]; Bw.quad(A, B, Cc, Dd, n3, lay, col, [ln / t, ya / t, (ln + sl) / t, ya / t, (ln + sl) / t, yb / t, ln / t, yb / t]); } ln += sl; } };
              const cap = (y, up, lay, col) => { for (let g = 0; g < pr.length - 1; g++) { const [da, oa] = pr[g], [db, ob] = pr[g + 1]; if (db - da < 0.03) continue; const t = TS[lay]; Bw.quad(P(da, y, 0), P(db, y, 0), P(db, y, ob), P(da, y, oa), up > 0 ? UP : DN, lay, col, [da / t, 0, db / t, 0, db / t, ob / t, da / t, oa / t]); } };
              const slab = s.slab ? C(s.slab) : k.rnd || k.vee ? cols[q.ci].c : GREY; strip(y0 - 0.14, y0 + 0.06, L.old, slab); if (hi) { cap(y0 - 0.14, -1, L.old, slab); if (!k.rnd && !k.vee && (hs >>> 20) % 3 === 0) ice(a0, a1, dep - 0.02, y0 - 0.13, 4 + hs % 6); }
              const ph = y0 + (k.vee && !s.pv ? 0.35 : 1.02), topf = f === nf - 1;
              if (glz) { strip(y0 + 0.06, ph, pl, pc); strip(ph, y1 - 0.14, 0, WHT, v); if (topf) { strip(y1 - 0.14, y1, L.plain, slab); cap(y1, 1, L.snow, SN); } }
              else { if (k.rnd || s.rail || r() < 0.55) strip(y0 + 0.06, ph, L.bars, k.rnd ? DARK : C(0x55585c)); else strip(y0 + 0.06, ph, pl, pc); cap(y0 + 0.06, 1, L.snow, SN); if (topf && !k.rnd) { hq(a0, a1, 0, dep, y1 - 0.05, 1, L.snow, SN); hq(a0, a1, 0, dep, y1 - 0.12, -1, L.plain, GREY); wq(a0, a1, y1 - 0.12, y1 - 0.05, dep, L.plain, GREY); } }
              continue; }
            full(); }
          if (hi && (s.pipe || H.rk !== 'flat') && (bi % 6 === 5 || (!s.pipe && bi === bays.length - 1))) { const pc = C(s.pipe || 0x8f959b), d = q.d1 - 0.1, of = 0.13; if (!stairs.some(e => Math.abs(e - d) < 1.6)) { tube(d, of, 0.065, 0.3, roofY - 0.25, L.plain, pc); tube(d, of, 0.12, roofY - 0.42, roofY - 0.18, L.plain, pc); for (let y = 1.5; y < roofY - 0.6; y += 2.2) tube(d, of, 0.078, y, y + 0.05, L.plain, DARK); bx(d - 0.06, d + 0.06, 0.18, 0.32, 0.08, 0.36, L.plain, pc, 0); ice(d - 0.05, d + 0.05, 0.34, 0.2, 2); } } }
        // entrances on the yard side
        if (!shop) for (const c of stairs) { bx(c - 1.5, c + 1.5, 0, 0.22, 0, 1.9, L.panel, GREY); bx(c - 0.75, c + 0.75, 0.22, 2.42, 0, 0.1, L.plain, DARK, 0); win(c - 0.62, c + 0.62, 0.24, 2.34, 0.11, 0, 7, DOORC); bx(c - 1.45, c + 1.45, 2.65, 2.8, 0, 1.7, s.can || L.plain, C(s.canc || 0x8a8d90)); if (hi) for (const e of [-1.35, 1.35]) { bx(c + e - 0.025, c + e + 0.025, 0.22, 2.65, 1.5, 1.55, L.plain, GREY, 0); }
          if (!small) { for (const e of [-0.72, 0.66]) bx(c + e, c + e + 0.06, 0.22, 2.42, 0.1, 0.15, L.plain, GREY, 0); bx(c - 0.72, c + 0.72, 2.36, 2.44, 0.1, 0.16, L.plain, GREY, 0); bx(c + 0.86, c + 1.32, 1.25, 1.85, 0, 0.03, L.plain, C(0x3b5f86), 0); wq(c + 0.9, c + 1.28, 1.29, 1.81, 0.034, L.plain, C(0xdedbd0)); bx(c - 0.12, c + 0.12, 2.5, 2.6, 0, 0.14, L.plain, FRAME, 0); ice(c - 1.4, c + 1.4, 1.68, 2.66, 7);   // door frame, notice board, lamp, icicles on the canopy
            if (c + 3.6 < l) { const p = P(c + 2.7, 0, 1), D = b.lv - terrH(p[0], p[2]); if (Math.abs(D) < 0.3) { for (const e of [1.95, 3.3]) bx(c + e, c + e + 0.08, -D - 0.1, 0.42 - D, 0.75, 1.1, L.plain, DARK, 0); bx(c + 1.85, c + 3.5, 0.42 - D, 0.47 - D, 0.72, 1.14, L.wood, C(0x8a6a48)); } } } }
        // horizontal lines: shop fascia, belts, plinth, cornice
        if (shop) { const y = gh + (shop - 1) * fh; if (s.fas !== 0) { const n = Math.max(1, Math.round(l / 9)), F = s.fas || [0xe9e9e6]; for (let g = 0; g < n; g++) bx(l * g / n + 0.04, l * (g + 1) / n - 0.04, y - 0.92, y - 0.02, 0, 0.2, L.plain, C(F[(g * 7 + b.i) % F.length])); } { const n = Math.max(1, Math.round(l / 9)); for (let g = 0; g < n; g++) { const c = l * (g + 0.5) / n, gr = of => { const p = P(c, 0, of); return b.lv - terrH(p[0], p[2]); }; let D = gr(1.6); if (D > 0.14) D = gr(1.6 + D * 1.2);
            if (D < 0.14) { bx(c - 1.3, c + 1.3, 0, 0.16, 0, 1.3, L.granite, GREY); continue; } bx(c - 1.3, c + 1.3, -D - 0.5, 0.16, 0, 1.3, L.granite, GREY); if (D < 3.4) for (let k = 1, m = Math.ceil(D / 0.16); k < m; k++) bx(c - 1.3, c + 1.3, -D - 0.5, -k * D / m, 1.0 + k * 0.3, 1.3 + k * 0.3, L.granite, GREY); } } }
        else if (s.plinth && l > 0.4) bx(0, l, 0, 0.55, 0, 0.07, L.plain, C(s.plinth), 0);
        for (const [f, col, h = 0.35, dp = 0.12] of s.belt || []) { const y = gh + (f - 1) * fh; if (y < top) bx(0, l, y - h / 2, y + h / 2, 0, dp, L.plain, C(col), 0); }
        if (s.fl) for (let f = 1; f <= nf; f++) { const y = gh + (f - 1) * fh; if (!(shop && f <= shop)) wq(0, l, y - 0.1, y + 0.1, 0.02, L.plain, C(s.fl)); }
        if (s.cor) bx(-0.02, l + 0.02, top - s.cor[1], top, 0, s.cor[2], L.plain, C(s.cor[0]));
        if (H.rk === 'flat') { const ci = cols[wc]; Bw.quad(P(0, roofY, -0.25), P(l, roofY, -0.25), P(l, top, -0.25), P(0, top, -0.25), [-nx, 0, -nz], ci.l, ci.c, [0, 0, l / 2, 0, l / 2, 0.4, 0, 0.4]); hq(0, l, -0.25, 0.06, top + 0.01, 1, L.snow, SN); }
      }
    yield; roof(H, Bw, true, r);
    const G = new THREE.Group(); for (const [B, m, wn] of [[Bw, matWall, false], [Wn, matWin, true]]) { const g = B.geo(wn); if (!g) continue; const me = new THREE.Mesh(g, m); me.matrixAutoUpdate = false; me.castShadow = !wn; me.receiveShadow = true; for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; }); G.add(me); yield; } G.matrixAutoUpdate = false; H.tris = (Bw.i.length + Wn.i.length) / 3; return G; }
  // far model: appended to the shared geometry of its cell
  const LM = createLandmarks({ THREE, L, TS, AT, SN });   // Lenin Square: always shown whole, there is no second level of detail
  const LMN = new Set(small ? [] : [10168, 10165, 33576, 33575, ...SIGHTS]);   // these also have a close model: windows with rooms, casings, sills, icicles
  function* buildLm(H) { const Bw = new Buf(true), Wn = new Buf(), q0 = Bw.quad, NW = [0, 0, 0, 0, -2, 0]; Bw.b = Wn.b = H.b; Bw.lm = Wn.lm = H.s.kit ? 20 : 4; Wn.sd = 1; bLevel(H.b); Bw.plinth(H.b, L.plain, PLN); yield; const box = (O, t, n, u0, u1, y0, y1, d0, d1, col, snow) => { const P = (u, y, d) => [O[0] + t[0] * u + n[0] * d, O[1] + y, O[2] + t[2] * u + n[2] * d], Q = (a, b, c, e, m, l, w) => q0.call(Bw, a, b, c, e, m, l, l === L.snow ? SN : col, [0, 0, 0.3, 0, 0.3, 0.3, 0, 0.3], w); const tm = [-t[0], 0, -t[2]];
      Q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), n, L.plain, NW); Q(P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), tm, L.plain, NW); Q(P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0), t, L.plain, NW); Q(P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [0, -1, 0], L.plain, NW); const h = snow ? 0.05 : 0; if (snow) Q(P(u0, y1, d1), P(u1, y1, d1), P(u1, y1 + h, d1 - 0.05), P(u0, y1 + h, d1 - 0.05), [n[0] * 0.7, 0.7, n[2] * 0.7], L.snow); Q(P(u0, y1 + h, d0), P(u1, y1 + h, d0), P(u1, y1 + h, d1 - h), P(u0, y1 + h, d1 - h), [0, 1, 0], L.snow); };
    Bw.near = true; Bw.quad = function (a, b, c, d, n, lay, col, uv, W, rr) { if (!W || W[4] < 0 || (W[4] > 23.5 && W[4] < 47.5) || !rr) return q0.call(this, a, b, c, d, n, lay, col, uv, W, rr); if (rr[0] > 0.001 || rr[2] > 0.001 || rr[1] < 0.98 || rr[3] < 0.98) q0.call(this, a, b, c, d, n, lay, col, uv, null);
      const code = Math.floor(W[4]), glz = code > 47, row = glz ? 5 : code > 15 ? 7 : code, dk = 1 - Math.max(0, W[4] - code) * 2, tint = new THREE.Color(...(glz ? code > 50 ? [0.86, 0.84, 0.78] : code > 49 ? [0.72, 0.5, 0.38] : code > 48 ? [0.6, 0.92, 0.84] : [0.62, 0.82, 1] : [dk, dk, dk])), f0 = Math.floor(W[2] + 1e-4), f1 = Math.max(f0 + 1, Math.ceil(W[3] - 0.01)), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
      for (let f = f0; f < f1; f++) { const v0 = (f + rr[2] - W[2]) / (W[3] - W[2]), v1 = Math.min(1, (f + rr[3] - W[2]) / (W[3] - W[2])), cx = row === 7 ? code - 16 : hsh(Math.round(W[5]), f) & 7, e = 2 / 256, u0 = (cx + e) / 8, u1 = (cx + 1 - e) / 8, w0 = 1 - (row + 1 - e) / 8, w1 = 1 - (row + e) / 8, A = at(rr[0], v0), E = at(rr[1], v0), G = at(rr[1], v1), D = at(rr[0], v1), n3 = [n[0] * 0.02, 0, n[2] * 0.02], sh = p => [p[0] + n3[0], p[1], p[2] + n3[2]]; Wn.quad(sh(A), sh(E), sh(G), sh(D), n, 0, tint, [u0, w0, u1, w0, u1, w1, u0, w1]);
        const l = Math.hypot(E[0] - A[0], E[2] - A[2]), hh = D[1] - A[1]; if (glz || l < 0.5 || hh < 0.8 || Math.abs(n[1]) > 0.05 || Math.abs(D[0] - A[0]) + Math.abs(D[2] - A[2]) > 0.05) continue; const t = [(E[0] - A[0]) / l, 0, (E[2] - A[2]) / l], k = Math.min(0.16, l * 0.1), low = A[1] < 0.9, cc = col.clone().multiplyScalar(1.06), o = A; box(o, t, n, -k, 0, low ? 0 : -0.02, hh + k, -0.06, 0.12, cc, 0); box(o, t, n, l, l + k, low ? 0 : -0.02, hh + k, -0.06, 0.12, cc, 0); box(o, t, n, -k - 0.05, l + k + 0.05, hh, hh + k * 1.3, -0.06, 0.18, cc, 1); if (!low) box(o, t, n, -k - 0.05, l + k + 0.05, -0.1, 0, -0.06, 0.2, ZINC, 1); } };
    H.lm(Bw, [], H.b); yield; const G = new THREE.Group(); for (const [B, m, wn] of [[Bw, matLo, false], [Wn, matWin, true]]) { const g = B.geo(wn); if (!g) continue; const me = new THREE.Mesh(g, m); me.matrixAutoUpdate = false; me.castShadow = !wn; me.receiveShadow = true; for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; }); G.add(me); yield; } G.matrixAutoUpdate = false; H.tris = (Bw.i.length + Wn.i.length) / 3; return G; }
  function buildLo(H, Bw) { if (H.lm) { H.lm(Bw, H.ob || [], H.b); return; } const { b, s } = H, r = mulberry(b.i * 7919 + 17), { nf, fh, gh, roofY, top } = dims(s), { cols, base, parC } = paint(s), dkf = s.wt ? Math.min(0.45, (1 - C(s.wt).getHSL({}).l) * 0.6) : 0;
    for (const { i, l, x1, z1, tx, tz, nx, nz, face, bays, shop, stairs, uo, wc } of walls(H)) { const N = [nx, 0, nz], P = (d, y, of) => [x1 + tx * d + nx * of, y, z1 + tz * d + nz * of];
      const wq = (d0, d1, y0, y1, of, lay, col, W, R, o1 = of, n3 = N) => { if (y1 - y0 < 0.01) return; const q = TS[lay]; Bw.quad(P(d0, y0, of), P(d1, y0, o1), P(d1, y1, o1), P(d0, y1, of), n3, lay, col, [(uo + d0) / q, y0 / q, (uo + d1 + Math.abs(o1 - of)) / q, y0 / q, (uo + d1 + Math.abs(o1 - of)) / q, y1 / q, (uo + d0) / q, y1 / q], W, R); };
      const cap = (d0, d1, of, y, lay = L.snow, col = SN) => Bw.quad(P(d0, y, 0), P(d1, y, 0), P(d1, y, of), P(d0, y, of), [0, 1, 0], lay, col, [0, 0, 1, 0, 1, 1, 0, 1]);
      const Y = f => f ? gh + (f - 1) * fh : 0, bn = base ? base.n : 0, C0 = cols[wc], sb = (f, ci) => f < bn ? base : cols[ci || wc] || cols[0];
      if (!bays.length) { if (bn) wq(0, l, 0, Y(bn), 0, base.l, base.c); wq(0, l, Y(bn), top, 0, C0.l, C0.c); }
      else { for (const [d0, d1] of [[0, bays[0].d0], [bays[bays.length - 1].d1, l]]) if (d1 - d0 > 0.02) { if (bn) wq(d0, d1, 0, Y(bn), 0, base.l, base.c); wq(d0, d1, Y(bn), roofY, 0, C0.l, C0.c); } wq(0, l, roofY, top, 0, C0.l, C0.c); }
      bays.forEach((q, bi) => { const k = q.k, c = (q.d0 + q.d1) / 2, bw = q.d1 - q.d0, seed = seedOf(b, i, bi), rx = e => [0.5 - e / bw, 0.5 + e / bw];
        const zone = (f0, f1, code, e, y0, y1, of = 0) => { for (const [a, z] of [[f0, Math.min(f1, 1)], [Math.max(f0, 1), Math.min(f1, Math.max(1, bn))], [Math.max(f0, 1, bn), f1]]) if (z > a) { const S = sb(a, q.ci), H1 = a ? fh : gh; wq(q.d0, q.d1, Y(a), Y(z), of, S.l, S.c, code < 0 ? null : [1, 0, a, z, code, seed], code < 0 ? null : [...rx(e), y0 / H1, Math.min(0.99, y1 / H1)]); } };
        let f0 = 0; if (shop) { zone(0, 1, 17 + (b.i + bi * 3) % 4, bw / 2 - 0.22, 0.25, gh - (shop === 1 ? 0.95 : 0.3)); if (shop > 1) zone(1, shop, 17 + (b.i + bi * 3 + 1) % 4, bw / 2 - 0.22, 0.15, fh - 0.6); f0 = shop; }
        const W3 = (a, z) => zone(a, z, AT.w3 + dkf, Math.min(1.9, bw - 0.7) / 2, 0.9, 2.4), rowC = c0 => c0 + dkf;
        if (k.st) { zone(f0, 1, -1); if (nf > 1) zone(Math.max(1, f0), nf, 23, 0.6, 0.02, 0.98 * 1); return; }
        if (k.gate || k.door) { if (!f0) { const e = k.gate ? Math.min(1.35, bw / 2 - 0.15) : 0.5; if (k.gate) { zone(0, nf, -1); wq(c - e, c + e, 0.05, Math.min(2.35, fh - 0.3), 0.05, L.corr, GATE[s.gate ?? hsh(seed, 0) % GATE.length]); } else { zone(0, 1, 16, e, 0.05, 2.1); zone(1, nf, -1); } } else zone(f0, nf, -1); return; }
        if (k.o) { const [ow, oh, sl] = k.o; zone(f0, nf, rowC(AT[k.c]), Math.min(ow, bw - 0.3) / 2, sl, sl + Math.min(oh, fh - sl - 0.3)); return; }
        if (k.cur) { const n0 = Math.max(f0, bn || 1); zone(f0, n0, AT.off + dkf, 0.9, 0.7, 2.5); zone(n0, nf, s.ct ? 48 : AT.cur, bw / 2 - 0.12, 0, 0.999 * fh, 0.1); return; }
        if (k.lat) { zone(f0, nf, -1); wq(q.d0, q.d1, gh, roofY, 0.5, L.lattice, C(0xe6d9b8)); return; }
        if (k.bal || k.rnd || k.vee || k.tech) { const bf = Math.max(f0, s.bf ?? 1); W3(f0, Math.min(bf, nf)); if (bf >= nf) return; const y0 = Y(bf), pc = k.tech ? WHT : k.open ? GREY : k.rnd && !k.gl ? cols[q.ci].c : parC[q.ci] || parC[0], pl = k.bal && !k.gl ? L.plain : L[s.pl || 'plain'], a0 = q.d0 + 0.12, a1 = q.d1 - 0.12, w = a1 - a0, dep = k.rnd ? 1.3 : k.tech ? 1.05 : 0.93;
          const mixd = k.bal && !k.gl && !k.open, code = mixd ? 32 : k.open || k.tech || (k.rnd && !k.gl) ? 24 : AT[s.bg || 'gl'], ph = (k.vee && !s.pv ? 0.35 : 1.02) / fh, R = [0, 1, ph, 1 - 0.14 / fh], pr = k.rnd ? [[a0, 0], [a0 + w * 0.17, dep * 0.8], [a0 + w * 0.5, dep], [a0 + w * 0.83, dep * 0.8], [a1, 0]] : k.vee ? [[a0, 0], [a0 + w * 0.24, dep], [a0 + w * 0.76, dep], [a1, 0]] : [[a0, 0], [a0, dep], [a1, dep], [a1, 0]];
          zone(bf, nf, -1); for (let g = 0; g < pr.length - 1; g++) { const [da, oa] = pr[g], [db, ob] = pr[g + 1], sl = Math.hypot(db - da, ob - oa), nd = -(ob - oa) / sl, no = (db - da) / sl; wq(da, db, y0, roofY, oa, pl, pc, [1, sl < 1.4 ? 0.6 : 0, 0 + bf, nf, code, seed], R, ob, [tx * nd + nx * no, 0, tz * nd + nz * no]); } Bw.quad(P(pr[0][0], roofY, 0), P(pr[pr.length - 1][0], roofY, 0), P(pr[pr.length - 2][0], roofY, pr[pr.length - 2][1]), P(pr[1][0], roofY, pr[1][1]), [0, 1, 0], L.snow, SN, [0, 0, 1, 0, 1, 1, 0, 1]); return; }
        zone(f0, nf, -1); });
      if (!shop) for (const c of stairs) { wq(c - 0.62, c + 0.62, 0.2, 2.34, 0.08, L.plain, DARK, [1, 0, 0, 1, 16, 0], [0, 1, 0, 1]); wq(c - 1.45, c + 1.45, 2.65, 2.8, 1.7, L.plain, C(s.canc || 0x8a8d90)); cap(c - 1.45, c + 1.45, 1.7, 2.81); }
      if (shop && s.fas !== 0) { const y = Y(shop), n = Math.max(1, Math.round(l / 9)), F = s.fas || [0xe9e9e6]; for (let g = 0; g < n; g++) wq(l * g / n + 0.04, l * (g + 1) / n - 0.04, y - 0.92, y - 0.02, 0.2, L.plain, C(F[(g * 7 + b.i) % F.length])); } else if (!shop && s.plinth) wq(0, l, 0, 0.55, 0.05, L.plain, C(s.plinth));
      for (const [f, col, h = 0.35, dp = 0.12] of s.belt || []) { const y = gh + (f - 1) * fh; if (y < top) wq(0, l, y - h / 2, y + h / 2, dp, L.plain, C(col)); } if (s.fl) for (let f = shop + 1; f <= nf; f++) wq(0, l, Y(f) - 0.1, Y(f) + 0.1, 0.02, L.plain, C(s.fl));
      if (s.cor) wq(0, l, top - s.cor[1], top, s.cor[2], L.plain, C(s.cor[0])); if (H.rk === 'flat') wq(0, l, roofY, top, -0.05, C0.l, C0.c); }
    roof(H, Bw, false, r); }
  const seedOf = (b, i, bi) => (b.i * 131 + i * 37 + bi * 7) & 65535, GATE = [0x3f6b4c, 0x6e4632, 0x8b8f92, 0x4c6a86, 0x7a2f2a, 0x55585a].map(C), BLUE = new THREE.Color(0.62, 0.82, 1);
  // roof outline helpers: tight rectangle and an outline moved in or out
  function rectOf(o) { let best = null, A = 0; const n = o.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += o[i * 2] * o[j * 2 + 1] - o[j * 2] * o[i * 2 + 1]; const dx = o[j * 2] - o[i * 2], dz = o[j * 2 + 1] - o[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 1) continue; const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = o[k * 2] * ux + o[k * 2 + 1] * uz, q = -o[k * 2] * uz + o[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, q); b1 = Math.max(b1, q); } const S = (a1 - a0) * (b1 - b0); if (!best || S < best.S) best = { S, q: [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, q]) => [a * ux - q * uz, a * uz + q * ux]) }; } A = Math.abs(A / 2); return best && { q: A && o.length ? best.q.flat() : null, k: A / best.S }; }
  function offset(o, d) { const pt = []; let n = o.length / 2; for (let i = 0; i < n; i++) { const j = (i + n - 1) % n; if (Math.hypot(o[i * 2] - o[j * 2], o[i * 2 + 1] - o[j * 2 + 1]) > 0.4) pt.push([o[i * 2], o[i * 2 + 1]]); } n = pt.length; if (n < 3) return null; const out = [];
    for (let i = 0; i < n; i++) { const a = pt[(i + n - 1) % n], p = pt[i], c = pt[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(c[0] - p[0], c[1] - p[1]), n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(c[1] - p[1]) / l2, -(c[0] - p[0]) / l2], k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); out.push([p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((pt[j][0] - pt[i][0]) * (out[j][0] - out[i][0]) + (pt[j][1] - pt[i][1]) * (out[j][1] - out[i][1]) <= 0) return null; } return { pt, out }; }
  function roofKind(H) { const { b, s } = H; if (s.roof === 'dome') { H.rq = rectOf(b.outer).q; return 'dome'; } if (s.roof !== 'gable' && s.roof !== 'hip') return 'flat'; if (b.holes.length) { H.sk = offset(b.outer, -2.2) && 2.2; return 'flat'; } const q = b.outer.length === 8 ? { q: b.outer, k: 1 } : rectOf(b.outer); if (q && q.k > 0.8) { H.rq = q.q; return q.k > 0.93 ? s.roof : 'hip'; } if (offset(b.outer, 0.5)) for (const d of [4, 2.8, 1.6]) if (offset(b.outer, -d)) { H.sk = d; return 'skirt'; } return 'flat'; }
  function roof(H, Bw, hi, r) { const { b, s } = H, o = b.outer, { nf, roofY, top } = dims(s), { cols } = paint(s), n = o.length / 2, ry = H.rk === 'skirt' ? top + H.sk * 0.42 : roofY + 0.05, T3 = (a, b2, c, N3, lay, col, k = TS[lay]) => { Bw.quad(a, b2, c, c, N3, lay, col, [a[0] / k, a[2] / k, b2[0] / k, b2[2] / k, c[0] / k, c[2] / k, c[0] / k, c[2] / k]); };
    let ridge = null;
    if (H.rk === 'dome') { const q = H.rq, N = 14, M = 10, P = (i, j) => { const u = i / N, v = j / M, f = t => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 2.4)), 0.5); return [q[0] + (q[2] - q[0]) * u + (q[6] - q[0]) * v, 0.4 + s.dh * f(u) * f(v), q[1] + (q[3] - q[1]) * u + (q[7] - q[1]) * v]; };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = P(i, j), c = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1), ux = d[0] - a[0], uy = d[1] - a[1], uz = d[2] - a[2], vx = e[0] - c[0], vy = e[1] - c[1], vz = e[2] - c[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1; n = n.map(t => t / l); Bw.quad(a, c, d, e, n, L.plain, C(0xeceef0), [0, 0, 1, 0, 1, 1, 0, 1]); } return; }
    if (H.rk === 'gable' || H.rk === 'hip') { const rq = H.rq, p = i => [rq[(i % 4) * 2], rq[(i % 4) * 2 + 1]], d01 = Math.hypot(p(1)[0] - p(0)[0], p(1)[1] - p(0)[1]), d12 = Math.hypot(p(2)[0] - p(1)[0], p(2)[1] - p(1)[1]), sh = d01 > d12 ? 1 : 0, q = [0, 1, 2, 3].map(i => p(i + sh)), w = Math.min(d01, d12), len = Math.max(d01, d12), e = 0.55, ax = (q[2][0] - q[1][0]) / len, az = (q[2][1] - q[1][1]) / len, cx = (q[1][0] - q[0][0]) / w, cz = (q[1][1] - q[0][1]) / w;   // q0-q1 and q2-q3 are the short ends
      const E = [[q[0][0] - ax * e - cx * e, q[0][1] - az * e - cz * e], [q[1][0] - ax * e + cx * e, q[1][1] - az * e + cz * e], [q[2][0] + ax * e + cx * e, q[2][1] + az * e + cz * e], [q[3][0] + ax * e - cx * e, q[3][1] + az * e - cz * e]], rise = w * (s.rise || 0.28), ye = top - 0.05, yr = ye + rise, ins = H.rk === 'hip' ? w * 0.5 : 0;
      const m0 = [(E[0][0] + E[1][0]) / 2 + ax * ins, yr, (E[0][1] + E[1][1]) / 2 + az * ins], m1 = [(E[2][0] + E[3][0]) / 2 - ax * ins, yr, (E[2][1] + E[3][1]) / 2 - az * ins], e3 = i => [E[i][0], ye, E[i][1]], rc = C(s.rc || 0x8f9296), ny = 0.9, side = (a, b2, c, d, sx, sz) => { const len2 = Math.hypot(b2[0] - a[0], b2[2] - a[2]), up = Math.hypot(w / 2 + e, rise); Bw.quad(a, b2, c, d, [sx * 0.42, ny, sz * 0.42], L.corr, C(0xe9eef5), [0, 0, len2 / 1.2, 0, len2 / 1.2, up / 1.2, 0, up / 1.2]); const dn = q3 => [q3[0], q3[1] - 0.16, q3[2]]; Bw.quad(dn(a), dn(b2), dn(c), dn(d), [-sx * 0.42, -ny, -sz * 0.42], L.corr, rc, [0, 0, len2 / 1.2, 0, len2 / 1.2, up / 1.2, 0, up / 1.2]); Bw.quad(dn(a), dn(b2), b2, a, [sx, 0, sz], L.plain, rc, [0, 0, 1, 0, 1, 1, 0, 1]); };
      side(e3(1), e3(2), m1, m0, cx, cz); side(e3(3), e3(0), m0, m1, -cx, -cz);
      for (const [a, b2, m2, sg] of [[0, 1, m0, -1], [2, 3, m1, 1]]) if (ins) T3(e3(a), e3(b2), m2, [ax * sg * 0.42, ny, az * sg * 0.42], L.corr, C(0xe9eef5)); else { const A = [q[a][0], top - 0.05, q[a][1]], B2 = [q[b2][0], top - 0.05, q[b2][1]], M = [(A[0] + B2[0]) / 2, yr - 0.16, (A[2] + B2[2]) / 2]; const k = 1.6; Bw.quad(A, B2, M, M, [ax * sg, 0, az * sg], L.wood, C(s.gc || 0x8a7560), [0, 0, w / k, 0, w / 2 / k, rise / k, w / 2 / k, rise / k]); }
      ridge = { m0, m1, yr, cx, cz }; }
    else { let oo = o; if (H.rk === 'skirt') { const I = offset(o, -H.sk), E = offset(o, 0.5), m = I.pt.length, rc = C(s.rc || 0x8f9296), ye = top - 0.05; oo = I.out.flat(); for (let i = 0; i < m; i++) { const j = (i + 1) % m, e0 = E.out[i], e1 = E.out[j], a = I.out[i], d = I.out[j], l = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), nx = (e1[1] - e0[1]) / l, nz = -(e1[0] - e0[0]) / l, u = l / 1.2, v = H.sk / 1.1; Bw.quad([e0[0], ye, e0[1]], [e1[0], ye, e1[1]], [d[0], ry, d[1]], [a[0], ry, a[1]], [nx * 0.4, 0.9, nz * 0.4], L.corr, C(0xe9eef5), [0, 0, u, 0, u, v, 0, v]); Bw.quad([e0[0], ye - 0.18, e0[1]], [e1[0], ye - 0.18, e1[1]], [e1[0], ye, e1[1]], [e0[0], ye, e0[1]], [nx, 0, nz], L.plain, rc, [0, 0, 1, 0, 1, 1, 0, 1]); Bw.quad([e0[0], ye - 0.18, e0[1]], [e1[0], ye - 0.18, e1[1]], [I.pt[j][0], ye - 0.18, I.pt[j][1]], [I.pt[i][0], ye - 0.18, I.pt[i][1]], [0, -1, 0], L.plain, rc, [0, 0, 1, 0, 1, 1, 0, 1]); } }
      const cont = [], holes = [], all = [], nn = oo.length / 2; for (let i = 0; i < nn; i++) { const v = new THREE.Vector2(oo[i * 2], oo[i * 2 + 1]); cont.push(v); all.push(v); } for (const h of b.holes) { const hh = []; for (let i = 0; i < h.length / 2; i++) { const v = new THREE.Vector2(h[i * 2], h[i * 2 + 1]); hh.push(v); all.push(v); } holes.push(hh); }
      let tr = []; try { tr = THREE.ShapeUtils.triangulateShape(cont, holes); } catch (e) {} for (const f of tr) { const [A, B2, Cc] = f.map(q => all[q]); T3([A.x, ry, A.y], [B2.x, ry, B2.y], [Cc.x, ry, Cc.y], [0, 1, 0], L.snow, SN); } }
    // ---- things on the roof
    const nrm = (a, d) => { const l = Math.hypot(a, d) || 1; return [a / l, 0, d / l]; };
    const box = (x, y0, z, sx, h, sz, yaw, lay, col, snow = 1) => { const c = Math.cos(yaw), sn = Math.sin(yaw), Q = [[-sx, -sz], [sx, -sz], [sx, sz], [-sx, sz]].map(([a, d]) => [x + (a * c + d * sn) / 2, z + (-a * sn + d * c) / 2]), k = TS[lay]; for (let i = 0; i < 4; i++) { const a = Q[i], d = Q[(i + 1) % 4], ln = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1; Bw.quad([a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y0 + h, d[1]], [a[0], y0 + h, a[1]], nrm((a[0] + d[0]) / 2 - x, (a[1] + d[1]) / 2 - z), lay, col, [0, 0, ln / k, 0, ln / k, h / k, 0, h / k]); } Bw.quad([Q[0][0], y0 + h, Q[0][1]], [Q[1][0], y0 + h, Q[1][1]], [Q[2][0], y0 + h, Q[2][1]], [Q[3][0], y0 + h, Q[3][1]], [0, 1, 0], snow ? L.snow : lay, snow ? SN : col, [0, 0, 1, 0, 1, 1, 0, 1]); };
    let cxm = 0, czm = 0; for (let i = 0; i < n; i++) { cxm += o[i * 2] / n; czm += o[i * 2 + 1] / n; } let li = 0, ll = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = Math.hypot(o[j * 2] - o[i * 2], o[j * 2 + 1] - o[i * 2 + 1]); if (q > ll) { ll = q; li = i; } } const lj = (li + 1) % n, yaw = Math.atan2(o[lj * 2] - o[li * 2], o[lj * 2 + 1] - o[li * 2 + 1]);
    if (ridge && s.chim !== 0) { const k = Math.max(1, Math.round(ll / 17)), cs = s.chim === 2 ? 0.6 : 1; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, sd = (i % 2 ? 1 : -1) * 1.6, x = ridge.m0[0] + (ridge.m1[0] - ridge.m0[0]) * t + ridge.cx * sd, z = ridge.m0[2] + (ridge.m1[2] - ridge.m0[2]) * t + ridge.cz * sd; box(x, ridge.yr - 1.3, z, 0.75 * cs, cs < 1 ? 1.9 : 2.3, 1.3 * cs * cs, yaw, L.red, WHT); if (hi && i % 2) box(x + 1.8, ridge.yr - 0.6, z, 0.05, 3.4, 0.05, yaw, L.plain, DARK, 0); } }
    else if (H.rk === 'skirt') { const k = Math.max(2, Math.round(ll / 14)); for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, ex = o[lj * 2] - o[li * 2], ez = o[lj * 2 + 1] - o[li * 2 + 1], x = o[li * 2] + ex * t - ez / ll * 5, z = o[li * 2 + 1] + ez * t + ex / ll * 5; if (pip(o, x, z)) box(x, ry - 0.8, z, 0.75, 2.2, 1.3, yaw, L.red, WHT); } }
    else if (!ridge && s.roofx !== 0 && ll > 9) { const cnt = Math.min(9, 2 + (ll / 14 | 0)); for (let i = 0, g = 0; i < cnt && g < 60; g++) { const i0 = r() * n | 0, t = r() * 0.8, x = cxm + (o[i0 * 2] - cxm) * t, z = czm + (o[i0 * 2 + 1] - czm) * t; if (![[2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]].every(([a, d]) => pip(o, x + a, z + d))) continue; if (i < (nf > 8 ? 2 : 1)) box(x, ry, z, 3.6, nf > 8 ? 2.9 : 1.2, 3, yaw, cols[0].l, cols[0].c); else if (i % 3) box(x, ry, z, 0.8, 1.2, 1.4, yaw, L.brick, C(0xb8aea2)); else if (hi) { box(x, ry, z, 0.06, 4.2, 0.06, yaw, L.plain, DARK, 0); box(x, ry + 3.6, z, 1.4, 0.04, 0.04, yaw, L.plain, DARK, 0); } i++; }
      if (s.spire) for (const t of [0.3, 0.72]) { const x = o[li * 2] + (o[lj * 2] - o[li * 2]) * t + (cxm - o[li * 2] - (o[lj * 2] - o[li * 2]) * 0.5) * 0.25, z = o[li * 2 + 1] + (o[lj * 2 + 1] - o[li * 2 + 1]) * t + (czm - o[li * 2 + 1] - (o[lj * 2 + 1] - o[li * 2 + 1]) * 0.5) * 0.25; box(x, top - 0.4, z, 9, 2.6, 1.2, yaw + Math.PI / 2, cols[0].l, cols[0].c); box(x, top + 2.2, z, 3, 1.4, 1, yaw + Math.PI / 2, cols[0].l, cols[0].c); box(x, top + 3.6, z, 0.14, 4.5, 0.14, yaw, L.plain, DARK, 0); } }
    if (s.canopy) { const w = H.walls.filter(q => q.f === 's').sort((a, d) => d.l - a.l)[0]; if (w) { const x = w.mx + w.nx * 2.2, z = w.mz + w.nz * 2.2, ya = Math.atan2(w.nx, w.nz); box(x, 3.5, z, Math.min(18, w.l * 0.5), 0.55, 4.4, ya, L.corr, C(0xb9b7b0)); for (const e of [-0.36, 0.36]) box(x - w.tx * w.l * 0.5 * e + w.nx * 1.5, 0, z - w.tz * w.l * 0.5 * e + w.nz * 1.5, 0.45, 3.5, 0.45, ya, L.plain, C(0xdad8d0), 0); box(x, 0, z, Math.min(18, w.l * 0.5), 0.45, 4.6, ya, L.granite, GREY); } }
  }
  // ---------------------------------------------------------------- descriptions. c: wall [layer, colour]; st / yd / en: bays of the street, yard and end walls
  const BRK = { st: 'aMkaOka', yd: 'Aksk Ma', en: 'k==k', fh: 2.9, ac: 0.12, pipe: 0x6f665c, roof: 'hip', rc: 0x7a4a3c, rise: 0.2, par: 0.35, cor: [0xd8d2c4, 0.3, 0.45], old: 1, plinth: 0x8a8378, dep: 0.16 };
  const BAR = { st: 'ooAo', yd: 'oos oo', en: '=o=o=', fh: 3.2, gh: 3.5, roof: 'gable', rise: 0.3, par: 0.25, rc: 0x7c7e80, plinth: 0x7d776c, dep: 0.16, old: 1, wt: null, bf: 9, chim: 1 };
  const PAN = { st: 'aGaaMa', yd: 'aMasMa', en: 'k=k', fh: 2.8, c: [['panel', 0xc9c5ba]], ac: 0.1, plinth: 0x8a8883, par: 0.8 };
  const T9 = ['aGaGa', 'aFaGa', 'aGVGa', 'AGaQa'];
  const DK9 = { ...PAN, nf: 9, fh: 3, c: [['tile', 0xe6e4de], ['panel', 0xb9b6ae]], fc: { y: 1, e: 1 }, st: 'aMaaMa', yd: 'aMasMa', shop: 1, fas: [0x3f9d46, 0xd9d7d0, 0xb23a34], dk: 1 }, DK5 = { ...PAN, nf: 5, fh: 3, c: [['panel', 0xc3bfb4]], dk: 1 };   // far view of the houses that have their own Blender model
  // series common in the district (names are only for this file)
  const HI = { fh: 3, gh: 3.2, par: 1.2 }, RB = { ...HI, c: [['red', 0xf0c2ae], ['brick', 0xdcc79a]], pl: 'brick', pc: [0xb0614a, 0xdcc79a] }, P5 = { ...PAN, nf: 5, st: 'aMaakM', yd: 'aMsaMa', en: '=k=', roof: 'hip', rise: 0.16, rc: 0x8a8d90, par: 0.3, bf: 1, ac: 0.12, old: 1, pipe: 0x7d7a74 },
    SL9 = { ...PAN, nf: 9, c: [['sil', 0xb9b4a8], ['red', 0xe0b8a4]], st: 'G1G1kaa', yd: 'G1s1aG1a', en: '=k=', pl: 'brick', pc: [0xb8b2a6, 0xa85c46], par: 1 }, P9 = { ...PAN, nf: 9, st: 'aMaaMa', yd: 'aMsaMa', en: '=k=' }, SHOPS = [0x2c6e49, 0xd9b83a, 0xb23a34, 0x2b4a86, 0xe6e4de, 0x33363b, 0xc7772e];
  const p9m = x => ({ ...P9, c: [['panel', 0xd8d5cc], ['panel', 0x7f3d38]], st: 'a1Ma1aM', yd: 'a1Ms1aM', plinth: 0x7f3d38, ...x });
  const p9 = (c, x) => ({ ...P9, c: [['panel', c]], ...x }), t9 = c => ({ ...PAN, nf: 9, c: [['sil', c]], st: 'aMMa', yd: 'aMsa', en: 'kMk' }), b5 = (c, x) => ({ ...BRK, nf: 5, c: [['sil', c]], ...x }), br5 = (c, x) => ({ ...BRK, nf: 5, c: [['brick', c]], ...x }), q5 = (c, l = 'pan2') => ({ ...P5, c: [[l, c]] });
  const st7 = (c, x) => ({ nf: 7, fh: 3.1, gh: 4.4, c: [['plain', c]], base: ['stone', c, 1], st: 'aaVaa', yd: 'aaMs', en: 'aa', pc: [c], pv: 1, slab: c, trim: 1, cor: [c, 0.8, 0.7], belt: [[2, c, 0.35, 0.2], [6, c, 0.35, 0.2]], shop: 1, fas: [0xb8342e, c, c, 0x2f7a4c], roof: 'hip', rise: 0.1, rc: 0x5a7a66, par: 0.7, ac: 0.08, ...x });
  const KUP = { nf: 4, fh: 3.3, gh: 3.8, c: [['red', 0xdba08e]], base: ['stone', 0xa09a92, 1], st: 'W', yd: 'Wa', en: 'W', roof: 'hip', rise: 0.3, rc: 0x3f7a64, par: 0.3, chim: 0, ac: 0.1, cor: [0xb0705e, 0.4, 0.3], canc: 0x3f7a64 }, DG = { nf: 5, fh: 3.3, c: [['tile', 0x3f4247]], base: ['granite', 0x6a5a52, 1], st: 'FFFF', yd: 'FFFF', en: 'F', shop: 1, fas: [0x33363b], par: 0.8 };
  const SPEC = {
    // ---- left bank: Karl Marx Square, Studencheskaya, NSTU, Shakespeare st. 9B (floors: OpenStreetMap; colours by photographs)
    60072: { ...br5(0xb08e76), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['МегаФон', 'МТС', 'Горящие туры'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60089: { ...br5(0xb5977c), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Аптека', 'Оптика'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60323: { ...br5(0xad8d78), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Продукты'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60336: { ...br5(0xb39880), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60331: { ...br5(0xb0927a), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Цветы', 'Банк'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60308: { ...br5(0xaf8f78), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Обувь', 'Аптека'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60324: { ...br5(0xb59a82), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Продукты'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60309: { ...br5(0xb0927a), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Кафе', 'Оптика'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60312: { ...br5(0xb5977e), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Аптека', 'Хлеб'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60287: { ...br5(0xb39880), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Книги', 'Салон'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60325: { ...br5(0xb39880), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60310: { ...br5(0xb0927a), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Банк', 'Одежда'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60317: { ...br5(0xb59a82), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Аптека', 'Цветы'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60286: { ...br5(0xb0927a), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Кофе', 'Подарки'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60268: { ...br5(0xb39880), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Продукты'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60278: { ...br5(0xb5977e), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60282: { ...br5(0xb0927a), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60316: { ...br5(0xb59a82), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60468: { ...br5(0xa99480), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Вкусно и точка', 'Аптека'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60539: { ...br5(0xb0a08c), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Банк', 'Цветы'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60543: { ...br5(0xad9a86), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60533: { ...br5(0xb0a08c), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60463: { ...br5(0xb59a82), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Кафе'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60467: { ...br5(0xd8b45e), gh: 3.8, shop: 0, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60471: { ...br5(0xb09a84), gh: 3.8, shop: 1, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: ['Аптека'], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60547: { ...br5(0xb39880), gh: 3.8, shop: 0, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60544: { ...br5(0xb59a82), gh: 3.8, shop: 0, fas: [0x2f7a4c, 0xd9d6cc, 0x3a3d42, 0xb8342e], signs: [], cor: [0xe8e4d8, 0.6, 0.5], chim: 1, rc: 0x6f7478, rise: 0.22 },
    60465: { nf: 5, fh: 3.5, gh: 3.9, c: [['stone', 0xbcae98]], base: ['stone', 0x7d756c, 1], st: 'aaaA', yd: 'aas', en: 'aaA', cor: [0xb0a38e, 0.8, 0.6], trim: 1, belt: [[1, 0xa89b86, 0.3, 0.15]], roof: 'hip', rise: 0.12, rc: 0x5f6468, par: 0.4, pipe: 0x5a5048, plinth: 0x7d4a40, shop: 1, fas: [0xc98a4a, 0x2b2d31], signs: ['Вилка Ложка'] },
    60267: { ...br5(0xb0806a), roof: 'hip', rc: 0x7a5a4c, cor: [0xe3ddcf, 0.5, 0.4] },
    60466: { ...br5(0xb39880), st: 'aaaa', yd: 'aas', en: '=a=', cor: [0xe8e4d8, 0.6, 0.5], rc: 0x6f7478 },
    60440: { ...br5(0xad8f78), nf: 4, st: 'aaaa', yd: 'aas', cor: [0xe8e4d8, 0.6, 0.5], rc: 0x6f7478 },
    60454: { ...br5(0xb5816a), st: 'aaaa', yd: 'aas', en: 'kaa', rc: 0x7a5a4c },
    60270: { ...HI, nf: 9, c: [['sil', 0xd9d8d2]], st: 'aaaO', yd: 'aas', en: 'k=k', old: 1 },
    60453: { ...HI, nf: 9, c: [['sil', 0xdcdbd6]], st: 'aaaa', yd: 'aas', en: '=O=', old: 1 },
    60451: { ...HI, nf: 9, c: [['sil', 0xd5d3cb]], st: 'aGaa', yd: 'aGs', en: 'k=k', old: 1 },
    60472: { ...br5(0xb59a82), gh: 3.8, shop: 1, fas: [0xe8a72c, 0x2f8a4c, 0xd9d6cc], signs: ['Цветы','Аптека'], cor: [0xe8e4d8, 0.6, 0.5], rc: 0x6f7478 },
    60474: { nf: 5, fh: 3.6, gh: 4, c: [['tile', 0xc2ad9c]], st: 'WW', yd: 'WWs', en: 'W', par: 1, cor: [0xe4e0d6, 0.5, 0.5], canopy: 1, base: ['stone', 0x8f7f74, 1] },
    60475: { ...br5(0xb08672), st: 'aaaa', yd: 'aas', rc: 0x7a5a4c },
    60473: { ...HI, nf: 9, c: [['tile', 0xe6e6e2], ['tile', 0xb5402f]], st: 'aa1Gaa', yd: 'aGsa', en: '=1a=', shop: 1, fas: [0xb8342e] },
    60536: { nf: 3, fh: 3.8, c: [['plain', 0xdccfae]], st: 'W', yd: 'Wa', en: 'W', trim: 1, cor: [0xf0ece0, 0.7, 0.6], roof: 'hip', rise: 0.2, rc: 0x6f7478 },
    60255: { nf: 6, fh: 3.6, gh: 4, c: [['tile', 0xd6d4cc], ['tile', 0x9a4a3c]], st: 'BB1', yd: 'BBs', en: '=1=', par: 1, canopy: 1, base: ['granite', 0x6a5a52, 1], pl: 'tile' },
    60204: { nf: 6, fh: 3.6, c: [['sil', 0xc9c2b2], ['red', 0xb0705e]], st: 'WW', yd: 'WWs', en: '=1=', par: 1, canopy: 1, old: 1 },
    60195: { nf: 3, fh: 3.8, c: [['sil', 0xbfb8a2], ['red', 0xb0705e]], st: 'BB', yd: 'WWs', en: '=1=', par: 0.8, old: 1 },
    60263: { nf: 11, fh: 3.4, gh: 4, c: [['panel', 0xdad9d4], ['tile', 0x8f4a3e]], st: 'BB', yd: 'BBs', en: '=1=', par: 1.4, base: ['tile', 0x7a4238, 1] },
    60199: { nf: 2, fh: 3.8, c: [['sil', 0xc4bda8]], st: 'BB', yd: 'Ws', en: '=a', par: 0.7, old: 1 },
    60249: { nf: 3, fh: 3.7, c: [['sil', 0xbfb8a2], ['red', 0xb0705e]], st: 'WW', yd: 'WWs', en: '=1=', par: 0.8, old: 1 },
    60250: { nf: 3, fh: 3.7, c: [['sil', 0xbfb8a2], ['red', 0xb0705e]], st: 'WW', yd: 'WWs', en: '=1=', par: 0.8, old: 1, canopy: 1 },
    60534: { ...HI, nf: 7, c: [['plain', 0xe2e8ea]], base: ['plain', 0x5b7f9c, 2], st: 'aaGR', yd: 'aGs', en: 'aa', pc: [0xe2e8ea], par: 1.6 },
    60535: { ...HI, nf: 7, c: [['plain', 0xe2e8ea]], base: ['plain', 0x5b7f9c, 2], st: 'aaGR', yd: 'aGs', en: 'aa', pc: [0xe2e8ea], par: 1.6 },
    60113: { nf: 14, fh: 3.4, gh: 4.4, c: [['tile', 0xeceeef], ['tile', 0x4d7fae]], st: 'BB1', yd: 'BBs', en: 'B1B', base: ['tile', 0x4a5a6a, 1], par: 1.6, shop: 1, fas: [0x2b4a86] },
    60117: { nf: 6, fh: 3.1, c: [['panel', 0xb9bcbe]], st: 'TT', yd: 'TT', en: 'T', par: 1, roofx: 0 },
    60055: { nf: 4, fh: 4.2, gh: 4.6, c: [['tile', 0xd2d6d9], ['tile', 0xc2482f], ['tile', 0xe0b53c]], base: ['tile', 0x4a4d52, 1], st: 'FF==1==', yd: '==s==', en: '=F=', par: 1.2, shop: 1, fas: [0xc2482f, 0x2f8a6a, 0xe0b53c], signs: ['Калейдоскоп', 'Мебель', 'Посуда'] },
    59966: { nf: 6, fh: 3.6, gh: 4.6, c: [['tile', 0xe6dcc4], ['tile', 0xb98a5a]], base: ['granite', 0x6a5a52, 1], st: 'FFa1a', yd: 'aas=', en: 'FF', par: 1.6, shop: 1, fas: [0x8a2f3c, 0x2b2d31, 0xd9b83a], signs: ['Версаль', 'Л Этуаль', 'Кофе'], cor: [0xf0ece0, 0.7, 0.6] },
    59970: { nf: 6, fh: 3.1, c: [['tile', 0xdcd2ba]], st: 'TT', yd: 'TT', en: 'T', par: 1, roofx: 0 },
    60340: { nf: 6, fh: 3.3, c: [['brick', 0xb58a70]], st: 'TT', yd: 'TT', en: 'T', par: 0.3 },
    33576: { ...BAR, nf: 2, c: [['old', 0xd9c79c]], roof: 'hip', rise: 0.3, rc: 0x84898c, st: 'oooo', yd: 'oos oo', en: 'oo', plinth: 0x8a8378 },
    30953: { ...BAR, nf: 2, c: [['old', 0xd2bd92]], roof: 'hip', rise: 0.3, rc: 0x84898c, st: 'oooo', yd: 'oos oo', en: 'oo', plinth: 0x8a8378 },
    66819: { nf: 9, fh: 3.1, c: [['panel', 0xe4e4e0]], base: ['tile', 0xb5806a, 1], st: 'k-k-', yd: 'k-k-', en: 'k==k', par: 1.6 },
    66820: { nf: 11, fh: 3.1, c: [['tile', 0x74483e]], st: '=', yd: '=', en: '=', par: 2, roofx: 0, door: 0 },
    66821: { nf: 8, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66822: { nf: 7, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66823: { nf: 6, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66824: { nf: 5, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66832: { nf: 4, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66833: { nf: 3, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    66834: { nf: 2, fh: 3.1, c: [['panel', 0xe4e4e0]], st: 'BBB', yd: 'BBB', en: 'BB', par: 1.1, cor: [0xeeeeea, 0.7, 0.8], roofx: 0, door: 0 },
    // ---- left bank end
    13000: { ...HI, nf: 24, c: [['plain', 0xeceeed], ['tile', 0x2f8f8a], ['plain', 0xd8cdb8]], st: 'aF1a2F', yd: 'aF1s2a', en: 'aF1', base: ['stone', 0xa8937a, 4] },
    13292: { ...HI, nf: 17, c: [['tile', 0xcfcdc4], ['tile', 0x4a6a5c]], st: 'a1FaF1', yd: 'a1Fsa', en: '=F1', base: ['tile', 0x3f5a4c, 1] },
    13522: { ...HI, nf: 25, c: [['tile', 0xcfcdc4], ['tile', 0x4a6a5c]], st: 'a1FaF1', yd: 'a1Fsa', en: '=F1' },
    14775: { nf: 5, fh: 3.2, gh: 3.8, c: [['tile', 0xe4e2da], ['tile', 0x4a2e2e]], st: 'WW1', yd: 'WW1', en: 'W', base: ['tile', 0x5a3a34, 1], shop: 1, fas: [0x3a4650, 0x2f8a6a], par: 0.8 },
    14782: { ...SL9, c: [['sil', 0xc6c4bc], ['red', 0xd08468]], st: 'aaAk1', yd: 'aG1s1aG', shop: 1, gh: 3.6, fas: [0x3a6ab0, 0xe6e4de] },
    14818: { ...RB, nf: 5, c: [['red', 0xd8907a], ['plain', 0xe6e2d8]], st: 'AGa1G', yd: 'AGsa1', pc: [0xe6e2d8] },
    14805: { ...BRK, nf: 4, fh: 3.3, c: [['plain', 0xdc8c5c]], trim: 1 },
    14293: { nf: 3, fh: 3.4, c: [['sil', 0xe2ddd0], ['red', 0xc67a5e]], st: 'W=1W', yd: 'W=1W', en: '=', canopy: 1, par: 0.8 },
    14287: { ...BRK, nf: 4, fh: 3.2, c: [['brick', 0xe2d3bc]], st: 'aaaa', yd: 'aaas' },
    14279: p9(0xc9cacd, { nf: 10, c: [['panel', 0xc9cacd], ['panel', 0xbfa8a4]], st: 'aaMa1aM' }),
    14335: p9(0xbdbcba, { nf: 10 }),
    14105: { ...RB, nf: 10, c: [['red', 0xdd8a66], ['brick', 0xe6b070]], st: 'aGa1Ga', yd: 'aGsa1', en: 'k1k=', pc: [0xe6b070] },
    4752: { ...RB, c: [['brick', 0xd9a68a], ['brick', 0xc98f74]], nf: 9, st: 'aaGk1G', yd: 'aGsaG1', pc: [0xc98f74] },
    4730: { nf: 1, fh: 4.2, c: [['brick', 0xd99a6c]], st: 'aa=', yd: 'aa=', en: '=', roof: 'hip', rise: 0.35, rc: 0x9a2f3c, par: 0.2, door: 0, chim: 0 },
    14840: { ...RB, nf: 19, c: [['red', 0xdf8262], ['brick', 0xe6b67e]], st: 'aQaQ1', yd: 'aQsQ1', en: '=1=', pc: [0xe6b67e] },
    14836: { ...RB, nf: 22, c: [['red', 0xdf8262], ['brick', 0xe6b67e]], st: 'aQaQ1', yd: 'aQsQ1', en: '=1=', pc: [0xe6b67e] },
    14275: p9(0xc0bdb5, { plinth: 0x8a4a44 }),
    14246: st7(0xeeece6, { nf: 4, base: ['plain', 0xb8503c, 1], shop: 0, st: 'aaMaa', pv: 0 }),
    14227: p9(0xd6d3c8, { st: 'aaGGaa', yd: 'aasGGa', plinth: 0x8a3a34, pc: [0xa8a69c] }),
    5604: { ...RB, nf: 8, c: [['brick', 0xe0a86e], ['red', 0xc05a48]], st: 'aa1Ga1', yd: 'aGsa1', base: ['stone', 0xb5b0a4, 1] },
    3498: { ...RB, nf: 12, c: [['brick', 0xd6a27e]], st: 'aGG', yd: 'aGsa', en: 'aka', pc: [0xeceae4], pl: 'siding', shop: 1, fas: [0xe0a070, 0xe6e4de], signs: ['МАРИЯ-РА'] },
    3504: p9(0xdcdddb, { nf: 10 }),
    3505: b5(0xcec5b4),
    3508: b5(0xc6b8a4),
    3529: b5(0xd2cabb, { shop: 1, gh: 3.4, fas: [0xb8b2a4, 0x2f7a5a, 0xb8b2a4] }),
    3528: st7(0xdcbb7c, { nf: 5, base: ['plain', 0xcf8f7c, 2], shop: 0, st: 'aaMa', pv: 0 }),
    3537: br5(0xb99b86),
    4922: { ...P5, c: [['pan2', 0xc9d2b0]] },
    4917: { ...P5, c: [['panel', 0xd4d6c4], ['panel', 0x7c9a66]], st: 'aM1aa1M', yd: 'aM1s1aM', plinth: 0xb08878 },
    5020: { ...SL9, nf: 11, c: [['sil', 0xd2c4ac], ['red', 0xc88a72]], base: ['tile', 0xa58a80, 4], st: 'GaaG', yd: 'Gasa', en: 'k=' },
    5091: p9m(),
    14917: p9m({ c: [['panel', 0xb9b3a8], ['panel', 0x7e4a40]] }),
    16855: b5(0xa8a092),
    16858: b5(0xaaa294, { nf: 4 }),
    16975: b5(0xbbac8c),
    16972: { ...BRK, nf: 4, c: [['old', 0xb9b19c]], shop: 0 },
    16963: { ...SL9, nf: 10, c: [['sil', 0xcfcdc5], ['red', 0xb8654c]], st: 'G1AAG1', yd: 'G1asG1', en: 'aG1', plinth: 0x4a2028, pc: [0xb8654c], pl: 'red' },
    5622: { ...RB, nf: 16, c: [['sil', 0xdedbd0], ['red', 0xcf6c52]], st: 'aaG1a1', yd: 'aG1sa', en: 'aa', base: ['red', 0xcf6c52, 3], pc: [0xcf6c52], pl: 'red' },
    5486: st7(0x6e675f, { nf: 6, c: [['stone', 0x6e675f]], base: ['stone', 0x57524c, 1], st: 'aaMaa', pv: 0, fas: [0x3a3632, 0x6e675f], signs: ['585 Золотой', 'Аптека'] }),
    4959: st7(0xa39170, { nf: 5, c: [['stone', 0xa39170]], base: ['stone', 0x8f8a80, 1], shop: 0, st: 'aMaa', pv: 0, gh: 3.4 }),
    4993: st7(0x9a8b76, { nf: 6, c: [['stone', 0x9a8b76]], st: 'aaMa', pv: 0 }),
    4982: { ...BRK, nf: 5, fh: 3.1, c: [['plain', 0xe6cfa8]], st: 'aaMa', pc: [0x9a2a30], old: 0 },
    4981: { ...BRK, nf: 5, fh: 3.1, c: [['plain', 0xe9d2aa]], st: 'aaMa', pc: [0x9a2a30], old: 0 },
    4992: { ...BRK, nf: 5, c: [['plain', 0x5cbf98]], shop: 1, gh: 3.4, fas: [0xb8342e, 0x5cbf98, 0xe6e4de], old: 0 },
    4989: { ...BRK, nf: 4, fh: 3.2, c: [['plain', 0xe6ca92]], st: 'aaka', old: 0 },
    5026: { ...BRK, nf: 5, c: [['plain', 0x62bd90]], old: 0 },
    5021: br5(0x9a8b80, { shop: 1, gh: 3.4, fas: [0x8a2f44], signs: ['Продукты'] }),
    5033: { ...RB, nf: 10, c: [['red', 0xc97f70], ['brick', 0xdca07c]], st: 'aGaG', yd: 'aGsG', en: 'a=a', pc: [0xdca07c], shop: 1, fas: [0xc97f70, 0x2f9a4a], signs: ['Аптека'] },
    5044: t9(0xc8c1a8),
    5075: p9(0xc9c9c7, { nf: 12, st: 'aGa' }),
    5111: p9(0xd8d9d7, { nf: 16, st: 'aaGa' }),
    5093: p9m(),
    14926: p9m(),
    14938: p9m({ shop: 0 }),
    16927: b5(0xd5cebf),
    5567: { ...HI, nf: 13, c: [['tile', 0xcdbba4]], st: 'aFFF', yd: 'aFsF', en: 'aF', base: ['tile', 0xb8a890, 1] },
    5548: { ...HI, nf: 24, c: [['tile', 0xeceae4], ['tile', 0x6a5a50]], st: 'aF1a1F', yd: 'aF1s', en: 'aF1', base: ['tile', 0x5a4a42, 3] },
    5547: { ...HI, nf: 9, c: [['tile', 0xdedcc6], ['tile', 0x5f927c]], st: 'aF1a1Q', yd: 'aF1s', en: 'aa1', base: ['tile', 0xb0603f, 3] },
    5550: { ...t9(0xcdcac1), shop: 1, gh: 3.6, fas: [0x3a3d40, 0xe08a3a] },
    5471: st7(0xb9a07a, { nf: 5, c: [['stone', 0xb9a07a]], shop: 0, st: 'aaMa', pv: 0, gh: 3.4 }),
    5475: { ...SL9, c: [['sil', 0xdcd6c6]], st: 'aMaaM', yd: 'aMsa', pc: [0xb8b0a0], shop: 1, gh: 3.6, fas: [0x3f444a], signs: ['СУЭР'] },
    5474: { ...HI, nf: 9, gh: 4.4, c: [['tile', 0xded9be]], base: ['tile', 0xa65c40, 1], st: 'WWR', yd: 'WWs', en: 'W', shop: 1, fas: [0xa65c40, 0xc4282c], signs: ['Бизнес центр', 'МТС'], pc: [0xded9be] },
    5482: t9(0xb8b2a6),
    4942: { ...t9(0xd2c4a8), st: 'aMaG', pc: [0x8a6a50], shop: 1, gh: 3.8, fas: [0x3fa04a, 0xe6e4de] },
    5157: { nf: 5, fh: 3.6, gh: 4.2, c: [['tile', 0xa9afb5], ['tile', 0xc4c8cc]], st: 'FFB1BFFF', yd: 'BB=', en: 'B', shop: 1, fas: [0xd8a030, 0x2b4a86, 0xc4302c, 0x2f8a4a], signs: ['FIX PRICE', 'Аптека'], par: 1.2 },
    5161: { nf: 5, fh: 3.6, gh: 4.2, c: [['tile', 0xa9afb5], ['tile', 0xc4c8cc]], st: 'FFB1BFFF', yd: 'BB=', en: 'B', shop: 1, fas: [0xd8a030, 0x2b4a86, 0xc4302c, 0x3a3d40], signs: ['Абсолют Банк'], par: 1.2 },
    15284: p9(0xdededb, { plinth: 0x8a4a3e }),
    17628: { ...RB, nf: 9, c: [['red', 0xd98a76], ['brick', 0xe0bf82]], st: 'k1QkOF1', yd: 'aGsO1', en: 'k1a=', pc: [0x5a4a44, 0xc07060], shop: 1, fas: [0xc07060], signs: ['OZON'], wt: 0x5a504c },
    17614: { ...SL9, c: [['sil', 0xc4c2ba], ['red', 0x9c6050]], st: 'aG1a', yd: 'aG1s', en: 'k=' },
    17624: { nf: 4, fh: 3.6, c: [['brick', 0xc4a27c]], base: ['tile', 0xe2d3b4, 1], st: 'W', yd: 'Ws', en: 'W', ac: 0.25, roof: 'hip', rise: 0.15, par: 0.4, pipe: 0x6a5a50 },
    17503: { ...BAR, nf: 3, c: [['old', 0xd2b88e]], roof: 'hip', rise: 0.2, trim: 1 },
    5674: { ...RB, nf: 9, c: [['red', 0xc4705c], ['sil', 0xcac6bc]], st: 'kk1a1a1k', yd: 'aG1sa', en: 'aa', pc: [0xc4705c], base: ['red', 0xb8604e, 2] },
    5683: { ...HI, nf: 14, gh: 5, c: [['tile', 0xc9cbca], ['tile', 0x8a9098]], st: 'FFFF', yd: 'aFFa', en: 'FF', signs: ['СБЕР'], shop: 1, fas: [0xb9b6ae, 0x2f9a4a], par: 1.5 },
    5694: { ...HI, nf: 27, c: [['tile', 0xe6e3d6], ['tile', 0x2b2f33]], st: '=F=F', yd: 'aFsa', en: '=F', base: ['tile', 0x2b2f33, 1], shop: 1, fas: [0x2b2d31], signs: ['Ориоке'], par: 1.5 },
    5691: { nf: 5, fh: 3.8, c: [['tile', 0xdedccc]], st: 'F=F', yd: '=B', en: '=B', base: ['tile', 0x2b2f33, 1], par: 1 },
    5714: { ...HI, nf: 11, gh: 4.4, c: [['brick', 0x8c8680], ['brick', 0xd8b088]], st: 'aaa1O', yd: 'a1Fsa', en: 'F1O', base: ['brick', 0xd8b088, 1], pc: [0x8c8680] },
    5713: { ...HI, nf: 27, c: [['tile', 0x8f9aa6], ['tile', 0xd8dadc]], st: 'FFFF', yd: 'O1O1', en: 'FF', pc: [0xd8dadc], base: ['granite', 0x6a645e, 2] },
    5706: { ...HI, nf: 10, c: [['plain', 0xeae2dc]], st: 'aGa', yd: 'aGsa', en: 'a', pc: [0xeae2dc], base: ['tile', 0xb8a29a, 3] },
    5710: st7(0xeae6de, { nf: 5, c: [['plain', 0xc9685c]], base: ['plain', 0xe6e2d8, 1], trim: 1, shop: 0, st: 'aa', pv: 0, cor: [0xeeeae2, 0.8, 0.8], belt: [[2, 0xeeeae2, 0.5, 0.2]] }),
    5701: { ...t9(0xc2ae92), st: 'aaGaa', shop: 1, gh: 3.8, fas: [0xb8908a] },
    5435: b5(0xc4aa84, { shop: 1, gh: 3.4, fas: [0x3fae4a, 0x8a8578, 0x6a5a50], signs: ['FIX PRICE'] }),
    5413: { ...RB, nf: 7, c: [['red', 0xe09c80]], st: 'a', yd: 'aGs', en: 'a', shop: 2, gh: 3.6, fas: [0x23262a], signs: ['Brain Beauty'], bf: 2, roof: 'hip', rise: 0.12 },
    5461: { ...t9(0xcabfa8), st: 'aaMaMG', yd: 'aMsa', pc: [0xc8beb0], shop: 1, gh: 3.6, fas: [0x2f6a4a, 0x3a3d40, 0xe6e4de] },
    5306: { ...HI, nf: 25, c: [['tile', 0xe0ded4], ['tile', 0xaeb6a4]], st: '=1O=1', yd: 'aGsO', en: '=1O', pc: [0xb89a98], base: ['granite', 0x3a3c3e, 1] },
    5304: { ...SL9, c: [['sil', 0xcbbf9e]], st: 'akMaG', yd: 'aMsa', pc: [0xb0a68e] },
    5176: { ...HI, nf: 9, gh: 4, c: [['tile', 0x4f8f86], ['tile', 0x2f78c0]], st: 'BBB=1', yd: 'BB', en: 'B=1', shop: 1, fas: [0xe6e8ea, 0x3fa04a, 0xc4302c], signs: ['Белая аптека', 'Стоматология'], ct: 1 },
    5197: p9(0xd6cfba),
    15326: p9(0xcfd2cb, { nf: 12, shop: 1, gh: 3.6, fas: [0x2f7a4c, 0xe6e4de] }),
    15327: { ...HI, nf: 22, c: [['plain', 0xf0f1f0], ['tile', 0x3a4650], ['tile', 0xa4c639]], st: 'a1a1Ga2', yd: 'a1Gsa', en: 'aa1a2', base: ['tile', 0x3a4650, 2], pc: [0x3a4650] },
    15331: { ...HI, nf: 25, c: [['brick', 0xe2d6c0], ['tile', 0x5a4a40]], st: 'aF1a1F', yd: 'aF1s', en: 'aF1', base: ['tile', 0x33302e, 1] },
    15254: { ...HI, nf: 25, c: [['brick', 0xc8ad80], ['tile', 0x5c4c42]], st: 'aG1a1a', yd: 'aG1sa', en: 'a1a', pc: [0x5c4c42] },
    15212: p9m(),
    17608: p9(0xdfe1e2),
    17564: { ...BRK, nf: 6, c: [['brick', 0xc08a78], ['sil', 0xd6d4cc]], st: 'G1G1kka', yd: 'aG1sa', pc: [0xdcdad2], roof: 'flat', par: 0.6 },
    17559: b5(0xa8a298, { base: ['plain', 0x9ac4b8, 1] }),
    17517: b5(0xb4a68a, { base: ['plain', 0xd6b886, 2] }),
    17535: st7(0xd2caa0, { nf: 5, shop: 0, st: 'aaaa', pv: 0, base: ['stone', 0xc9c096, 1] }),
    17527: { ...RB, nf: 9, c: [['red', 0xc4705e], ['brick', 0xdca066]], st: 'kGk1G1', yd: 'aGsa1', en: 'k=', base: ['tile', 0x5d5b5b, 3], pc: [0xb8604e, 0xdca066] },
    19510: { ...RB, nf: 17, c: [['red', 0xd47052], ['brick', 0xe0a45e]], st: 'aF1a', yd: 'aGsF1', en: 'F1=', base: ['tile', 0xdfe4e8, 4] },
    5800: { ...SL9, c: [['sil', 0xd2cdc0]], st: 'aMka', yd: 'aMsa', pc: [0xe0ded8], shop: 1, gh: 3.6, fas: [0x8a8a88] },
    5767: { ...RB, nf: 11, c: [['red', 0xcf7a64], ['sil', 0xc9c6bc]], st: 'Gk1kGkkG', yd: 'aGsa', en: '=k', pc: [0xcf7a64], shop: 1, fas: [0x4f9ab0, 0xe6e4de], signs: ['Банк'] },
    5747: st7(0xab957c, { nf: 6, c: [['stone', 0xab957c]], st: 'aaMa', pv: 0, base: ['stone', 0x6a6460, 1], fas: [0x3a3d42, 0x2b4a9a, 0x7a5a3c], signs: ['Аптека'] }),
    5742: { ...HI, nf: 13, c: [['tile', 0xdfe4e8], ['tile', 0xe0b878]], st: '=O1=', yd: 'aO1s', en: '=a', pc: [0xe0b878], shop: 1, fas: [0x5a3a9a, 0xe6d2b4], signs: ['Express'] },
    5407: { nf: 10, fh: 3.3, gh: 4.8, c: [['tile', 0xcfcfcd]], st: 'kkkk', yd: 'kkks', en: '=k', shop: 1, fas: [0x55585c, 0xb8342e], par: 1.2, base: ['stone', 0x8a857e, 1], dep: 0.35 },
    5408: st7(0xe6d2a4, { nf: 5, shop: 1, st: 'aaGa', pv: 0, trim: 1, old: 0 }),
    5402: { nf: 6, fh: 3.5, c: [['plain', 0xe4e4e2], ['plain', 0xaaa08a]], st: 'W', yd: 'WWs', en: 'W', base: ['tile', 0xa84a40, 1], par: 0.8, trim: 1, cor: [0xe4e4e2, 0.6, 0.4] },
    5409: { nf: 7, fh: 3.4, c: [['tile', 0xf0f1f1]], st: 'WWWR', yd: 'WWs', en: 'W', base: ['tile', 0xa84a40, 1], pc: [0xf0f1f1], par: 1 },
    5410: { nf: 7, fh: 3.4, c: [['tile', 0xdde2e6]], st: 'aaa', yd: 'aas', en: 'a', base: ['tile', 0xa05048, 1], par: 0.8 },
    5380: { ...t9(0xbdb09c), st: 'aMMaa', pc: [0xb8a890], shop: 1, gh: 4, fas: [0x26282c, 0xe2d6b4, 0x26282c], signs: ['Кафе', 'Наушники Hi-Fi'] },
    5376: b5(0xa8947c, { shop: 1, gh: 3.5, fas: [0x6a4a40, 0xb8342e] }),
    5370: { nf: 8, fh: 3.3, c: [['tile', 0xc6cacd], ['tile', 0x66707a]], st: 'WWaWW1', yd: 'WWs', en: 'W', canopy: 1, signs: ['Сибмост'], par: 1 },
    5371: { ...t9(0xd2ccbc), st: 'aMMa', pc: [0xb0a490] },
    5334: { ...RB, nf: 8, c: [['sil', 0xdcd3c0], ['brick', 0xc99a80]], st: 'aa1aaO1O1', yd: 'aa1sG', en: 'a=', pc: [0xb89a86], shop: 1, gh: 3.8, fas: [0xe8eaec, 0x2b6a9a, 0xc4504a], signs: ['Кофейня'] },
    5358: b5(0xa99d88, { nf: 6, shop: 1, gh: 3.5, fas: [0xb8442e, 0x6a655c] }),
    5355: st7(0xf0ece4, { nf: 5, shop: 1, st: 'aaaa', pv: 0, fas: [0xe8e4dc], cor: [0xd8c8a8, 0.8, 0.8] }),
    5254: { ...HI, nf: 11, gh: 4.4, c: [['plain', 0xe9ecee]], st: 'OFFO', yd: 'aGsO', en: 'OaO', pc: [0xf0f1f1], shop: 1, fas: [0x9a8a78, 0x2f8a5a] },
    5251: { ...HI, nf: 22, gh: 4.4, c: [['tile', 0x9fb4cc]], st: 'FFFF', yd: 'FFFF', en: 'FF', base: ['stone', 0xe0d2b8, 5], par: 1.5 },
    5246: { ...HI, nf: 15, c: [['tile', 0xe6e8ea], ['brick', 0xd29a78]], st: 'aQa1F', yd: 'aQsa1', en: 'aQ', pc: [0xe6e8ea] },
    5242: b5(0xb3a894, { base: ['brick', 0xa39a8a, 1], shop: 0 }),
    5244: b5(0xa39c90, { gh: 3.5 }),
    5235: b5(0xb0a69c),
    5234: b5(0xb89c74, { shop: 1, gh: 3.5, fas: [0x55585c, 0xb8342e, 0x2b4a86] }),
    5230: b5(0xcdb894, { shop: 1, gh: 3.6, fas: [0x3fa04a, 0xc4302c, 0x2b4a86, 0x8a3a8a], signs: ['Аптека'] }),
    5206: { ...HI, nf: 16, gh: 4.4, c: [['plain', 0xe0b894], ['tile', 0x4a6a8a]], st: 'aRaF1', yd: 'aRsa', en: 'aR', pc: [0xe8cc9a], shop: 1, fas: [0xe8eef4, 0x2f6ab0], signs: ['Логос'], base: ['plain', 0xa07a7c, 1] },
    5216: st7(0xc98a68, { nf: 5, c: [['tile', 0xecd6c2], ['tile', 0xd08a64]], st: 'aM1aa', pv: 0, pc: [0x9a5a44], base: ['tile', 0x9a4a3c, 1], fas: [0xe6e4e2, 0x8a3a34, 0xc4302c], cor: [0x9a6a50, 0.7, 0.9] }),
    15335: { ...BRK, nf: 5, c: [['pan2', 0xc4c2ba]] },
    15347: { nf: 4, fh: 3.4, c: [['brick', 0xb39c80]], st: 'Wa', yd: 'aas', en: 'W', ac: 0.35, shop: 1, gh: 3.8, fas: [0x2f7a3a, 0x3a3d42, 0x5a3a2a], signs: ['Арбат престиж', 'Напитки со всего мира'], cor: [0x9a5a44, 0.5, 0.4], pipe: 0x6a5a50 },
    15366: { ...RB, nf: 9, c: [['red', 0xd0745c], ['tile', 0x9c5a4c]], st: 'k1Qk1V', yd: 'aGsa', en: '=k1', pc: [0xd0745c], pv: 1, base: ['tile', 0x8a4a40, 1], shop: 1, fas: [0xd8dcd0, 0x8a4a40], signs: ['Мебель из Беларуси'] },
    15370: { ...HI, nf: 11, gh: 4, c: [['tile', 0xd8ccbc], ['tile', 0x3f9a86]], st: 'F1F1aaF1', yd: 'aasF1', en: 'aF1', ct: 1, canopy: 1 },
    15382: b5(0xb3a48c, { shop: 1, gh: 3.6, fas: [0x3a7a4a, 0x3a3d42, 0xb8342e, 0x6a6a68], signs: ['Свет и музыка', 'Подстрижка'] }),
    15376: b5(0xc0a27c, { shop: 1, gh: 3.6, fas: [0xc4282c, 0xe6e4de, 0xc4282c], ac: 0.2 }),
    15214: { ...SL9, nf: 12, c: [['sil', 0xdcd6c8], ['brick', 0xc48c66]], st: 'aaaG', yd: 'aGsa', en: 'a=', pc: [0xcfc6b0], shop: 1, gh: 4, fas: [0xc48c66] },
    15834: b5(0xb5b3ac, { en: 'GG', pc: [0xb0b0aa] }),
    15829: b5(0xb09c84, { shop: 1, gh: 3.6, fas: [0xc07a50, 0xe6e4de, 0x2b4ab0, 0xc4302c], signs: ['Pegas'] }),
    15840: { nf: 4, fh: 3.4, gh: 3.8, c: [['sil', 0xe6d8c4], ['plain', 0x9ac0dc]], st: 'a1a1a1=', yd: 'aas', en: 'a', shop: 1, fas: [0xd87a5a, 0x5a3a8a, 0x5fb03a], par: 0.9, base: ['stone', 0xb0a898, 1] },
    15816: { nf: 3, fh: 3.8, c: [['tile', 0xc2d2e2], ['tile', 0xeef0f1]], st: 'W1W', yd: 'Ws', en: 'W', par: 0.7 },
    17584: { ...HI, nf: 19, c: [['tile', 0xe4ddd6], ['tile', 0xa87a70]], st: 'aF1aF1a', yd: 'aF1sa', en: 'aF1a', base: ['tile', 0xe4ddd6, 2] },
    17576: st7(0x9fb088, { nf: 5, st: 'aaMa', pv: 0, fas: [0x2b4aa0, 0xb0745c] }),
    17573: st7(0x7f9a78, { nf: 5, st: 'aaMa', pv: 0, trim: 1, cor: [0xe4e0d0, 0.8, 0.6], fas: [0x3a3d42, 0x2b4a86] }),
    17539: st7(0xc4685c, { nf: 5, shop: 0, st: 'aMMa', pv: 0, base: ["plain", 0xc4685c, 1], pc: [0xe8dcd6], cor: [0xe8dcd6, 0.6, 0.6] }),
    17533: { ...HI, nf: 9, c: [['stone', 0xe6d6b8], ['tile', 0x3a3e44]], st: 'F1F1aF1', yd: 'aF1s', en: 'aF1', base: ['stone', 0xe6d6b8, 1], wt: 0x3a3e44 },
    17529: { ...HI, nf: 25, c: [['plain', 0xeae6e0], ['plain', 0xdca04c]], st: 'a1aFa1a', yd: 'a1Gsa', en: 'a1Fa', base: ['red', 0x9c5444, 5] },
    9976: { ...HI, nf: 15, gh: 4, c: [['tile', 0xe0dacb], ['tile', 0x8a8c8c]], st: 'k1k1k1', yd: 'k1k1s', en: 'k1', base: ['tile', 0x55534f, 2] },
    10013: { ...HI, nf: 10, gh: 4, c: [['plain', 0xe9cf8c]], st: 'aaaO', yd: 'aGsa', en: 'aa', pc: [0x5a5a5c], shop: 1, fas: [0x55585e, 0x2f8a3a, 0x7a2f6a, 0x2f4ab0], trim: 1, belt: [[4, 0xf0ece0, 0.5, 0.3]], cor: [0xf0ece0, 0.6, 0.5] },
    5775: { ...RB, nf: 7, gh: 4.4, c: [['red', 0xd98c74]], st: 'QaGaG', yd: 'aGsa', en: 'aa', pc: [0xd98c74], base: ['stone', 0x9a948c, 1], roof: 'hip', rise: 0.2, rc: 0x7a3a30 },
    10154: { ...HI, nf: 9, gh: 4.4, c: [['tile', 0xd8dbe2], ['tile', 0x2f58b0]], st: 'F1WWF1', yd: 'WWF1s', en: 'WF1', base: ['tile', 0x2a4a9a, 2], shop: 1, fas: [0x2a4a9a], signs: ['Ростелеком', 'ВТБ'] },
    10489: { nf: 8, fh: 3.3, gh: 4, c: [['tile', 0xb4b9b7]], st: 'BBBB', yd: 'BBs', en: 'B', shop: 1, fas: [0x33363b, 0x3a2a5a, 0xc4282c, 0x33363b], signs: ['Монго', 'Ермолино'], par: 1.2, ac: 0.1 },
    10486: { ...st7(0xe4e2d4, { st: 'aaaa', pv: 0, base: ['stone', 0xc2bfb6, 2], fas: [0xc2bfb6, 0xb8342e, 0xc2bfb6], signs: ['Косметика', 'Амстердам'] }), roof: 'flat', bf: 2 },
    10490: st7(0xc4a88a, { c: [['stone', 0xc4a88a]], st: 'aaMa', pv: 0 }),
    10494: st7(0xa88c72, { c: [['stone', 0xa88c72]], st: 'aaMa', pv: 0, base: ['stone', 0x7a7068, 1] }),
    10531: st7(0x8f8674, { nf: 5, gh: 4, c: [['stone', 0x8f8674]], base: ['stone', 0x86806f, 2], shop: 0, st: 'aaaM', pv: 0 }),
    10537: { ...t9(0xbcb09a), st: 'aa=', yd: 'aas', base: ['granite', 0x6a3f3c, 1], signs: ['Немецкий бар'], shop: 1, fas: [0x6a3f3c, 0x33363b] },
    10637: st7(0xc2a88c, { nf: 5, c: [['stone', 0xc2a88c]], st: 'aaMaM', pv: 0, fas: [0x8a3a32, 0xb09a80] }),
    10636: { nf: 7, fh: 3.3, gh: 4.2, c: [['tile', 0xd6d6cf]], st: 'BB', yd: 'BBs', en: 'B', shop: 1, fas: [0x4a2e24, 0x2f7a3a], par: 1, ac: 0.25 },
    10630: st7(0xeee6d8, { nf: 4, st: 'aMaa', pv: 0, base: ['plain', 0xe4dccb, 1], fas: [0xe4dccb, 0x3a3d42] }),
    10639: { ...SL9, c: [['sil', 0xdad6ca], ['red', 0xb8603f]], st: 'G1aG1a', yd: 'aG1sa', en: 'aG1', pc: [0xb8603f], pl: 'red', base: ['sil', 0xcfc9ba, 1] },
    10619: { nf: 4, fh: 3.2, gh: 4, c: [['plain', 0xe6d8a4]], st: 'aa', yd: 'aas', en: 'a', shop: 1, fas: [0xb8b8b2, 0x8a5a34], roof: 'hip', rise: 0.12, par: 0.4 },
    10658: { nf: 5, fh: 3.8, c: [['plain', 0xd8ceb2]], st: 'WkkW', yd: 'Ws', en: 'W', par: 1, cor: [0xd8ceb2, 0.6, 0.5], canopy: 1 },
    10659: { nf: 4, fh: 3.6, c: [['plain', 0xe4d8ae]], base: ['plain', 0xd2b070, 1], st: 'a1a', yd: 'aas', en: 'a', trim: 1, cor: [0xe4d8ae, 0.7, 0.5], par: 0.5 },
    10667: { nf: 7, fh: 3.1, c: [['plain', 0x77777a]], st: 'aGa', yd: 'aGs', en: 'a=', base: ['plain', 0x5a5a5e, 1], belt: [[2, 0xe6e6e4, 0.25, 0.1]], par: 0.8 },
    5225: st7(0xc09a68, { nf: 5, c: [['stone', 0xc09a68]], base: ['stone', 0x9a7452, 2], st: 'aMaaM', pv: 0, fas: [0xe8dcc6], signs: ['LIU JO', 'Patrizia Pepe'] }),
    10675: { ...RB, nf: 9, c: [['red', 0xc87460], ['tile', 0xdfe2e6]], st: 'aG1aF1', yd: 'aGsa', en: 'a=', pc: [0xc87460, 0xdfe2e6], base: ['granite', 0x8f9296, 1], shop: 1, fas: [0x77797d, 0x23262a], signs: ['Dessange', 'Trends'] },
    10672: { ...HI, nf: 9, c: [['tile', 0xe6e4e2], ['red', 0xc87460]], st: 'aGaM1', yd: 'aGs1a', en: 'aG', pc: [0x5a4a6a, 0xc87460], shop: 1, fas: [0x8f8a86, 0x33363b] },
    5223: st7(0xcdc6a4, { nf: 5, st: 'aVaM', yd: 'aMs', fas: [0xb0a894, 0x7a3a34], base: ['stone', 0xb0aa94, 1] }),
    10678: st7(0xe6dfc8, { nf: 5, st: 'aaVaa', shop: 0, base: ['stone', 0xc4beae, 1], roof: 'flat', cor: [0xeeeae0, 1, 0.6] }),
    10680: { ...BRK, nf: 5, c: [['brick', 0x8a8278]], st: 'aGaM', fl: 0xd8d6ce, shop: 1, gh: 3.6, fas: [0xc4302c, 0xe6e4de, 0xb8342e, 0x33363b], signs: ['Банк'] },
    10681: { ...BRK, nf: 5, c: [['brick', 0x857d74]], st: 'aMaG', shop: 1, gh: 3.6, fas: [0x2b2d31, 0x6a5a50], signs: ['Росбанк'] },
    10689: { ...BRK, nf: 4, c: [['brick', 0x857d74]], st: 'aMaG', shop: 1, gh: 3.6, fas: [0x23262a, 0xc4302c], signs: ['Росбанк'] },
    10700: st7(0xb0917c, { nf: 5, c: [['stone', 0xb0917c]], base: ['stone', 0x9a8078, 1], st: 'aaa', pv: 0, fas: [0x9a8078, 0x33363b, 0x9a8078], signs: ['Райффайзен БАНК', 'Sony Centre'], ac: 0.15 }),
    10688: { ...RB, nf: 14, c: [['red', 0xb87462], ['sil', 0xd2d0c8]], st: 'a1a1O1a', yd: 'aG1sa', en: 'a=', pc: [0xd2d0c8] },
    15457: { ...t9(0xcdbb98), nf: 10, st: 'aMa', en: '=', shop: 0 },
    15455: { nf: 5, fh: 3.4, gh: 4, c: [['tile', 0xe2b27c]], st: 'aa', yd: 'aas', en: 'a', shop: 1, fas: [0x6a3a2a, 0x7a4a34, 0xc49a4a, 0x2b3a5a], signs: ['Coffee Collective', "Traveler's Coffee"], par: 0.8 },
    15450: { ...t9(0xc2aa88), st: 'aMaaM', pc: [0xb8a48a], shop: 1, gh: 3.8, fas: [0x2f8a5a, 0xc4302c, 0x33363b] },
    15452: { nf: 4, fh: 3.5, c: [['tile', 0xf0dca8]], base: ['tile', 0xb8674a, 2], st: 'B', yd: 'Bs', en: 'B', par: 0.8, canopy: 1 },
    15446: st7(0xe6d9b8, { nf: 5, shop: 0, base: ['plain', 0xc89a82, 2], st: 'aaaa', pv: 0, trim: 1 }),
    15354: st7(0xd6dbe2, { nf: 4, st: 'aMaa', pv: 0, base: ['plain', 0xb9bdc4, 1], fas: [0xb9bdc4, 0x33363b] }),
    15403: st7(0xd2bc84, { nf: 6, shop: 0, st: 'aaMa', pv: 0, base: ['stone', 0xa89878, 1] }),
    15401: st7(0x9a948a, { nf: 6, c: [['stone', 0x9a948a]], st: 'aaaa', pv: 0, base: ['stone', 0x7f7a74, 1], fas: [0x7a8aa0, 0x5a4a44] }),
    15407: st7(0xd0bc90, { nf: 6, shop: 0, st: 'aaMa', pv: 0, base: ['stone', 0xb0a080, 1] }),
    15395: st7(0x9b968c, { nf: 6, c: [['stone', 0x9b968c]], shop: 0, st: 'aaaa', pv: 0, base: ['stone', 0x86817a, 2] }),
    15394: st7(0xa39a88, { nf: 5, c: [['stone', 0xa39a88]], shop: 0, st: 'aaaM', pv: 0, base: ['stone', 0x7f7a72, 1] }),
    15408: st7(0x9a9384, { nf: 5, c: [['stone', 0x9a9384]], shop: 0, st: 'aaaa', pv: 0 }),
    15823: b5(0xc4b690, { shop: 1, gh: 3.6, fas: [0x2f5a3a, 0x2b4a86] }),
    15822: b5(0xe2bc8a, { c: [['brick', 0xe2bc8a]], pc: [0xb06a4a], shop: 1, gh: 3.6, fas: [0xece6da, 0x2f5a3a, 0x33363b], base: ['plain', 0xe6d8c0, 1] }),
    15827: b5(0xb0a898),
    15808: { nf: 5, fh: 3.4, c: [['plain', 0xe2b285]], base: ['tile', 0x5f5a60, 2], st: 'aaa', yd: 'aas', en: 'a', cor: [0xb8dcd8, 0.6, 0.5], par: 0.8 },
    15802: { nf: 5, fh: 3.6, c: [['plain', 0xe2b792]], base: ['tile', 0x5f5a60, 1], st: 'aa', yd: 'aas', en: 'a', cor: [0xb87a5c, 0.9, 0.4], par: 0.9 },
    15811: b5(0xb0a08c),
    15818: { ...HI, nf: 9, gh: 4.2, c: [['plain', 0xf0ead6], ['plain', 0xe0c48a]], st: 'GaGa1', yd: 'aGsa', en: 'Ga', pc: [0xf0ead6], shop: 1, fas: [0xe6dcc0, 0x5a3a2e], signs: ['Цветы и подарки', 'Trattoria'] },
    15853: { ...SL9, nf: 10, c: [['sil', 0xb9ac96]], st: 'GaG', yd: 'aGsa', en: 'a=', pc: [0x9a8a78], shop: 1, gh: 4.4, fas: [0x5a2a26, 0x2b2d31], signs: ['Дамский угодник', 'Макдоналдс'], bf: 2 },
    15958: p9(0xcfc2b8, { shop: 0 }),
    15920: q5(0xd8b478),
    16212: b5(0xa39884, { shop: 1, gh: 3.6, fas: [0xd89a30, 0xc4302c, 0x2f7a5a, 0x2b4a86], signs: ['Мясная лавка'] }),
    16213: b5(0xa39884, { shop: 1, gh: 3.6, fas: [0xc4302c, 0xe0b830, 0x2b6ab0], ac: 0.15 }),
    16211: { nf: 4, fh: 3.8, c: [['plain', 0xe0e3e2]], st: 'WWF', yd: 'Ws', en: 'W', shop: 1, fas: [0x2b4aa8, 0x5a3a34], par: 1 },
    17787: { nf: 3, fh: 3.6, c: [['plain', 0xe9e6de]], st: 'W', yd: 'Ws', en: 'k', par: 0.8 },
    10032: { ...HI, nf: 7, gh: 4.4, c: [['plain', 0xe9ebec]], st: 'MaaM', yd: 'aGsa', en: 'a', pc: [0xe9ebec], shop: 2, fas: [0xdadde0, 0x9aa4ae], signs: ['CANALI'], bf: 2 },
    10072: st7(0xa3805c, { nf: 8, c: [['plain', 0xa3805c]], base: ['stone', 0x7a624c, 3], st: 'aaaM', pv: 0, fas: [0x6a5442, 0xb8342e], signs: ['Восточный Банк'], roof: 'flat', cor: [0x8a6c50, 1, 0.8] }),
    10182: { nf: 6, fh: 3.6, gh: 4.4, c: [['brick', 0xdab478]], base: ['tile', 0xc09a7a, 1], st: 'W', yd: 'Ws', en: 'W', shop: 1, fas: [0xb08a6c, 0xc4a02c], signs: ['Литературный магазин'], par: 1 },
    10166: { nf: 6, fh: 3.8, gh: 4.4, c: [['stone', 0xb4b1ab]], base: ['granite', 0xa09c96, 1], st: 'a1a=', yd: 'aas', en: 'a', cor: [0xb4b1ab, 1.2, 0.9], par: 1, dep: 0.4 },
    10482: { nf: 3, fh: 4.4, c: [['plain', 0xf0f0ec]], st: 'WWF', yd: 'Ws', en: 'W', shop: 1, fas: [0xe9e9e4, 0xc4282c, 0xe9e9e4], signs: ['KFC'], par: 1 },
    10456: { ...t9(0xcac0a8), st: 'aMMaa', pc: [0x7a5a48], shop: 1, gh: 4.2, fas: [0xe2d4a0, 0x6a655c, 0xd8d6d2], signs: ['ЯХОНТ', 'EMPORIO'], roof: 'hip', rise: 0.08, rc: 0x7a3a38 },
    10458: { nf: 5, fh: 4, c: [['stone', 0xc0b492]], base: ['stone', 0xa89c80, 1], st: 'W-', yd: 'Ws', en: 'W', cor: [0xc0b492, 1.1, 1], par: 1.2, trim: 1, dep: 0.4 },
    10470: { nf: 5, fh: 3.4, c: [['plain', 0xe9e5da]], st: 'aa', yd: 'aas', en: 'a', shop: 1, fas: [0xd8d2c4, 0xb8342e, 0x33363b], par: 0.8 },
    10437: { ...RB, nf: 13, gh: 4, c: [['tile', 0xb08a74], ['red', 0xb08a74]], st: 'O', yd: 'aOsO', en: '=k=', pc: [0xb89a86], shop: 1, fas: [0x23262a, 0xc4282c], signs: ['Overkill'] },
    10436: { ...RB, nf: 13, gh: 4, c: [['tile', 0xb08a74], ['red', 0xb08a74]], st: 'O', yd: 'aOsO', en: '=k=', pc: [0xb89a86], shop: 1, fas: [0x23262a, 0xc4282c], signs: ['Overkill'] },
    10504: st7(0xd8c9a8, { nf: 5, st: 'aaMa', pv: 0, fas: [0xb0a48a, 0x33363b] }),
    10418: st7(0x8f8168, { nf: 4, c: [['stone', 0x8f8168]], shop: 0, st: 'aaa', pv: 0, fh: 3.4, gh: 3.8 }),
    10557: { ...HI, nf: 7, gh: 4.4, c: [['corr', 0x343c4a], ['corr', 0x7a8088]], st: '=1==1', yd: '=1=', en: '=1', base: ['tile', 0x3a3e44, 2], shop: 2, fas: [0x3a3e44, 0xb0403a], signs: ['Hotel'], bf: 2, par: 1.2 },
    10542: { nf: 4, fh: 3.4, c: [['stone', 0xc6bfb4]], base: ['stone', 0xa0948a, 1], st: 'a', yd: 'aas', en: 'a', ac: 0.2, par: 0.4, roof: 'hip', rise: 0.12 },
    10581: { ...BRK, nf: 5, fh: 3.2, c: [['plain', 0xdcb870]], st: 'aaMa', old: 0, pc: [0xdcd4c4], shop: 1, fas: [0x55585c] },
    10570: { nf: 4, fh: 3.4, c: [['plain', 0xe4dcc0]], st: 'a', yd: 'as', en: 'a', roof: 'hip', rise: 0.14, par: 0.4, pipe: 0x8a8578 },
    10540: { nf: 4, fh: 3.4, c: [['plain', 0xe9e4d2]], st: 'aa', yd: 'aas', en: 'a', shop: 1, fas: [0x7a6a5a, 0x33363b], roof: 'hip', rise: 0.14, par: 0.4 },
    10583: { nf: 4, fh: 3.6, c: [['stone', 0x8f949a]], base: ['granite', 0xa8a49c, 1], st: 'a', yd: 'aas', en: 'a', canopy: 1, par: 0.8 },
    10586: { nf: 6, fh: 3.6, c: [['brick', 0xd6bfa0]], base: ['stone', 0xc4b090, 1], st: 'Wa', yd: 'aas', en: 'a', trim: 1, cor: [0xd6bfa0, 0.7, 0.5], par: 0.8 },
    10661: st7(0xc49a64, { nf: 6, c: [['brick', 0xc49a64]], base: ['plain', 0x33363b, 1], st: 'aaMa', pv: 0, fas: [0x2b2d31], signs: ['ХЛОЯ'] }),
    10665: st7(0xdccfa8, { nf: 5, st: 'aaMa', pv: 0, base: ['stone', 0xc4b898, 1] }),
    10670: st7(0xb8926c, { nf: 5, c: [['stone', 0xb8926c]], base: ['stone', 0xa07a5c, 1], st: 'aaMa', pv: 0, fas: [0x8a6a50] }),
    10705: b5(0xbcab8c, { shop: 1, gh: 3.6, fas: [0x2b4a9a, 0x3fae5a, 0x5a2a2a], signs: ['Аптека', 'La Diano'] }),
    10709: { nf: 3, fh: 4.2, c: [['tile', 0x8f8884]], st: '==', yd: '=B', en: '=', shop: 1, fas: [0xe9e9e6, 0xc4282c, 0x7a2a7a, 0x2f6a5a], signs: ['kari', 'Ортека'], par: 1 },
    15467: { nf: 5, fh: 4.4, c: [['tile', 0xf0e2b8], ['tile', 0x3a4a6a]], st: '==B=', yd: '==B', en: '=F', shop: 1, fas: [0x55585c, 0xc4302c], signs: ['Аура'], par: 1.5 },
    15425: { ...SL9, nf: 12, c: [['sil', 0xc9c4b4], ['red', 0xc07a62]], st: 'aG1a1a1G', yd: 'aG1sa', pc: [0xc07a62] },
    15791: b5(0xc49c74, { shop: 1, gh: 3.4, fas: [0x8a8578, 0x6fae4a, 0xd87a3a], signs: ['Аптека'] }),
    15793: { nf: 9, fh: 3.5, gh: 4, c: [['tile', 0xb0b8bd]], st: 'kkkF', yd: 'kks', en: 'F=', dep: 0.4, par: 1.2 },
    15748: p9(0xd6d8d6),
    15980: p9(0xdedfde, { base: ['tile', 0xd8c9b0, 1] }),
    15950: q5(0xd0a884),
    16078: p9(0xdcdcd8),
    16237: { ...RB, nf: 14, c: [['red', 0xc4604c]], st: 'FkF', yd: 'aGsF', en: 'aF', pc: [0xc4604c], base: ['brick', 0xc49a5c, 1], shop: 1, fas: [0x2b4aa0, 0x8a2a6a, 0x2b4aa0], signs: ['Зверушка'] },
    16210: { ...t9(0xd8d6cc), nf: 10, st: 'aMaaM', shop: 1, gh: 3.8, fas: [0xe9ebec, 0xc4302c, 0xe9ebec] },
    17792: { nf: 5, fh: 3.6, c: [['brick', 0xa39a90], ['red', 0xb05a48]], st: 'W1W', yd: 'W1W', en: '==', par: 0.6, door: 0 },
    17791: b5(0x9a8674, { c: [['brick', 0x9a8674]], shop: 1, gh: 3.6, fas: [0x8a7a5a, 0x5a4030, 0xc4b48a] }),
    17803: { nf: 4, fh: 3.6, c: [['plain', 0xe6e4da]], base: ['stone', 0xc07f6c, 1], st: 'a', yd: 'aas', en: 'a', trim: 1, cor: [0xe6e4da, 0.6, 0.5], roof: 'hip', rise: 0.12, par: 0.4 },
    17771: st7(0xe6dcc0, { nf: 5, st: 'aMMaa', pv: 0, base: ['plain', 0xc08a74, 1], fas: [0xc08a74, 0x6a6a68], trim: 1 }),
    17905: st7(0xd8c8a4, { nf: 5, c: [['plain', 0xeae6dc]], base: ['stone', 0xc4ae88, 3], shop: 0, st: 'aaa', pv: 0 }),
    18005: { ...BAR, nf: 3, fh: 3.4, c: [['old', 0xa39482]], roof: 'hip', rise: 0.18, trim: 1 },
    18489: { ...BAR, nf: 4, fh: 3.3, c: [['old', 0x9c9180]], roof: 'hip', rise: 0.18, st: 'aaMa' },
    17790: { nf: 5, fh: 3.4, c: [['plain', 0xc6bcc4]], st: 'aa', yd: 'aas', en: 'a', par: 0.8, base: ['stone', 0xa09a94, 1] },
    9929: { nf: 6, fh: 3.5, c: [['tile', 0xa9adb4]], st: 'WWF', yd: 'WWs', en: 'W', canopy: 1, par: 0.8, wt: 0xc8ccd0 },
    10068: { ...t9(0xe2dccb), st: 'aMMa', pc: [0xb4b0a8], shop: 1, gh: 3.8, fas: [0x8a8a88, 0x2b4a86] },
    10074: { nf: 4, fh: 4.4, c: [['brick', 0xd8c8aa]], base: ['brick', 0xb08478, 1], st: 'W', yd: 'Ws', en: 'W', par: 0.7, signs: ['GUEVARA'], shop: 1, fas: [0xb08478] },
    10171: st7(0xa39678, { nf: 8, c: [['stone', 0xa39678]], base: ['stone', 0x857a66, 1], st: 'aaaM', pv: 0, fas: [0x857a66, 0x23262a], roof: 'flat', cor: [0x857a66, 1, 0.8] }),
    10296: { nf: 7, fh: 3.4, gh: 4.2, c: [['tile', 0xa9c4b0]], st: 'BB', yd: 'BBs', en: '=', shop: 2, bf: 2, fas: [0x3a2a26, 0x3a2a26], signs: ['Шоколадный дом Бруси'], par: 1 },
    10298: { ...HI, nf: 12, gh: 5, c: [['tile', 0xb98f6c], ['tile', 0xd8bc92]], st: 'aaF', yd: 'aas', en: 'aF', base: ['tile', 0x8a5040, 1], shop: 1, fas: [0x6a3a30], signs: ['Отель'], par: 1.2 },
    10455: { ...HI, nf: 8, gh: 5, c: [['plain', 0xe4dcc4]], base: ['stone', 0xc8a89c, 1], st: 'QFQa', yd: 'aGsa', en: 'aQ', pc: [0xe4dcc4], shop: 1, fas: [0xc8a89c], cor: [0xe4dcc4, 1, 0.8] },
    10453: { ...t9(0xc0b4a0), st: 'aaMaa', pc: [0x8a6a58], shop: 1, gh: 4.2, fas: [0x2f9a94, 0x2f9a94, 0x55585c] },
    10445: { ...HI, nf: 14, gh: 4.4, c: [['tile', 0xe0dcd0], ['tile', 0x4a5058]], st: 'aRaF', yd: 'aGsa', en: 'aR', pc: [0xd8d4c8], base: ['tile', 0x4a5058, 2], shop: 1, fas: [0x3a3d42] },
    10907: { ...HI, nf: 9, gh: 4, c: [['tile', 0xd4d0c8], ['tile', 0xb87a70]], st: 'BF1', yd: 'aFs1', en: 'F1', shop: 1, fas: [0x3a3d42, 0x5a4a44], signs: ['Цветы'], par: 1.2 },
    10906: st7(0xb0886a, { nf: 5, c: [['brick', 0xb0886a]], st: 'aaaa', pv: 0, base: ['stone', 0x8f8478, 1], fas: [0x55585c, 0x2b4a9a, 0x6a655c], signs: ['LEVEL'] }),
    10905: { nf: 4, fh: 3.7, c: [['plain', 0xa9aaa8]], base: ['plain', 0xb0b1ae, 1], st: 'a', yd: 'aas', en: 'a', trim: 1, belt: [[3, 0xb0383a, 0.35, 0.2]], cor: [0xb0383a, 0.7, 0.4], roof: 'hip', rise: 0.15, par: 0.4 },
    10771: { ...RB, nf: 14, c: [['red', 0xc46a4a], ['sil', 0xb8b0a4]], st: '1G1GaG', yd: 'aGsa', en: 'a=', pc: [0xb8b0a4], shop: 1, fas: [0x2b2d31, 0x9a5a3a] },
    10728: { nf: 5, fh: 4.2, gh: 4.4, c: [['tile', 0xdfe2e4]], st: 'FF=', yd: 'BB=', en: 'F=', shop: 1, fas: [0x3a3050, 0x55585c, 0x2f9a5a], signs: ['HAMELEON', 'Мегахенд'], par: 1.2 },
    10776: { nf: 6, fh: 3.4, c: [['stone', 0x8a857e]], st: 'aa', yd: 'aas', en: 'a', shop: 1, fas: [0x3a3d42, 0x6a655e], par: 0.7 },
    10785: { ...BRK, nf: 5, c: [['stone', 0x8f897c]], base: ['stone', 0x6f7278, 1], st: 'aaMa', shop: 0 },
    15479: { ...HI, nf: 24, gh: 4.4, c: [['tile', 0xe4e6e8], ['tile', 0x6f757c]], st: '1aGG1', yd: '1aGs', en: '1a', pc: [0x8a94a4], base: ['tile', 0x4a4a4e, 2], shop: 2, bf: 2, fas: [0x33363b, 0x55464a], signs: ["O'HARA", 'Восток Суши'] },
    15477: { nf: 6, fh: 3.8, gh: 4.4, c: [['tile', 0xd8c8a4], ['tile', 0xb0b0ae]], st: 'WW1', yd: 'WWs', en: 'W', shop: 1, fas: [0xb0b0ae, 0xc46a4a], signs: ['DNS', 'Алекс Фитнес', 'Билайн'], par: 1.4 },
    15555: { ...HI, nf: 24, c: [['tile', 0xe8e4da], ['tile', 0x4a3e38]], st: 'aaO1Faa', yd: 'aaO1s', en: 'aa', pc: [0x5a4a42], base: ['tile', 0x5a4a42, 3] },
    15618: { ...HI, nf: 25, c: [['tile', 0xece4da], ['tile', 0xe08a62], ['tile', 0x5f7a5a]], st: 'a1F2a1', yd: 'a1Gs2', en: 'a1', pc: [0x5f7a5a], base: ['tile', 0xc8beb0, 2] },
    15619: { ...HI, nf: 9, c: [['tile', 0xece4da], ['tile', 0xe08a62]], st: 'a1aGa1', yd: 'aGsa', en: 'a1', pc: [0xe08a62] },
    15721: { nf: 1, fh: 5, gh: 6, c: [['plain', 0xe2e2de]], st: '==', yd: '=H', en: '=', shop: 0, par: 0.6 },
    15999: { ...HI, nf: 25, gh: 4.6, c: [['tile', 0x9a6a56], ['tile', 0xe0c896]], st: 'BFB', yd: 'BFs1', en: 'BF', base: ['tile', 0xa8745c, 2] },
    16027: { ...HI, nf: 25, gh: 4.6, c: [['tile', 0x9a6a56], ['tile', 0xe0c896]], st: 'BFB1', yd: 'BFs1', en: 'BF', base: ['tile', 0xa06c58, 2] },
    16066: { ...SL9, nf: 10, c: [['sil', 0xd0c8b8]], st: 'aMMa', yd: 'aMsa', pc: [0xb85a4a] },
    16030: { ...HI, nf: 12, c: [['plain', 0xece2c8]], st: 'aQaG', yd: 'aGsa', en: 'aa', pc: [0xece2c8], base: ['tile', 0xb89a80, 1] },
    16080: p9(0xb8c4c2, { nf: 5 }),
    16083: p9(0xd6d4cc),
    16126: { ...RB, nf: 9, c: [['red', 0xc8704e], ['plain', 0xe6e2da]], st: 'aQaG', yd: 'aQsa', en: 'aa', pc: [0xc8704e], base: ['plain', 0xe6e2da, 3] },
    16145: { ...HI, nf: 25, c: [['tile', 0xe9e4dc], ['tile', 0xb04a4c], ['tile', 0xe0bc4a]], st: 'aGaG1a', yd: 'aGs2a', en: 'aa', pc: [0xe9ebec], base: ['tile', 0xc4705c, 2], shop: 1, fas: [0xe9ebec, 0xb0343a] },
    16176: { ...HI, nf: 17, c: [['tile', 0xe2dcc2], ['tile', 0x9ab088]], st: 'aM1aa', yd: 'aM1s', en: 'aa', pc: [0x8fae78], base: ['tile', 0x55534f, 1], belt: [[10, 0x5a6058, 1.4, 0.1], [13, 0x5a6058, 1.4, 0.1]] },
    16175: { ...HI, nf: 17, c: [['tile', 0xe2dcc2], ['tile', 0x9ab088]], st: 'aM1aa', yd: 'aM1s', en: 'aa', pc: [0x8fae78], base: ['tile', 0x55534f, 1], belt: [[10, 0x5a6058, 1.4, 0.1], [13, 0x5a6058, 1.4, 0.1]] },
    16197: { nf: 5, fh: 3.2, c: [['plain', 0xf0eeea]], st: 'W', yd: 'Ws', en: 'W', base: ['stone', 0xc49a64, 1], shop: 0, belt: [[2, 0xc4302c, 0.9, 0.2]], ac: 0.4, par: 0.7 },
    17872: b5(0xa3947c, { shop: 1, gh: 3.6, fas: [0x2f7a4a, 0xe9e6e0, 0x33363b, 0x4a2a2a] }),
    17873: b5(0xa3947c, { shop: 1, gh: 3.6, fas: [0x2f7a4a, 0x55585c, 0xb8342e, 0x2f5a3a], signs: ['РоссельхозБанк', 'Детский городок'], base: ['plain', 0xe2cfa0, 1] }),
    17892: { nf: 4, fh: 3.7, c: [['tile', 0xe0d2b8]], st: 'a', yd: 'aas', en: 'a', cor: [0xe0d2b8, 0.9, 0.8], pipe: 0xb0383a, trim: 1, par: 0.8 },
    17986: { ...HI, nf: 16, gh: 4, c: [['brick', 0xdcae6a], ['brick', 0x7a5a4c]], st: 'FF1a1F', yd: 'aF1s', en: 'aF1', base: ['brick', 0x5a4a44, 1], shop: 1, fas: [0xc4302c, 0x2b2d31, 0xe09a2a, 0x2b6ab8, 0x2f9a5a], signs: ['OZON', 'Бочкари', 'Novex'] },
    18528: p9(0xe9e9e6, { plinth: 0xb86a58 }),
    18661: { ...HI, nf: 26, c: [['tile', 0xdcc49a], ['tile', 0x5a4a48]], st: 'F1Fa1F', yd: 'F1as', en: 'F1a', base: ['tile', 0x5a4038, 3] },
    18665: { ...HI, nf: 25, c: [['tile', 0xdcc49a], ['tile', 0x5a4a48]], st: 'F1Fa1F', yd: 'F1as', en: 'F1a', base: ['tile', 0x5a4038, 3] },
    18666: { ...HI, nf: 25, c: [['tile', 0xdcc49a], ['tile', 0x5a4a48]], st: 'F1Fa1F', yd: 'F1as', en: 'F1a', base: ['tile', 0x5a4038, 3] },
    8689: { nf: 5, fh: 3.4, c: [['red', 0xc08468], ['plain', 0xd8d0c0]], st: 'k1k1', yd: 'k1s', en: 'k', par: 0.7 },
    9830: { ...HI, nf: 25, c: [['tile', 0xf0f1f0], ['tile', 0xd8bc88]], st: 'BFFB', yd: 'BFs1', en: 'BF', base: ['tile', 0x6a4a3e, 1] },
    10251: { ...SL9, nf: 10, c: [['sil', 0xc4c6c0]], st: 'aaa=', yd: 'aas=', en: 'a=', base: ['plain', 0xa8a8a8, 1] },
    10291: { ...SL9, c: [['sil', 0xd0d0c8]], st: 'aaa', yd: 'aMsa', en: 'a=' },
    10336: { ...RB, nf: 17, gh: 4, c: [['red', 0xd07a64], ['tile', 0xd8d0c0]], st: 'aa1Faa', yd: 'aG1sa', en: 'aa', pc: [0xd07a64], base: ['red', 0xa8483c, 4], shop: 1, fas: [0x6a5a4c, 0x2b4aa8, 0xd87a3a], signs: ['asics'] },
    10357: { ...SL9, c: [['sil', 0xb8a488]], st: 'aMaa', yd: 'aMsa', pc: [0x9a8a78], shop: 1, fas: [0x55585c, 0x7a2a6a], signs: ['Цветы'] },
    10397: { ...SL9, nf: 14, c: [['sil', 0xb8a488]], st: 'aMaa', yd: 'aMsa', pc: [0x9a8a78], shop: 1, fas: [0x55585c] },
    10360: { ...SL9, nf: 10, c: [['sil', 0xb8a488]], st: 'aMaa', yd: 'aMsa', pc: [0x9a8a78] },
    10401: { ...t9(0xb0a898), nf: 10, st: 'aaMMaa', pc: [0xb8b4ac], shop: 1, gh: 4.2, fas: [0x7a4a34, 0x2f8a5a, 0x7a4a34], signs: ['Аптека', 'Мария-Ра'] },
    10973: { ...HI, nf: 25, c: [['tile', 0xefe8dc], ['tile', 0xc87a80]], st: 'aaG1aG', yd: 'aGsa', en: 'aa', pc: [0xefe8dc], base: ['tile', 0xc87a80, 2] },
    10931: { ...HI, nf: 16, c: [['brick', 0xe0a070], ['brick', 0xc07a50]], st: 'aQaF1', yd: 'aQsa', en: 'aQ', pc: [0xe0a070], base: ['stone', 0xc8a888, 3], cor: [0xe6d6b8, 0.8, 0.7] },
    10916: { ...SL9, c: [['sil', 0xd6d2c8], ['red', 0x5a3a34]], st: 'O1O1', yd: 'aas', en: '==', pc: [0x5a3a34] },
    10918: { ...RB, nf: 12, gh: 4, c: [['red', 0xa8483e], ['sil', 0xc8c2b8]], st: 'aG1F1G', yd: 'aGs1', en: 'aa', pc: [0xb85a48, 0xc8c2b8], shop: 1, fas: [0x2b5ab0, 0xb8b0a4, 0x2b5ab0], signs: ['Банк Финсервис'] },
    10917: { ...RB, nf: 12, gh: 4, c: [['red', 0xa8483e], ['sil', 0xc8c2b8]], st: 'aG1F1G', yd: 'aGs1', en: 'aa', pc: [0xb85a48, 0xc8c2b8], shop: 1, fas: [0x2b5ab0], signs: ['Банк Финсервис'] },
    10886: { nf: 8, fh: 3.5, gh: 4, c: [['tile', 0xc4a06a], ['tile', 0x2a6a58]], st: 'a1aW1F1', yd: 'a1as', en: 'aF1', shop: 1, fas: [0x2a6a58, 0xe9ebec], signs: ['СМП Банк'], par: 1.6 },
    10801: { ...HI, nf: 25, c: [['tile', 0xe0dccc], ['tile', 0xb87a74]], st: '=1R1=', yd: 'a1Rs', en: '==', pc: [0xb0787a], base: ['tile', 0xa8605a, 8] },
    10820: b5(0xa3988a, { shop: 1, gh: 3.4, fas: [0xb8d0a8, 0xe07a4a], signs: ['Печатный салон'] }),
    10799: { ...HI, nf: 15, gh: 4.4, c: [['tile', 0xb4b6b8], ['tile', 0x6f757c]], st: 'aaF1', yd: 'aas', en: 'a=', base: ['tile', 0x9a9c9e, 1], shop: 1, fas: [0x55585c, 0x2b4a86], par: 1.4 },
    10798: { nf: 6, fh: 3.6, gh: 4.4, c: [['tile', 0xe4e5e3]], st: 'WW=', yd: 'WWs', en: 'W', canopy: 1, par: 1.4, shop: 1, fas: [0xc8c8c4] },
    10797: p9(0xcdc4ae),
    15540: { ...HI, nf: 18, c: [['tile', 0xe9eaea], ['tile', 0x7a4a40]], st: 'aFaF1', yd: 'aFs1', en: 'aF1', base: ['tile', 0x5a4a44, 2] },
    15689: { ...HI, nf: 23, c: [['tile', 0xe4d8c0], ['tile', 0xd89458]], st: 'aF1OaF', yd: 'aF1s', en: 'aa1', pc: [0x3a3d42], base: ['stone', 0xd8c8a8, 2], wt: 0x2b3a5a },
    16014: p9(0xbcc0ba),
    16033: p9(0xc0c4c6),
    16057: { ...P9, nf: 10, c: [['panel', 0xecdca8], ['panel', 0xc8503c]], st: 'aMaMa', yd: 'aMsa', pc: [0xecebe6], belt: [[8, 0xc8503c, 2.4, 0.08]], base: ['panel', 0xc8683c, 1] },
    16135: { ...HI, nf: 25, c: [['tile', 0xe9e4dc], ['tile', 0xb04a4c], ['tile', 0xe0bc4a]], st: 'aGaG1a', yd: 'aGs2a', en: 'aa', pc: [0xe9ebec], base: ['tile', 0xc4705c, 2] },
    17890: b5(0xb0a288, { shop: 1, gh: 3.6, fas: [0x3f9a3a, 0x2b4a9a, 0x2f8a4a, 0xc4302c], signs: ['Электрика', 'Аптека'], ac: 0.15 }),
    12021: { nf: 4, fh: 5.5, gh: 6, c: [['tile', 0xe9e9e6], ['tile', 0xd86a30]], st: '==1F=', yd: '=1=', en: '=1', base: ['tile', 0x55585c, 1], signs: ['АУРА', 'familia'], shop: 0, par: 1.5 },
    10259: { ...HI, nf: 9, c: [['plain', 0xaeaaa8]], st: 'aQaF', yd: 'aQsa', en: 'aa', pc: [0xaeaaa8], base: ['tile', 0x9a7a6c, 1] },
    10371: { ...HI, nf: 20, c: [['tile', 0xe2dcc4], ['tile', 0x8a8f94], ['tile', 0xb8604e]], st: 'aR1O2aR', yd: 'aR1s', en: 'aR1', pc: [0xe9ebec], base: ['tile', 0xb8806a, 1] },
    10997: { ...HI, nf: 13, c: [['brick', 0xdccf9c], ['red', 0xa85a44]], st: 'aROa1', yd: 'aGsa', en: 'aa', pc: [0xdccf9c], base: ['red', 0xa85a44, 2] },
    10876: { ...HI, nf: 14, gh: 4.6, c: [['tile', 0xdcc8a4], ['tile', 0xc08070]], st: 'aF1O1Fa', yd: 'aF1s', en: 'aF1', pc: [0xc08070], base: ['tile', 0xb87a68, 3], shop: 1, fas: [0x8a4a40, 0xc4302c, 0x55585c], signs: ['Пятёрочка', 'Kuzina'] },
    10889: { ...HI, nf: 25, c: [['tile', 0xe6e4dc], ['tile', 0xe0b870]], st: 'aQaF1', yd: 'aQsa', en: 'aQ', pc: [0xe6e4dc, 0xe0b870], base: ['tile', 0xa08c78, 6] },
    10874: { ...HI, nf: 19, c: [['tile', 0xe2c48c], ['tile', 0x7a5a44]], st: 'aaO1Fa', yd: 'aOsa', en: 'aa', pc: [0x7a5a44], base: ['tile', 0x7a5a44, 1] },
    11220: { ...SL9, nf: 14, c: [['sil', 0xc0bcb4], ['red', 0xb86a54]], st: 'aG1aG', yd: 'aG1s', pc: [0xb86a54] },
    10832: { ...RB, nf: 11, c: [['red', 0xb85f48]], st: 'QaQa', yd: 'aGsa', en: 'aG', pc: [0xb85f48], base: ['stone', 0xd2c0a0, 1] },
    33224: { ...RB, nf: 9, gh: 4.4, c: [['red', 0xc4705c], ['sil', 0xc8c2b6]], st: 'Qa1G1a', yd: 'aG1sa', en: 'a=', pc: [0xc4705c], shop: 2, bf: 2, fas: [0xc8c4bc, 0x2f8a5a, 0x5a2a3a, 0x33363b], signs: ['Быстроном', 'Sushi Day'] },
    33196: { nf: 2, fh: 4.4, gh: 5, c: [['tile', 0xeef0f1], ['tile', 0xd8402e]], st: 'F=F1', yd: '==B', en: '=1', shop: 1, fas: [0xe9ebec, 0xd8402e], signs: ['Победа!', 'Академия Кофе', 'Мегастрой'], par: 1.6 },
    33112: { ...HI, nf: 18, gh: 4.2, c: [['tile', 0xddd8c4], ['tile', 0x6a3a48], ['tile', 0x9a9ea2]], st: 'FaF1aF2', yd: 'aF2s1', en: 'aF1', base: ['wood', 0xb0683a, 3], shop: 1, fas: [0x55585c, 0xe9ebec] },
    33075: { ...HI, nf: 24, c: [['tile', 0xecebe8], ['red', 0xa8644c]], st: 'a1F1a', yd: 'a1Gs', en: 'a1', pc: [0xa8644c] },
    33011: { ...HI, nf: 25, c: [['tile', 0xe6d2a8], ['tile', 0xc09468]], st: 'a1GGa1', yd: 'a1Gs', en: 'a1', pc: [0xb09478] },
    32315: p9(0xbfc1ba),
    32288: p9(0xc2c4bd, { pc: [0xb0aca0] }),
    32194: { ...HI, nf: 25, c: [['tile', 0xe6d2b0], ['tile', 0xd8804c]], st: 'aG1aG1', yd: 'aG1s', en: 'aG', pc: [0xe6d2b0] },
    32197: p9(0xc9c4b2, { pc: [0xb8a890], plinth: 0xb85a48 }),
    32191: p9(0xa3adac, { plinth: 0xc86a68 }),
    32178: { ...HI, nf: 27, c: [['tile', 0xe6e8ea], ['tile', 0x4f9a5a], ['tile', 0x6f7a86]], st: 'FF2aF1', yd: 'F1as2', en: 'F2a', base: ['tile', 0x3a3a3c, 1] },
    32164: { ...HI, nf: 26, c: [['tile', 0xe6e8ea], ['tile', 0xe8c838], ['tile', 0x8a949e]], st: 'FF2B1B1F', yd: 'F2as1', en: 'FB1', base: ['tile', 0x4a4a4e, 1] },
    32166: { ...HI, nf: 26, c: [['tile', 0xe6e8ea], ['tile', 0xd0383a], ['tile', 0x8a949e]], st: 'F2a1B1B1F2', yd: 'F2as1', en: 'F2B1', base: ['tile', 0x4a4a4e, 1] },
    28325: b5(0xc8b498, { nf: 5, c: [['brick', 0xc8b498], ['red', 0xb86a50]], st: 'aM1a', yd: 'aM1s', shop: 0 }),
    28328: b5(0xb8a488, { c: [['brick', 0xb8a488], ['red', 0xb0705a]], st: 'aM1a', yd: 'aM1s', shop: 1, gh: 3.6, fas: [0xb8c0b8, 0x2f8a4a, 0xe9e9e6, 0xd8603a], signs: ['Сбербанк', 'Аптека', 'МосОпт'] }),
    28302: b5(0xb0a08a, { c: [['brick', 0xb0a08a], ['red', 0xa87862]], st: 'aM1a', yd: 'aM1s', shop: 1, gh: 3.6, fas: [0x5a3a7a, 0x5a3a7a, 0x2b4a9a], signs: ['Бытовая техника', 'Рембыттехника', 'Автозапчасти'] }),
    28305: b5(0xae9c84, { c: [['brick', 0xae9c84], ['red', 0xa87862]], st: 'aM1a', yd: 'aM1s', shop: 1, gh: 3.6, fas: [0x7a2a5a, 0xc4302c, 0x33363b, 0x33363b], signs: ['Мокрый нос', 'Аптека'] }),
    28296: b5(0xb39c80, { c: [['brick', 0xb39c80], ['red', 0xb07a60]], st: 'aM1a', yd: 'aM1s', shop: 1, gh: 3.6, fas: [0xc4302c, 0x55585c, 0x5fb03a, 0x4a8ab0] }),
    28295: { ...SL9, nf: 5, c: [['sil', 0xd0c8b0]], st: 'aa', yd: 'aas', en: 'a', shop: 1, gh: 3.6, fas: [0x6fc030, 0x2b5ab0] },
    28290: b5(0xc9a884, { nf: 5, c: [['brick', 0xd0b48c], ['red', 0xc07c5c]], st: 'aa1a', yd: 'aM1s', shop: 1, gh: 4, fas: [0x2b6ad0], signs: ['ЧИТАЙ-ГОРОД'], bf: 1 }),
    28278: b5(0xc4ab84, { shop: 1, gh: 3.6, fas: [0xe0702a, 0xc4302c, 0x2b4aa8, 0xc4302c], signs: ['Ермолино', 'Быстроденьги', 'МТС'] }),
    28286: { nf: 4, fh: 4.2, gh: 4.4, c: [['tile', 0x8f8a8c]], st: 'FFFF', yd: '=B', en: 'F=', shop: 1, fas: [0x33363b, 0xc4302c, 0x2b4a9a, 0xe0702a], signs: ['АвтоМолл', 'Автозапчасти'], par: 1.2 },
    28222: b5(0xa89a86, { shop: 1, gh: 3.6, fas: [0x2b5ab0, 0x33363b, 0x2b5ab0] }),
    28210: { ...RB, nf: 12, c: [['red', 0xa86048]], st: 'aaMa', yd: 'aMsa', en: 'aa', pc: [0xb8b0a8], shop: 1, gh: 4.2, fas: [0x2a6a3a, 0x2a6a3a], signs: ['Мария-Ра'] },
    28221: b5(0x9f907c, { shop: 1, gh: 3.6, fas: [0x2b4a9a, 0x3a8ac0, 0x7a3a8a, 0x55585c], signs: ['Аптека'] }),
    28220: st7(0xeadca8, { nf: 5, shop: 0, st: 'aaaa', pv: 0, base: ['plain', 0xe2cf90, 1], gh: 3.3 }),
    8887: { ...HI, nf: 25, c: [['tile', 0xc85a48], ['tile', 0x4a5058], ['tile', 0xe6e6e4]], st: 'a1FF2a1', yd: 'aFs1', en: 'a1a', base: ['tile', 0xe6e6e4, 1] },
    8890: { ...HI, nf: 25, gh: 4.6, c: [['tile', 0x5a9ad0]], st: 'FFFF', yd: 'FFFF', en: 'FF', base: ['tile', 0x3a6ab0, 2], par: 1.5 },
    8905: p9(0xd8b0a0, { nf: 10, pc: [0xd2bc98], plinth: 0xb0604c }),
    9704: p9(0xd6b6a4, { nf: 10, pc: [0xd2bc98] }),
    9708: { ...SL9, nf: 13, c: [['sil', 0xc8917a]], st: 'aGa', yd: 'aGsa', en: 'a=', pc: [0x8f6a5c] },
    12034: { ...HI, nf: 22, c: [['tile', 0x4f4a4e], ['tile', 0xdcd6c8], ['tile', 0xc8a040]], st: 'FO1aF1O2F', yd: 'aO1s', en: 'Fa1', pc: [0xdcd6c8, 0x5a4a44], shop: 1, fas: [0xe9ebec, 0x5a3a34], signs: ['Skydent'] },
    11225: { ...t9(0xc4bcac), shop: 1 },
    11299: { ...HI, nf: 14, c: [['brick', 0xe9d6a4], ['brick', 0xd8955c]], st: 'aFaO1Fa', yd: 'aGsa', en: 'aa1', pc: [0xd8955c], cor: [0x6a4a3c, 0.8, 0.9] },
    11275: { ...SL9, c: [['sil', 0xcac8be]], st: 'aMaa', yd: 'aMsa', pc: [0xb0aca2] },
    11263: { ...HI, nf: 17, gh: 4.4, c: [['tile', 0xe2dcd2], ['tile', 0xe0a468], ['tile', 0x9a8278]], st: 'GaOaG1', yd: 'aO2s', en: 'aG', pc: [0x9a8278, 0xe2dcd2], base: ['tile', 0x5a3a34, 1], signs: ['RESIDENT'], shop: 1, fas: [0x5a3a34] },
    33247: p9(0xcac0aa, { pc: [0xd8d6cc] }),
    33244: { ...SL9, nf: 10, c: [['sil', 0xccc8ba], ['red', 0xc0664e]], st: 'a1QaV', yd: 'aQsa1', en: 'a1V', pc: [0xccc8ba], shop: 1, fas: [0x5fae5a, 0xb8442e], signs: ['Садовый'] },
    33245: { ...t9(0xb0a48e), st: 'aGaM', pc: [0x9a5a4c], shop: 1, gh: 3.8, fas: [0x4a3a30, 0x4a6a7a, 0xe0d2b0] },
    33133: p9(0xcfcfca, { nf: 10, plinth: 0xa85a50 }),
    33012: { ...HI, nf: 25, c: [['tile', 0xe4e2da], ['tile', 0x8a807a]], st: 'a1GGa1', yd: 'a1Gs', en: 'a1', pc: [0x9a9088] },
    32999: { ...HI, nf: 19, c: [['panel', 0xe2b8a8], ['panel', 0xf0d49a], ['panel', 0x5a4640]], st: 'aM1M2aM1', yd: 'aM1s', en: 'aM1', pc: [0xf0d49a, 0x5a4640], shop: 1, fas: [0x8a7a6a, 0x55585c], signs: ['Кафе Шашлычная'] },
    32282: { nf: 3, fh: 4.6, c: [['tile', 0xe2d8c0], ['tile', 0xc8806a]], st: '=F=1F', yd: '=B', en: '=1', shop: 0, base: ['tile', 0x7a6a5e, 1], par: 1.4, signs: ['HELP'] },
    32209: { ...HI, nf: 16, c: [['tile', 0xe0dcb8], ['tile', 0x7fae7a]], st: 'GG1a', yd: 'aG1s', en: 'aa1', pc: [0xe0dcb8, 0x8fb888], base: ['tile', 0x1f5a48, 2], shop: 0, signs: ['ЖИЛФОНД'] },
    28223: b5(0xab9d85, { shop: 1, gh: 3.6, fas: [0x2b4a9a, 0x55585c, 0x33463b, 0x33463b], signs: ['АлкоСтресс'] }),
    28232: b5(0xb8a884, { shop: 1, gh: 3.6, fas: [0x6a3a34, 0x2b6ab0, 0x55585c] }),
    28231: st7(0xf0cd80, { nf: 5, st: 'aaaa', pv: 0, gh: 3.3, fas: [0xd89a90, 0x33363b, 0xc4302c], base: ['plain', 0xe8c078, 1] }),
    28235: b5(0xa8a090, { shop: 1, gh: 3.6, fas: [0x2b7ab8, 0xe0b030, 0xc4302c, 0x55585c, 0x2b4a86] }),
    28152: { ...SL9, c: [['sil', 0xccd0cc]], st: 'aMaa', yd: 'aMsa', pc: [0x5a8a88], shop: 1, gh: 3.6, fas: [0x3a6ab0] },
    12091: { ...HI, nf: 26, c: [['plain', 0xf0ead8], ['plain', 0x8fb4d0]], st: 'aQaQ1', yd: 'aQsa', en: 'Oa', pc: [0xf0f1f1, 0x8fb4d0], base: ['plain', 0xa8d0e8, 4] },
    11295: { ...SL9, c: [['sil', 0xdac09a]], st: 'aaMa', yd: 'aMsa', pc: [0xc8b490], base: ['corr', 0xc0c2c0, 1], shop: 0 },
    11294: { ...HI, nf: 25, c: [['tile', 0xe2dac8], ['tile', 0x6a6a6c]], st: 'aaG1aG', yd: 'aGsa', en: 'aa1', pc: [0xe2dac8, 0x6a6a6c], base: ['tile', 0x6a6a6c, 1] },
    11276: { ...HI, nf: 25, c: [['tile', 0xd2c4b4], ['tile', 0x5a5452]], st: 'aaGG1a', yd: 'aGsa', en: 'aa1', pc: [0xd2c4b4], base: ['tile', 0x5a5452, 1] },
    11277: { ...HI, nf: 17, gh: 4.2, c: [['tile', 0xc8c4be], ['tile', 0x5f646c]], st: 'a1GG1a1', yd: 'aGs1', en: 'aa1', pc: [0x8fa4b4], base: ['tile', 0x5f646c, 4], shop: 1, fas: [0x3a4a6a, 0x5f646c] },
    11288: { ...HI, nf: 23, c: [['tile', 0xe9ebec], ['tile', 0x3a8ad8]], st: 'a1aM1a', yd: 'aM1s', en: 'aa1', pc: [0xe9ebec, 0x3a8ad8], base: ['tile', 0xe0d2bc, 5] },
    33270: p9(0xc8ccc8),
    33291: p9(0xdedcd4),
    33294: { ...HI, nf: 22, gh: 4.4, c: [['tile', 0xd8a05a], ['tile', 0xa8683c]], st: 'F1aaF1', yd: 'aas1', en: 'aF1', base: ['stone', 0xb88a60, 4], cor: [0xa8683c, 0.9, 0.8], par: 1.4 },
    33299: { ...HI, nf: 17, gh: 4.4, c: [['tile', 0xd8ccb8], ['tile', 0x9a4450]], st: 'GG1GG1', yd: 'aGs1', en: 'a1a', pc: [0x9a4450, 0xc8d0d4], base: ['tile', 0xc8bcaa, 2], shop: 1, fas: [0x55585c, 0xe0a030, 0xc4302c] },
    33316: { ...P9, nf: 10, c: [['panel', 0xd8d4cc], ['panel', 0x8a4a4c]], st: 'aMa1Ma', yd: 'aMsa1', pc: [0xc8bea8] },
    33319: { ...P9, nf: 10, c: [['panel', 0xd8d4cc]], st: 'aMaMa', yd: 'aMsa', pc: [0xc8bea8] },
    31740: p9(0xb4ad9c, { pc: [0xe0e0dc], plinth: 0xb06a5a }),
    11293: b5(0xb8b4a8, { nf: 9 }),
    33367: { ...RB, nf: 19, c: [['red', 0xc07c6c]], st: 'aGaG', yd: 'aGsa', en: 'aa', pc: [0xd2cabc] },
    33364: { ...RB, nf: 19, gh: 4, c: [['red', 0xb06a5a], ['tile', 0xdcd6cc]], st: 'aG1aG1', yd: 'aGsa', en: 'aa', pc: [0xdcd6cc], base: ['tile', 0x9aa4ae, 3] },
    33365: { nf: 4, fh: 3.6, c: [['brick', 0xe2c09a]], st: 'WW', yd: 'Ws', en: 'W', par: 0.7 },
    31695: p9(0xcdd0cc, { plinth: 0xc8505a }),
    27700: st7(0xe6c47e, { nf: 5, shop: 0, st: 'aaMa', pv: 0 }),
    27701: st7(0xeccb80, { nf: 5, shop: 0, st: 'aaaa', pv: 0, base: ['plain', 0xe0b0a4, 1] }),
    27677: st7(0xe0ac60, { nf: 5, st: 'aaMa', pv: 0, pc: [0xd8a058], fas: [0xd8a058, 0x6a5a50] }),
    27689: st7(0xeae6dc, { nf: 5, st: 'aaMa', pv: 0, base: ['plain', 0xe0c4b0, 1], fas: [0x7a5a50, 0x2f7a4a, 0x3fae4a, 0x2f7a4a], signs: ['Аптека'], cor: [0xe0b060, 0.9, 0.7] }),
    27691: st7(0xf0dfa0, { nf: 4, shop: 0, st: 'aaMa', pv: 0, base: ['plain', 0xe2bc68, 1] }),
    27278: st7(0xeedca2, { nf: 4, shop: 0, st: 'aaMa', pv: 0, base: ['plain', 0xe6bc5a, 1] }),
    12477: { ...RB, nf: 16, c: [['red', 0xc07860], ['tile', 0xe0b070]], st: 'aFO1Fa', yd: 'aF1s', en: 'aa', pc: [0x7a5a50], base: ['plain', 0xe6d6bc, 1] },
    12476: { ...HI, nf: 26, c: [['tile', 0xe6e0d0], ['tile', 0x55565c]], st: 'aF1Q1Fa', yd: 'aQ1s', en: 'aa1', pc: [0x55565c], base: ['tile', 0x6a6a70, 1] },
    33516: { ...HI, nf: 14, gh: 4.6, c: [['tile', 0xe6e2de]], st: 'aaaa', yd: 'aas', en: 'a', base: ['tile', 0xc8b0a8, 1], shop: 1, fas: [0xd0ccc8, 0xe6e2de], signs: ['ПРАКТИК', 'Стоматология'], par: 1.4 },
    33589: { nf: 9, fh: 3.3, gh: 4.4, c: [['tile', 0xb0b4b2], ['brick', 0x6a605a]], st: 'BB1', yd: 'BBs', en: '=', shop: 1, fas: [0x2b3a8a], par: 1 },
    12464: { ...HI, nf: 17, gh: 4.4, c: [['tile', 0xdcd8cc], ['tile', 0xa8b8c8]], st: 'aaaF1', yd: 'aas', en: 'a=', base: ['tile', 0x9a7a74, 5], par: 1.6 },
    12533: { ...HI, nf: 18, gh: 4.2, c: [['red', 0xc06040], ['tile', 0x4a3a38]], st: 'Fa1F1aF', yd: 'aF1s', en: 'aF', base: ['tile', 0x5a4a44, 1], shop: 1, fas: [0x3a3436, 0x55585c] },
    33876: { ...HI, nf: 14, c: [['panel', 0xe0d6c4], ['panel', 0x2b5ac0]], st: 'M1aO1aG', yd: 'aM1s', en: 'aa', pc: [0x2b5ac0, 0xe0d6c4] },
    33429: { ...P9, nf: 10, c: [['panel', 0xcac6c0], ['panel', 0xc4a4a0]], st: 'aM1aMa', yd: 'aMsa1', pc: [0xc4beb0] },
    33435: p9(0xe0e2de, { pc: [0xb08a5c] }),
    33455: { ...P9, nf: 10, c: [['panel', 0xc4c0bc], ['panel', 0xc4a8a4]], st: 'aM1aMa', yd: 'aMsa1', pc: [0xc4beb0] },
    33602: { ...HI, nf: 9, gh: 4.6, c: [['brick', 0xf0ddb0], ['brick', 0xd89a70]], st: 'OQOF1', yd: 'aQsa', en: 'aO', pc: [0x33363b], base: ['stone', 0xc8b494, 1], shop: 1, fas: [0xc8b494, 0x5a4a44], signs: ['Мастерская цвета'], wt: 0x33363b },
    33582: st7(0xecd9a2, { nf: 5, shop: 0, st: 'aaMa', pv: 0, base: ['plain', 0xe2cc92, 1] }),
    12542: { ...SL9, nf: 14, c: [['sil', 0xd8ccbc], ['red', 0xb88670]], st: 'a1OaRa1', yd: 'aRs1', en: 'aO', pc: [0xd8ccbc] },
    33620: { ...RB, nf: 11, c: [['red', 0xb86a54], ['brick', 0xe6c894]], st: 'aaG1aG1', yd: 'aG1s', en: 'aa', pc: [0xe6c894], base: ['brick', 0xd8a878, 2], shop: 0, signs: ['Октябрьская'] },
    30442: p9(0xcfccc4, { nf: 10 }),
    30436: st7(0xd2b888, { nf: 5, shop: 0, old: 1, st: 'aaaa', pv: 0 }),
    30452: { nf: 3, fh: 4, c: [['old', 0xd8bc8c]], st: 'W', yd: 'Ws', en: 'W', roof: 'hip', rise: 0.15, par: 0.4 },
    33700: { ...HI, nf: 25, c: [['tile', 0xe0dcd6], ['tile', 0xa8a4a0]], st: 'aG1aG', yd: 'aGsa', en: 'aa' },
    10168: { nf: 4, fh: 4, par: 0, c: [['stone', 0xddd0b4]], st: '', shop: 0 },
    10165: { nf: 2, fh: 5.4, par: 0, c: [['red', 0xd58d78]], st: '', shop: 0, signY: 4.3 },
    10177: { nf: 3, fh: 4.3, par: 0, c: [['plain', 0xe9e2d2]], st: '', shop: 0 },
    10079: { nf: 2, fh: 3, par: 0, c: [['plain', 0xf2f1ec]], st: '', shop: 0 },
    10178: { nf: 3, fh: 4, c: [['plain', 0xe9e2d2]], st: '=a=', yd: '=a=', en: '=', par: 0.8 },
    10157: { nf: 4, fh: 4, c: [['plain', 0xc4553f]], st: 'W', yd: 'Ws', en: 'W', par: 1.2, dep: 0.3 },
    10160: { nf: 4, fh: 4, gh: 4.6, c: [['plain', 0xb4b5b3]], st: 'B', yd: 'B', en: 'B', par: 1.4, base: ['plain', 0xa9aaa8, 1] },
    10169: st7(0xc2b698, { nf: 8, c: [['stone', 0xc2b698]], shop: 0, st: 'aaMa', pv: 0, base: ['stone', 0xa89c84, 1], roof: 'flat' }),
    10176: st7(0xc2b698, { nf: 7, c: [['stone', 0xc2b698]], shop: 0, st: 'aaMa', pv: 0, base: ['stone', 0xa89c84, 1] }),
    10170: st7(0xbcae92, { nf: 7, c: [['stone', 0xbcae92]], shop: 0, st: 'aaMa', pv: 0, base: ['stone', 0xa89c84, 1] }),
    10167: { nf: 6, fh: 3.8, gh: 4.4, c: [['stone', 0xb4b1ab]], base: ['granite', 0xa09c96, 1], st: 'a', yd: 'aas', en: 'a', cor: [0xb4b1ab, 1.2, 0.9], par: 1 },
    5208: { nf: 3, fh: 4.4, par: 0, c: [['plain', 0xb9b6ab]], st: '', shop: 0, signY: 4.7 },
    5209: { nf: 1, fh: 4.3, par: 0, c: [['plain', 0xf2f1ec]], st: 'B', shop: 0 },
    10213: { nf: 4, fh: 3.5, par: 0, c: [['tile', 0xb3a896]], st: '', shop: 0, signY: 8.2 },
    10212: { nf: 2, fh: 3.3, c: [['brick', 0xb8573c]], st: 'a', yd: 'a', en: 'a', roof: 'hip', rc: 0x7a3424, shop: 0 },
    9794: { nf: 3, fh: 4.7, par: 0, c: [['tile', 0xdedfdc]], st: '', shop: 0, signY: 4.6 },
    9795: { nf: 2, fh: 3.9, c: [['tile', 0x8d9296], ['plain', 0xa8502f]], st: '=B1=', yd: '=', en: '=', par: 0.6, shop: 0 },
    13866: { nf: 3, fh: 3.8, par: 0, c: [['tile', 0xd3c8b2]], st: '', shop: 0, signY: 4 },
    4928: { nf: 3, fh: 4.4, par: 0, c: [['plain', 0x62bf9f]], st: '', shop: 0, signY: 4.8 },
    4932: { nf: 3, fh: 4.4, par: 0, c: [['plain', 0xc9dcc9]], st: '', shop: 0, signY: 3.8 },
    4952: { nf: 4, fh: 4.2, par: 0, c: [['tile', 0xeeefec]], st: '', shop: 0, signY: 5.4 },
    4954: { nf: 25, fh: 2.95, c: [['pan2', 0xdedbd2]], st: 'k', yd: 'k', en: 'k', roof: 'flat', par: 1.6, shop: 0 },
    4953: { nf: 2, fh: 4.4, c: [['plain', 0x8b7467]], st: 'F', yd: 'B', en: 'F', par: 2.2, shop: 0 },
    4947: { nf: 11, fh: 3.7, c: [['tile', 0x6f7f8c]], st: 'F', yd: 'F', en: 'F', ct: 1, bf: 0, roof: 'flat', par: 1.4, shop: 0, signs: ['Лига Капитал'] },
    4946: { nf: 3, fh: 3.8, c: [['tile', 0x4c5258], ['tile', 0x9a3a34]], st: 'FF=', yd: 'B=', en: 'F', par: 1, shop: 1, gh: 4.2, fas: [0xb8342e, 0x2f3338, 0xd07a2c] },
    4958: { nf: 2, fh: 4.8, c: [['plain', 0xf0f1f0], ['plain', 0x5b86b0]], st: 'B', yd: 'W', en: 'B=', base: ['plain', 0x5b86b0, 0], cor: [0xf6f6f4, 0.7, 0.4], par: 1.2, shop: 0 },
    4959: { ...RB, nf: 5, fh: 3.1, c: [['red', 0x9a6a52]], st: 'aaMa', shop: 0 },
    4956: { nf: 1, fh: 3.5, c: [['plain', 0x6fae8c]], st: 'F', yd: 'F', en: 'B', roof: 'flat', par: 0.3, shop: 1, gh: 3.4, fas: [0x2f7a52, 0x3a8a5e] },
    4957: { nf: 1, fh: 3.5, c: [['plain', 0xdfe3e6]], st: 'F', yd: 'B', en: 'B', roof: 'flat', par: 0.9, shop: 1, gh: 3.4, fas: [0x27408c], signs: ['Кассово-диспетчерский пункт'] },
    4934: { nf: 1, fh: 3.5, c: [['plain', 0x6fae8c]], st: 'F', yd: 'F', en: 'B', roof: 'flat', par: 0.3, shop: 1, gh: 3.4, fas: [0x2f7a52] },
    16328: { nf: 8, fh: 3.2, c: [['stone', 0xd2cdc2]], st: 'G', yd: 'G', en: '=W=', roof: 'flat', par: 1, shop: 0 },
    16327: { nf: 1, fh: 4.4, c: [['plain', 0xe6e3dc]], st: 'F', yd: 'B', en: 'F', roof: 'flat', par: 1, shop: 1, gh: 4.2, fas: [0xe6e3dc, 0xd9832e, 0xb8342e, 0xe6e3dc], signs: ['Эконом-цена', 'СМК'] },
    16332: { nf: 1, fh: 5, c: [['tile', 0xc4c5c3]], st: 'F=', yd: 'B', en: 'F=', roof: 'flat', par: 1.4, shop: 1, gh: 4.6, fas: [0xc4302c], signs: ['Monro', 'Обувь · Аксессуары'] },
    16292: { nf: 1, fh: 3, c: [['plain', 0xeef2f4]], st: 'F', yd: '=', en: '=', roof: 'flat', par: 0.5, shop: 1, gh: 2.9, fas: [0xd23a3a], signs: ['Инмарко'] },
    16293: { nf: 1, fh: 3, c: [['plain', 0x27509e]], st: 'B', yd: '=', en: 'B', roof: 'flat', par: 0.4, shop: 0 },
    16294: { nf: 1, fh: 3, c: [['plain', 0xdfe3e6]], st: 'F', yd: '=', en: '=', roof: 'flat', par: 0.4, shop: 1, gh: 2.9, fas: [0x3f9a86] },
    16298: { nf: 1, fh: 3, c: [['plain', 0xe8ecee]], st: 'F', yd: '=', en: '=', roof: 'flat', par: 0.5, shop: 1, gh: 2.9, fas: [0x2f7fc0], signs: ['Русский холод'] },
    16270: { nf: 1, fh: 3.2, c: [['plain', 0xd9d6cf]], st: 'F', yd: 'F', en: 'F', roof: 'flat', par: 0.5, shop: 1, gh: 3, fas: [0x3a2f2a] },
    16296: { nf: 1, fh: 3.8, c: [['plain', 0xd3d4d2]], st: 'F', yd: 'F', en: 'F', roof: 'flat', par: 0.6, shop: 1, gh: 3.6, fas: [0xb8342e, 0xd98a9a] },
    16269: { nf: 3, fh: 3.7, c: [['tile', 0x8a7264], ['tile', 0xc9b79c]], st: 'F=F', yd: 'B=B', en: 'F=', roof: 'flat', par: 1.2, shop: 1, gh: 4, fas: [0x2a2624, 0xb8342e, 0x2a2624] },
    // --- the wider kilometre, by street photographs of 2012-2021
    15027: p9(0xc9c2b2), 15045: p9(0xcbcdce), 16694: p9(0xc2c6c8, { nf: 10 }), 15039: p9(0xb0a391), 14215: p9(0xa9adb0), 16700: p9(0xb9bab8, { nf: 10 }), 15133: p9(0xc5cacd), 15138: p9(0xbdbbb1), 15193: p9(0xd0cbbe), 13881: p9(0xcbccca, { nf: 10 }), 16691: p9(0xb7b4ab), 16688: p9(0xa4a199), 16681: p9(0xadadaa), 15914: p9(0xc0b79b), 15139: p9(0xb0aa99), 16692: p9(0xcfcfca, { nf: 5 }), 15137: p9(0xc8c6bc), 13883: p9(0xc5c5ca, { nf: 10 }), 15891: p9(0xbcbfbd), 16471: p9(0xafab9e), 15960: p9(0xc5c8ce), 16815: p9(0xbccab9),
    16676: p9(0xcac5b4, { fl: 0xa87868, plinth: 0x9a3a2e, canc: 0xa8322c }), 16698: p9(0xc0c9d2, { nf: 10, fl: 0xb08a80 }), 16680: p9(0xc0bbb1, { c: [['panel', 0xc0bbb1], ['panel', 0x958a7f]], st: 'aM1aas1M', yd: 'aM1as1aM' }), 15025: p9(0xdfe4ea, { nf: 10, c: [['panel', 0xe2e6ea], ['panel', 0x4a78bc]], st: 'aM1aaM1', yd: 'aM1s1aM' }),
    16730: { ...SL9, c: [['sil', 0xa2967c], ['sil', 0x8d826a]], st: 'aQGGak', pc: [0x8b8478, 0x9a917c], shop: 1, gh: 3.6, fas: [0x2f86a8, 0xe6e4de, 0x2f86a8], signs: ['Мир сварки'] }, 15890: { ...SL9, c: [['sil', 0xada186]], st: 'aMkaaM', yd: 'aMska', shop: 1, gh: 3.6, fas: [0xb8342e, 0xd8d4c8, 0x8a2a28] }, 14192: { ...SL9, c: [['red', 0xe2b4a0], ['sil', 0xd4d2ca]], st: 'aGk1Gk1', yd: 'aGs1Gk1', pc: [0xc9b7a4] }, 15182: { ...SL9, c: [['red', 0xd09a86], ['panel', 0xdcdcd8]], st: 'aGGk1', yd: 'aGs1G', pc: [0xe0e0dc], pl: 'plain' },
    15141: { ...SL9, nf: 12, c: [['sil', 0xc9c7be], ['red', 0xd3a08e]], en: '', fc: { e: 1 }, st: 'aGGa', yd: 'aGsG', pc: [0xb9b6ac] }, 15912: { ...SL9, nf: 14, c: [['red', 0xd59c8a], ['sil', 0xbcb7ab]], st: 'aGaaG1', yd: 'aGs1aG', pc: [0x9f9a91] }, 15894: { ...RB, nf: 10, c: [['red', 0xeaab98]], st: 'aGaaG', yd: 'aGsaG', pc: [0xeceae6], pl: 'siding' },
    16373: t9(0xd2cdbe), 16371: t9(0xb5afa1), 16370: t9(0xb0ada6), 16350: t9(0xc8c2b4),
    16369: { ...RB, nf: 19, c: [['red', 0xd69782]], fl: 0xcfae82, st: 'aVaaGa', yd: 'aVsaG', en: 'aa', pc: [0xd8b67c], pv: 1, slab: 0xd8b67c }, 16437: { ...RB, nf: 17, c: [['red', 0xd99c86], ['brick', 0xdcc79c]], st: 'aG1aV1', yd: 'aG1sa', en: 'aV1', pc: [0xdcc79c, 0xdcc79c], pv: 1, base: ['tile', 0xa8a49c, 1] }, 17642: { ...RB, nf: 27, c: [['red', 0xe8ae92], ['tile', 0x9aa0a8]], st: 'a1Ga1a', yd: 'a1Gsa', en: 'a1G', pc: [0xc98a70] }, 15905: { ...RB, nf: 27, c: [['red', 0xd89986]], st: 'aGFGa', yd: 'aGsF', en: 'aF', ct: 1 },
    16365: { ...RB, nf: 14, c: [['red', 0xe6ad92], ['brick', 0xe4d3a8]], st: 'aQaGa1', yd: 'aGsQa1', pc: [0xc78468] }, 16364: { ...HI, nf: 17, c: [['plain', 0xd6cab2]], st: 'aGGGa', yd: 'aGsGa', en: 'aGa', pc: [0x8e3440], shop: 1, fas: [0x8e2a34, 0xd6cab2], signs: ['Стоматология'] }, 16658: { ...RB, nf: 10, c: [['red', 0xdb9f8a]], st: 'aGGa', yd: 'aGsGa', bg: 'off', pc: [0x8a5a4c] }, 16898: { ...HI, nf: 14, c: [['plain', 0xe9ebea]], st: 'GGG', yd: 'GsG', en: 'aG', pc: [0xf0f0ee] }, 16297: { ...HI, nf: 11, c: [['plain', 0xe4e6e6]], st: 'GG', yd: 'GsG', en: 'aG', pc: [0xeeeeec], shop: 1, fas: [0x2b2d31, 0x2b2d31, 0xb8342e] },
    15908: { ...HI, nf: 15, gh: 4.2, c: [['tile', 0xdfe6ee]], base: ['tile', 0x6b6e72, 2], st: 'FFFF-', yd: 'FFFF-', en: 'FF', ct: 1, shop: 2, fas: [0x5c5f63], bf: 2 }, 16252: { ...HI, nf: 26, c: [['tile', 0xb9c6d2]], st: 'FFFF', yd: 'FFFF', en: 'FF', par: 1.5 }, 13874: { ...HI, nf: 24, c: [['tile', 0xe6e4dc], ['tile', 0xcf9f58]], st: 'Faa1F', yd: 'aa1Fs', en: 'a1F', wt: 0x99999c, belt: [[8, 0xf0efe9, 0.8, 0.4], [16, 0xf0efe9, 0.8, 0.4]] }, 16729: { ...HI, nf: 10, gh: 4, c: [['stone', 0xd3c6ac]], base: ['stone', 0x8b8782, 2], st: 'FFaFaa', yd: 'aFas', en: 'F', ct: 1, wt: 0x88888c },
    16727: { ...HI, nf: 16, c: [['tile', 0xbba48a], ['tile', 0xe4d9c0]], base: ['tile', 0xe0d3b4, 2], st: 'aG1a1a', yd: 'aG1s', en: 'a1a', pc: [0xbba48a, 0xe4d9c0], fl: 0xe4d9c0 }, 16470: { ...HI, nf: 16, c: [['tile', 0xe6dfce], ['tile', 0xae9274]], base: ['tile', 0x84685e, 3], st: 'aG1aG1', yd: 'aG1sa', en: 'aG1', pc: [0xe6dfce, 0xb08d66], wt: 0x8a8480, bf: 1 }, 15259: { ...HI, nf: 25, gh: 4, c: [['tile', 0xd8d9d6], ['tile', 0x72777b], ['tile', 0xa4c639]], st: 'aa1Ga1a2', yd: 'a1Gsaa1', en: 'aa1a', pc: [0x9fa3a6], wt: 0x9a9a9c, base: ['tile', 0x5c5f63, 1] },
    15909: { ...HI, nf: 9, c: [['tile', 0xe6dbc4], ['tile', 0xb8503f]], base: ['tile', 0xb04a3c, 3], st: 'aR1aQ', yd: 'aRsa1', en: 'aQ', pc: [0xe6dbc4], slab: 0xe6dbc4, bf: 1 }, 15069: { ...HI, nf: 7, c: [['plain', 0xcdc8be]], base: ['stone', 0xa9a196, 2], st: 'aVaG', yd: 'aVsa', en: 'aV', pc: [0xcdc8be], pv: 1, cor: [0x55433c, 0.8, 0.3] },
    16291: st7(0xb9aa8a), 16272: st7(0x9a9180), 16295: st7(0xa5a8ab), 16285: st7(0xa8966f), 16286: { nf: 8, fh: 3.1, gh: 3.8, c: [['panel', 0xd8d8d2], ['brick', 0xa06a55]], st: 'AAA', yd: 'AAs', en: '', fc: { e: 1 }, ac: 0.2, par: 0.8 }, 16299: b5(0xa39d92, { nf: 8, st: 'akMkaa', shop: 1, gh: 4, fas: [0xc4302c, 0xf0c020, 0x5a5f66, 0x27408c, 0x3aa54a] }), 16282: { nf: 10, fh: 3, c: [['panel', 0xbcc2c7], ['brick', 0x7f8082]], st: 'AAa1', yd: 'AAs1', en: '=k=', fc: { e: 1 }, ac: 0.15, par: 0.8 },
    17695: { nf: 7, fh: 4, c: [['tile', 0xe2e6e9]], st: 'BBB', yd: 'BBB', en: 'B', base: ['tile', 0x8a9096, 1], wt: 0x8a93a8, par: 1.2, belt: [2, 3, 4, 5, 6].map(f => [f, 0x31456e, 0.7, 0.06]) },
    16816: b5(0xb4ab93), 15848: b5(0xb9b3a4), 15865: b5(0xa49b8a), 17662: b5(0xc2bba9), 16363: b5(0xbdb098), 15859: b5(0xb6ae96), 15867: b5(0xd5d1c6), 16317: b5(0xd8d3c4), 16316: b5(0xbaaf99), 16731: b5(0xb8b2a5), 17660: b5(0xa69d8b), 17661: b5(0xbdb8ab), 17690: b5(0xb2b4b2), 16742: b5(0xa39a8b), 16842: b5(0xc1b9a8), 17653: b5(0xaba18f), 17654: b5(0xc4b49b), 16356: b5(0xaea89c, { nf: 4, base: ['red', 0xb08a7c, 1] }), 15882: b5(0xcfa76e, { nf: 6, c: [['brick', 0xd3aa74], ['sil', 0xbfb199]], st: 'aaMa1a1' }), 15863: b5(0xc6b990, { nf: 6, shop: 1, gh: 3.7, fas: [0x26282c, 0x3f9d46, 0xe2e2de, 0x2b4a86] }),
    16869: b5(0xb1a996, { shop: 1, gh: 3.5, fas: [0xe0d4b4, 0xe0d4b4, 0x3f8a5a] }), 16734: b5(0xc4b99c, { shop: 1, gh: 3.5, fas: [0xb8342e, 0xe6e4de, 0xb8342e] }), 16848: b5(0xa29c94, { shop: 1, gh: 3.5, fas: [0xb8342e] }),
    16844: br5(0x9a8074), 16315: br5(0xa88c80, { fh: 3.2, trim: 1 }), 16333: br5(0xc49177), 16867: br5(0xa08e7e), 16584: br5(0xae917c), 16266: br5(0xc08a76), 16273: br5(0xa38e7e), 16732: br5(0xb9ab94), 16845: br5(0xb6a18c), 17663: br5(0xb7a284, { st: 'aaaa', yd: 'aaas' }), 13882: br5(0xc2917c), 16868: br5(0xdfdacd), 16372: br5(0xdfdbd0), 17694: { ...BRK, nf: 5, c: [['plain', 0xe4d2ba]], old: 0 }, 16314: { ...BRK, nf: 5, c: [['plain', 0xc2bdb2]], fh: 3.2, trim: 1 }, 16874: { ...BRK, nf: 5, c: [['plain', 0xdccb98]] }, 16352: { ...BRK, nf: 5, c: [['plain', 0xd3ae68]] }, 15869: { ...BRK, nf: 5, c: [['brick', 0xc8ac74]] },
    16723: { ...RB, nf: 6, c: [['red', 0xd2917e], ['brick', 0xd9ae66]], base: ['panel', 0xa19c93, 1], st: 'aMaG1', yd: 'aMsa', en: 'aG1', pc: [0xe8e6e0, 0xd0925c] },
    17630: q5(0xd8d6ce, 'panel'), 16883: q5(0xd1d1ca, 'panel'), 17650: q5(0xc2bfb2), 16817: q5(0xadc39e), 15866: q5(0xbccbb1), 15872: q5(0xb8cfb9, 'panel'), 15967: q5(0xadb79f), 16893: q5(0xb7b190), 16881: q5(0xdcad7e, 'panel'), 16926: q5(0xcc9284), 16891: q5(0xbd916e), 16892: q5(0xaf8172), 16334: q5(0xdabcad), 16339: q5(0xdcae9f), 15176: q5(0xe4d9d0, 'panel'), 16840: q5(0xb6b9bc), 16757: q5(0xb08a68), 16875: q5(0xb6826b), 16829: q5(0xc79050), 16758: q5(0xc8a097), 16876: q5(0xcd967a), 16832: q5(0xab9c8a), 16833: q5(0xa19688), 16469: { ...P5, c: [['plain', 0xe6e4dc], ['plain', 0xcf9058]], st: 'aMakM', yd: 'aMs1aMa' }, 16895: { ...P5, c: [['panel', 0xdaceac], ['panel', 0xa45546]], st: 'aM1aa1M', yd: 'aM1s1aM' },
    15858: { ...P5, nf: 6, c: [['panel', 0xe8e6de]], roof: 'flat', par: 0.8, shop: 1, gh: 3.8, fas: [0x2f9d4a, 0xe2e2de, 0xb8342e, 0xe2e2de] },
    16925: { ...BAR, nf: 3, c: [['old', 0xaeaca8]], roof: 'hip', rise: 0.2 }, 16901: { ...BAR, nf: 3, c: [['old', 0xb5b2aa]], roof: 'hip', rise: 0.2 }, 16905: { ...BAR, nf: 3, c: [['old', 0xb9b4a6]], roof: 'hip', rise: 0.2 }, 16904: { ...BAR, nf: 3, c: [['old', 0xb0a797]], roof: 'hip', rise: 0.2 }, 16902: { ...BAR, nf: 3, c: [['old', 0xc4bdac]], roof: 'hip', rise: 0.2 }, 16726: { ...BAR, nf: 3, c: [['plain', 0xdba48e]], roof: 'hip', rise: 0.2 }, 16759: { ...BAR, nf: 3, c: [['plain', 0xebdfcc]], roof: 'hip', rise: 0.2, trim: 1, old: 0 }, 15022: { ...BAR, nf: 4, fh: 3, c: [['plain', 0xe8dcae]], st: 'aka', yd: 'aks', roof: 'hip', rise: 0.2, old: 0 },
    15850: { ...KUP }, 15849: { ...KUP }, 15928: { nf: 4, fh: 3.2, gh: 3.8, c: [['plain', 0xe28a90]], base: ['plain', 0xa8444c, 1], st: 'a', yd: 'aas', en: 'a', trim: 1, cor: [0xf2ece4, 0.5, 0.5], belt: [[1, 0xf2ece4, 0.3]], roof: 'hip', rise: 0.25, rc: 0x4a3530, par: 0.4, chim: 0 },
    16810: { nf: 3, fh: 3.3, auto: 1, c: [['red', 0xe6a994], ['plain', 0xdcb26a]], st: 'W1WW', yd: 'W1Ws', en: 'W1W', roof: 'hip', rise: 0.36, rc: 0x7a4a34, par: 0.2, chim: 0, plinth: 0x6f625a }, 16749: { nf: 3, fh: 3.2, auto: 1, c: [['tile', 0xefede7], ['tile', 0xcf6a3a], ['tile', 0x4f8fc0], ['tile', 0x6f9a48], ['tile', 0xd9b63a]], st: 'W1WW2W4WW3', yd: 'WW3Ws1W2', en: 'W4W', par: 0.6 }, 16906: { nf: 2, fh: 3.3, auto: 1, c: [['plain', 0xdcd4da]], st: 'W', yd: 'Ws', en: 'W', par: 0.5 },
    15844: { nf: 4, fh: 3.3, c: [['tile', 0xe8eeec]], base: ['red', 0xb98a7c, 1], st: '=k=', yd: '=k=', en: '=', belt: [[2, 0x2f8a7a, 0.6, 0.06], [3, 0x2f8a7a, 0.6, 0.06]], par: 0.8 }, 15200: { nf: 4, fh: 3.2, gh: 4.6, c: [['plain', 0xe0d5b6]], base: ['tile', 0x63666c, 1], st: 'a', yd: 'aas', en: 'a', shop: 1, fas: [0x63666c], wt: 0xa9aeb8, par: 0.7, belt: [[2, 0xf0ebdc, 0.3]] },
    15128: { ...DG }, 15129: { ...DG }, 16304: { nf: 4, fh: 4, gh: 4.2, c: [['tile', 0xc09672]], base: ['tile', 0xd9dcde, 2], st: 'F=F', yd: '=B=', en: '=', shop: 1, fas: [0xc4302c, 0xc4302c, 0xe6e4de], par: 1.4, signs: ['Калина Центр', 'NOVEX'] },
    15889: { nf: 2, fh: 4.2, gh: 4.4, c: [['tile', 0xdfe2e4]], st: 'FF', yd: '=B', en: 'F', shop: 1, fas: [0x2f8a4a, 0x2b3f9c], cor: [0x2b3f9c, 1.1, 0.3], par: 1.4, signs: ['Спортмастер'] }, 15877: { nf: 2, fh: 4.4, gh: 4.4, c: [['tile', 0xe0e4e6]], st: 'FF', yd: '=B', en: 'F', ct: 1, shop: 1, fas: [0xe2e4e6, 0xc23a30, 0xe2e4e6, 0x2f8a4a], cor: [0xeef0f1, 0.9, 0.5], par: 1.2, signs: ['Океан'] },
    15026: { nf: 3, fh: 3.4, c: [['siding', 0x5f6265]], st: '=k=', yd: '=k=', en: '==', par: 0.6, base: ['red', 0xa8786a, 1], door: 0 }, 17689: { nf: 1, fh: 4, c: [['plain', 0xdcd8ca]], st: 'W', yd: 'W', en: '=', par: 0.6, roofx: 0, cor: [0x3f8a6a, 0.3, 0.3] }, 15083: { nf: 3, fh: 4, c: [['tile', 0xd2bf96]], st: 'FF-', yd: '=B=', en: 'F', ct: 1, shop: 1, fas: [0xb8342e, 0x26282c, 0xe0b43a, 0x2f9d4a], par: 1.4 },
    16661: { nf: 2, fh: 4, c: [['tile', 0x2b3f74]], base: ['tile', 0xe6e6e2, 1], st: 'F', yd: '==B', en: '=', shop: 1, fas: [0x2b3f74, 0xe6e6e2, 0x2b3f74], par: 0.8 }, 16712: { nf: 3, fh: 3.4, c: [['tile', 0x3f78c0]], base: ['red', 0xc08a7a, 1], st: 'F', yd: '=B=', en: 'F', ct: 1, cor: [0x2f6fc0, 0.8, 0.2], par: 1 }, 16284: { nf: 3, fh: 3.4, c: [['tile', 0xacaeb1]], st: 'FF-', yd: 'BaB', en: 'F', par: 0.8 },
    16381: { nf: 3, fh: 3.4, c: [['brick', 0xddd0c3]], st: 'A-', yd: 'A-s', en: 'A', roof: 'hip', rise: 0.34, rc: 0x4f3a30, par: 0.2, chim: 0, wt: 0x8a7a70 }, 15066: { nf: 3, fh: 3.2, c: [['tile', 0x9a9da2], ['tile', 0xd2d4d6]], st: 'gk1gk', yd: 'gk1gk', en: 'k=', par: 0.6, gate: 2, door: 0 }, 15888: { nf: 2, fh: 3.8, c: [['tile', 0xdcb868]], st: 'W', yd: 'W', en: 'W', wt: 0x77777a, par: 0.7, cor: [0xa8503c, 0.3, 0.2] }, 16288: { nf: 2, fh: 3.4, c: [['plain', 0xa86656]], st: '=k=', yd: '=k=', en: '=', par: 0.5 }, 15018: { nf: 1, fh: 4.4, c: [['sil', 0xb6ae98]], st: 'a', yd: 'aa=', en: '=', cor: [0xb2b1ab, 0.7, 0.6], par: 0.6, roofx: 0 }, 15064: { nf: 1, fh: 0.6, c: [['plain', 0xf0f1f2]], st: '', yd: '', en: '', roof: 'dome', dh: 11, door: 0, par: 0 },
    16634: { ...RB, nf: 19, gh: 4, c: [['red', 0xecb296], ['brick', 0xd9ae66], ['plain', 0xd8c79c]], st: 'aV0aG1a1Q0aG1', yd: 'aG1sV0a', en: 'a1Ga1', pc: [0xc9c6bd, 0xd0a45e], pl: 'plain', base: ['plain', 0xd8c79c, 2], shop: 2, fas: [0xd9c79c, 0xe6d9b4, 0x2f6e8c], bf: 2, slab: 0xcfc6b2 },
    16441: { ...P9, c: [['panel', 0xcdcdc8], ['red', 0xd6a592]], st: 'aMaks1aM', yd: 'aMaks1aM', cor: [0x96483a, 0.8, 0.06], plinth: 0x8a4a3e }, 16443: { nf: 1, fh: 4.7, c: [['red', 0x9c8074]], st: '=D=', yd: '=D=', en: '==', plinth: 0x3f86b8, par: 0.2, roofx: 0, door: 0 },
    16466: { ...HI, nf: 16, c: [['tile', 0xd9cdb2], ['tile', 0x93816f]], st: 'aG1a1aG', yd: 'aGsG1a', en: 'aG1', pc: [0xd9cdb2, 0x7d6b5c] },
    15158: { ...RB, nf: 16, c: [['red', 0xefb9a2], ['brick', 0xdcc79a]], base: ['panel', 0xa9a39a, 1], st: 'aGaV1a', yd: 'aG1saG', en: 'aGa', fl: 0xd9c8ac, ac: 0.2, pv: 1 },
    16495: { ...RB, nf: 18, gh: 4, c: [['red', 0xeab394], ['brick', 0xe0cc96]], base: ['plain', 0xdcc58c, 2], st: 'aQa1Ga', yd: 'aGsQa1', en: 'aQa', shop: 2, fas: [0xe2cf9a, 0x2b4a86, 0xe2cf9a], bf: 2, slab: 0xd9cdb4 },
    16487: { ...HI, nf: 26, c: [['plain', 0xefede7]], st: 'aGGa', yd: 'aGsGa', en: 'aGa', pc: [0xa83a30], slab: 0xe9e4da }, 16488: { ...HI, nf: 24, c: [['plain', 0xe8dfc6]], st: 'aGaRGa', yd: 'aGsOa', en: 'aGa', pc: [0x8e2f2c], slab: 0xe8dfc6 },
    15153: { nf: 4, fh: 3.3, c: [['tile', 0xeae6d6]], base: ['red', 0xd49a8a, 1], st: 'BB', yd: 'BB', en: 'B', par: 0.9, plinth: 0x8a4a3e, dep: 0.25 }, 16496: { nf: 1, fh: 2.6, c: [['red', 0xb08a7c]], st: '==', yd: '==', en: '=', par: 0.5, roofx: 0, door: 0 },
    15150: { ...RB, nf: 9, c: [['red', 0xd9a48e]], st: 'aaQaRa', yd: 'aGsaRa', en: 'aa', pc: [0xa35a46], slab: 0xa89488 }, 15149: { ...RB, nf: 9, c: [['red', 0xe2ad9c]], st: 'aaGaRa', yd: 'aGsaOa', en: 'aa', pc: [0xb06a58] },
    16399: { ...HI, nf: 10, gh: 3.6, c: [['stone', 0xe4d8b8], ['tile', 0x77757a]], base: ['stone', 0xc9bfa6, 1], st: 'a1aGa', yd: 'aGsa1a', en: 'a1a', bg: 'cur', pc: [0x4a4a50], wt: 0x6a6460, rev: 0x4a4644, dep: 0.25, belt: [[3, 0xd8ccac, 0.4, 0.2], [8, 0xd8ccac, 0.4, 0.2]], cor: [0xd8ccac, 0.6, 0.4], slab: 0xcfc4a8 },
    16435: { nf: 5, fh: 3.2, c: [['tile', 0xa9bccf]], st: 'FFFF', yd: 'FFFF', en: 'FF', ct: 1, par: 1, fas: [0x2f6fb8], shop: 1 }, 16493: { nf: 4, fh: 3.3, c: [['tile', 0xd2c6a8]], st: 'FFF-', yd: 'FF-', en: 'F', ct: 1, bf: 1, par: 1 },
    16438: { ...BRK, nf: 5, fh: 3, c: [['red', 0xd8a294]], st: 'aGaakGa', yd: 'aGsaGa', pc: [0xe9e6de], pl: 'siding', rc: 0x8d9196, old: 0, plinth: 0x7a4a40 }, 16439: { ...BRK, nf: 5, fh: 3, c: [['red', 0xd3998a]], st: 'aVaGa', yd: 'aVsGa', pc: [0xa85a4a], pl: 'brick', pv: 1, rc: 0x7f868c, old: 0, plinth: 0x7a4a40, canc: 0x33302e },
    16427: { ...BRK, nf: 5, c: [['sil', 0xb0aa9c]], gh: 3.5, shop: 1, fas: [0x33463f, 0x33463f, 0x7d9c50, 0xd2b63a], signs: ['Администрация', 'Прокат'] }, 16430: { ...BRK, nf: 5, c: [['sil', 0xc6c1b2]] }, 16433: { ...BRK, nf: 5, c: [['sil', 0xbab5a9]] },
    16389: { ...HI, nf: 14, gh: 3.8, c: [['tile', 0xeeeeea], ['tile', 0xccb68e]], base: ['brick', 0xa87c5c, 4], st: 'aa1Ga', yd: 'aGsa1a', en: 'aa1', pc: [0xe6e6e2], wt: 0x77777c, rev: 0x55555a, belt: [[4, 0xd8c49c, 0.5, 0.3]], bf: 4, slab: 0xe6e6e2 },
    16390: { ...HI, nf: 10, gh: 3.8, c: [['red', 0xcf8f7e], ['brick', 0x8f7a60]], st: 'B1WB', yd: 'WsB1', en: 'B', wt: 0x8a8a8c, dep: 0.35, cor: [0xb06a58, 0.5, 0.3] }, 16400: { nf: 3, fh: 3.3, c: [['red', 0x9a7468]], st: 'W-W', yd: 'W-W', en: 'W', wt: 0x55555a, rev: 0x4a3a34, dep: 0.35, cor: [0x7d5648, 0.4, 0.2], par: 0.7 },
    16467: { ...P5, c: [['pan2', 0xc9a878]] }, 16468: { ...P5, c: [['panel', 0xd3d4d2]] }, 16475: { ...BRK, nf: 5, c: [['plain', 0xd8bf72]], fc: {} }, 16476: { ...BRK, nf: 5, c: [['brick', 0xe0be62]], st: 'aMkaaMk' },
    16483: { ...RB, nf: 14, c: [['red', 0xf0b394], ['brick', 0xdcc79a]], fl: 0xe4d4b4, st: 'aGaaRa', yd: 'aGsaGa', en: 'aRa', pc: [0xcfa060], slab: 0xcfa060 }, 16482: { ...HI, nf: 18, c: [['brick', 0xe2a684]], fl: 0xeadfce, st: 'aVaG', yd: 'aGsVa', en: 'aVa', pc: [0xe2a684], pl: 'brick', pv: 1, shop: 0 },
    16419: { ...BRK, nf: 5, c: [['panel', 0xe2e2de], ['sil', 0xbcae94]], fc: { e: 1 }, en: '' }, 16436: { nf: 3, fh: 3.2, c: [['red', 0xd09c8c]], st: 'aa', yd: 'aas', en: 'a', par: 0.7 },
    15168: { ...P9, c: [['panel', 0xb89c74]], ac: 0.05 }, 16576: { ...RB, nf: 19, c: [['red', 0xd99f8c]], fl: 0xdcc9a4, st: 'aVaaV', yd: 'aVsaG', en: 'aa', pc: [0xd6bf8e], pl: 'brick', pv: 1, slab: 0xd6bf8e },
    16641: { ...BAR, nf: 3, c: [['old', 0x857e74]], st: 'a', yd: 'aas', en: 'a', roof: 'hip', rise: 0.2, rc: 0x5e3a30, trim: 1, old: 0, cor: [0x6d675e, 0.4, 0.4] }, 16639: { ...BAR, nf: 2, fh: 3.4, c: [['old', 0x9a9084]], st: 'aa', roof: 'hip', rise: 0.18, old: 0, gh: 3.7, shop: 1, fas: [0x2f6fb0, 0xc9cdd2, 0xe6e4de], signs: ['Крепёж', 'Инструмент'] },
    15157: { ...SL9 }, 15154: { ...SL9, c: [['sil', 0xcac6ba], ['red', 0xe8bda8]] }, 15159: { ...SL9, c: [['sil', 0xb3aa9a], ['red', 0xd8a894]] }, 15166: { ...P9, c: [['panel', 0xb4b2ac]], st: 'aGaaGa', pc: [0xd8d6cf] },
    16402: { ...BRK, nf: 5, c: [['brick', 0xebe8e0]] }, 16401: { ...BRK, nf: 5, c: [['brick', 0xe6e2d8]] }, 16420: { ...BRK, nf: 5, c: [['brick', 0xe9e4d8]] }, 16425: { ...P5, c: [['panel', 0xb3a284]] },
    16348: { ...P5, c: [['pan2', 0xb0604a]], plinth: 0x7a4036 }, 16777: { ...P5, c: [['pan2', 0xb39a74]], plinth: 0x5d82a6 }, 16779: { ...P5, c: [['pan2', 0xb88a68]] }, 16780: { ...P5, c: [['pan2', 0xb9b09a]] }, 16776: { ...P5, c: [['pan2', 0xb0a48c]] }, 16768: { ...P5, c: [['pan2', 0xb39a78]] },
    16839: { ...P5, c: [['pan2', 0xb8ab8e]] }, 16837: { ...P5, c: [['pan2', 0xb4a88e]] }, 16836: { ...P5, c: [['pan2', 0xaa9a86]] }, 16756: { ...P5, c: [['pan2', 0xb0866c]] }, 16754: { ...P5, c: [['pan2', 0x8f9cac]] },
    16378: { ...RB, nf: 14, c: [['red', 0xc99484]], st: 'aGGa', yd: 'aGsGa', pc: [0xa8604f] }, 16379: { ...PAN, nf: 9, c: [['sil', 0xaea28a]], st: 'GGaG', yd: 'GGsG', en: 'k=k', pc: [0x9d9488, 0x9d9488] }, 16368: { ...RB, nf: 14, c: [['red', 0xf4cbb8], ['brick', 0xe6d3ac]], st: 'aQa1Q1', yd: 'aQsa1a', pc: [0xb9705c, 0xe0cba4], cor: [0x6e3530, 0.9, 0.35] },
    15151: { ...RB, nf: 16, gh: 4, c: [['red', 0xf0b8a0], ['brick', 0xdfd4b8]], base: ['tile', 0xb9bcbf, 2], st: 'aG1G1aQ1', yd: 'aG1saG1', en: 'aG1', pc: [0xdfd4b8, 0xd8cbac], pl: 'brick', shop: 2, fas: [0xe9ebec, 0x33363b, 0xc8452e], bf: 2 },
    15161: { nf: 1, fh: 4.4, c: [['red', 0xc2978a]], st: 'gg', yd: 'gg', en: '==', gate: 0, par: 0.6, roofx: 0, door: 0 }, 16556: { nf: 3, fh: 3.1, c: [['plain', 0xe9e2cf]], st: 'a', yd: 'aas', en: 'a', roof: 'hip', rise: 0.2, rc: 0x8d7a5c, par: 0.3 },
    16422: { nf: 3, fh: 3, c: [['brick', 0xeadcba], ['red', 0xeeb49c]], st: 'a1a1aaa1', yd: 'a1as', en: 'a1', roof: 'hip', rise: 0.25, rc: 0x2f7a5c, par: 0.3, wt: 0xb0aca4, canc: 0x2f7a5c },
    16558: { ...BAR, nf: 3, c: [['plain', 0x8f9196], ['plain', 0xe2dac4]], fc: { e: 1 }, st: 'a', yd: 'aas', en: 'ak', roof: 'hip', rise: 0.2, belt: [[2, 0x44464a, 0.4, 0.15]], plinth: 0x4a4b4e, pipe: 0xb9bcbf, old: 0, trim: 1 },
    15072: { nf: 5, fh: 3.3, gh: 4, c: [['tile', 0xdfe1e2]], st: 'FFBFF', yd: '=B=', en: 'F', ct: 1, shop: 1, fas: [0xd8dadb, 0x33363b, 0xc23a30, 0x2b4a86], par: 1.4, signs: ['Пятёрочка', 'RBT.ru', 'Бизнес Букет'] },
    16417: { nf: 17, fh: 3, c: [['brick', 0xd9b276], ['red', 0xe6ad98]], st: 'aO1Ga', yd: 'aGsO1', en: 'aGa', pc: [0xa8604e, 0xa8604e], pl: 'brick', ac: 0.2, par: 1.2 },
    16414: { nf: 1, fh: 4.8, c: [['plain', 0xcdb07e]], st: 'W', yd: '=W', en: 'W', shop: 1, fas: [0xe0a23a, 0x2f7a4c, 0xe0c88e], par: 1.2, roofx: 0, signs: ['Сбербанк'] },
    16783: { ...RB, nf: 10, c: [['red', 0xe8a88c], ['brick', 0xdcab62]], st: 'Q1aQ', yd: 'aQsQ1', en: 'aQ', bg: 'off', pc: [0xc0694c, 0xdcab62], slab: 0xc07a58 }, 16781: { ...RB, nf: 10, c: [['red', 0xe8a88c], ['brick', 0xdcab62]], st: 'Q1aQ', yd: 'aQsQ1', en: 'aQ', bg: 'off', pc: [0xc0694c, 0xdcab62], slab: 0xc07a58 },
    16484: { nf: 1, fh: 5.6, c: [['red', 0xd49684], ['plain', 0x7a2028]], st: 'gg-', yd: 'gg-', en: '==', par: 0.5, roofx: 0, door: 0 }, 16479: { nf: 1, fh: 7, c: [['red', 0xc99a8a]], st: 'gg=', yd: 'gg=', en: '==', par: 0.6, roofx: 0, door: 0 },
    16596: { ...BAR, nf: 2, c: [['old', 0xb9b6ac]] }, 16604: { ...BAR, nf: 2, c: [['old', 0xdfd6bc]] }, 16605: { ...BAR, nf: 2, c: [['plain', 0xf2b92c], ['plain', 0xf0e2b4]], fc: { e: 1 }, roof: 'hip', rise: 0.2, old: 0, plinth: 0x77797c }, 16593: { nf: 2, fh: 3.3, c: [['tile', 0x8f6c5c]], st: 'B-', yd: 'B-', en: 'B', shop: 1, fas: [0x4a3a34, 0x6ab03a], par: 0.6 },
    15899: { ...RB, nf: 10, c: [['red', 0xd8a08c], ['panel', 0xcfccc2]], st: 'aG1a1G1k', yd: 'aG1saG1', en: 'k=k', pc: [0xcfccc2, 0xb9b6ac], pl: 'panel' }, 15897: { ...P9, c: [['panel', 0xc6bba0]], canc: 0xa8453a }, 15070: { ...P9, c: [['panel', 0xbdbab2]] }, 16416: { ...P9, c: [['panel', 0xa89a86]] },
    16481: { nf: 2, fh: 3.2, c: [['red', 0xc98c7c]], st: 'aa', yd: 'aa', en: 'a', roof: 'gable', rise: 0.3, rc: 0x7a2a2a, gc: 0x9a5546, par: 0.2, chim: 0 }, 16447: { nf: 2, fh: 3, c: [['red', 0xc98c7c]], st: 'aa', yd: 'aa', en: 'a', roof: 'gable', gc: 0x7a5238, par: 0.1, chim: 0 },
    16765: { nf: 3, fh: 3.3, c: [['sil', 0xd2cec4]], st: 'W', yd: 'Ws', en: 'W=', par: 0.6, cor: [0xb9b5ab, 0.25, 0.2] }, 16764: { ...BAR, nf: 3, c: [['plain', 0xc3ccd1]], st: 'a', yd: 'aas', en: 'a', roof: 'hip', rise: 0.2, old: 0, trim: 1 },
    16412: { nf: 1, fh: 4, c: [['red', 0xb89284]], base: ['old', 0xa08c76, 1], st: 'A-D', yd: '=a', en: '=', fc: {}, par: 0.6, roofx: 0 }, 16666: { nf: 2, fh: 3.2, c: [['tile', 0xbdb8ac]], st: 'B==', yd: '=B=', en: 'B', belt: [[2, 0xd0352c, 0.8, 0.1]], par: 0.8, signs: ['SPAR'], signY: 1.4 },
    16405: { nf: 2, fh: 3.6, c: [['plain', 0xeadaa2]], st: 'aa=', yd: 'aa=s', en: '=k', roof: 'hip', rise: 0.42, rc: 0x1f4a44, par: 0.2, chim: 0, plinth: 0x8f93a0 }, 16513: { ...PAN, nf: 5, fh: 3, c: [['panel', 0xb7b8ba], ['plain', 0xb98f82]], st: 'Oa1aaO', yd: 'Oa1saO', en: 'a1a' },
    16559: { nf: 2, fh: 3.4, c: [['brick', 0xd2c5a6]], st: 'W', yd: 'Ws', en: '=k=', par: 0.5 }, 16582: { nf: 2, fh: 3.4, c: [['brick', 0xd2c5a6]], st: 'W', yd: 'Ws', en: '==', par: 0.5, plinth: 0x77797c }, 16608: { nf: 2, fh: 3.2, c: [['red', 0xd6a08e]], st: 'W', yd: 'W', en: 'W', par: 0.5, roofx: 0, door: 0 },
    16664: { ...P9, c: [['panel', 0xc2beb6], ['panel', 0xa8593f]], st: 'aMa1a1M', yd: 'aMs1a1M' }, 16704: { ...RB, nf: 19, c: [['red', 0xf6c2ae]], fl: 0xf0ece4, st: 'aGaVaG', yd: 'aGsaV', en: 'aa', pc: [0xf0eee8], pl: 'plain' },
    16449: { nf: 1, fh: 4, c: [['tile', 0x6a4e46]], st: '=D', yd: '=D', en: '=', par: 0.4, roofx: 0, door: 0 }, 15076: { nf: 2, fh: 4, c: [['tile', 0x6a4a42], ['tile', 0xe6e4e0]], st: '=B1', yd: '=B=', en: '=', wt: 0x99999c, par: 0.8, signs: ['Бахетле'], signY: 4.6 },
    15901: { nf: 5, fh: 4, c: [['tile', 0xb9b6ae]], st: '', yd: '', en: '', par: 1.2, belt: [1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.4].map(f => [f, 0xd8c7a2, 1.1, 0.04]), signs: ['Роял Парк'], signY: 5 },
    16450: { nf: 1, fh: 4, c: [['brick', 0xd8805e]], st: 'g', yd: 'g', en: '=', gate: 2, par: 0.3, roofx: 0, door: 0 }, 16486: { nf: 1, fh: 4.6, c: [['plain', 0xd8d0ba]], st: '', yd: '', en: '', par: 0.2, roofx: 0, door: 0 }, 16497: { nf: 1, fh: 4, c: [['brick', 0xcf8a58]], st: 'g', yd: 'g', en: '=', gate: 4, par: 0.4, roofx: 0, door: 0 },
    16518: { nf: 1, fh: 3, c: [['corr', 0x8a6a56]], st: 'g', yd: 'g', en: '=', gate: 1, roof: 'gable', gc: 0x7d5a46, par: 0.1, chim: 0, door: 0 }, 16557: { nf: 2, fh: 3.1, c: [['red', 0xb98a80]], st: 'aa', yd: 'aas', en: 'a', par: 0.3 }, 16547: { nf: 1, fh: 4, c: [['red', 0xc08a7c]], st: 'g=', yd: 'g=', en: 'g', par: 0.8, roofx: 0, door: 0, gate: 5 },
    15067: { ...HI, nf: 7, c: [['plain', 0xdccbb0]], st: 'aVak', yd: 'aVsa', en: 'aV', pc: [0xdccbb0], pv: 1, cor: [0x6a2f28, 1, 0.35] }, 15068: { ...HI, nf: 14, c: [['plain', 0xd8c9ae]], st: 'aOaG', yd: 'aGsOa', en: 'aO', pc: [0xd8c9ae], rail: 0 }, 16577: { ...BRK, nf: 5, c: [['brick', 0xb08d74]] },
    15213: { nf: 6, fh: 3.1, c: [['panel', 0xb9b7b0]], st: 'BB', yd: 'BB', en: 'B', wt: 0x505458, dep: 0.5, par: 1, door: 0, ac: 0 },
    16545: DK9, 16542: { ...DK9, gh: 4.5, fh: 2.8, c: [['panel', 0xc9cbcc], ['panel', 0xb5ada0]], fas: [0xc0282c, 0xc0282c, 0x2fa845, 0x1a28bd] }, 16548: DK5, 16549: DK5, 16543: DK5,
    16525: { nf: 25, fh: 3, gh: 4.2, c: [['stone', 0xdccba6], ['stone', 0xe9dfc6]], base: ['granite', 0x57504a, 3], wt: C(0x9a9ca0), st: 'aFaR1aFa', yd: 'aF aO aa', en: 'aFa', shop: 1, fas: [0x26272a, 0x1f2023, 0x2f2b28], belt: [[4, 0xc9b88f, 0.6, 0.35], [9, 0xd8c8a4], [15, 0xd8c8a4], [21, 0xd8c8a4, 0.5, 0.3]], cor: [0xd8c8a4, 0.9, 0.5], bf: 3, rail: 1, spire: 1, slab: 0xe3d6b6, par: 1.6 },   // beige stone, round balconies, blue glazed strips, black shop floor
    16538: { nf: 16, fh: 3, gh: 3.8, c: [['tile', 0xe4dfd0], ['brick', 0xd7c59b], ['tile', 0xf1efe8]], st: 'a1a1V2a1G2F2G2a1', yd: 'a1G2a1V2a1s', en: 'a1a1', shop: 2, fas: [0xeeeeea], pc: [0xf1efe8, 0xd9c9a0, 0xf1efe8], belt: [[2, 0xf4f3ee, 0.7, 0.5]], bf: 2, slab: 0xf1efe8, ac: 0.12, par: 1.2 },
    16541: { nf: 20, fh: 3.1, gh: 3.8, c: [['tile', 0xeceded], ['tile', 0x5a3a36], ['tile', 0x8f8f92]], base: ['tile', 0x5a3a36, 4], st: 'A0a0F0T0H0a1F1A1', yd: 'a0a0F0a0F0', en: 'a0Fa0a0', door: 1, fas: 0, wt: C(0x8a8078), rev: C(0x55433f), belt: [[4, 0x4b302c, 0.5, 0.3]], bf: 1, slab: 0xeceded, canc: 0xe9e9e6, par: 1.4, signY: 3.3, signs: ['Дентал-Сервис'] },
    16523: { nf: 3, fh: 3.3, gh: 3.6, c: [['tile', 0x4b4b54], ['tile', 0xe8e6e0]], fc: { e: 1, y: 1 }, st: 'BB-B', yd: 'BaB', en: 'k=k', shop: 1, fas: [0x3c3d44], par: 0.7, signY: 3.5 },
    16617: { nf: 4, fh: 3.3, c: [['tile', 0xe0d8ca]], base: ['tile', 0xac9f93, 2], st: 'WWW', yd: 'WWs', en: 'W=', roof: 'flat', cor: [0x7b4b45, 0.3, 0.5], par: 0.4, belt: [[2, 0xe9e2d6]], canc: 0x7b4b45 },
    16613: { nf: 3, fh: 3.3, c: [['tile', 0xe0d8ca]], base: ['tile', 0xac9f93, 1], st: 'WW', en: 'W', cor: [0x7b4b45, 0.3, 0.5], par: 0.4 },
    16598: { ...BRK, nf: 5, c: [['sil', 0xd2cabb], ['brick', 0xa58270]], fc: { y: 1, e: 0 }, gh: 3.4, signs: ['Чай Кофе'], shop: 1, fas: [0x5a1f2a, 0xb98d4a, 0x232a33, 0x2b4a86, 0xd9c23a, 0xe6e4de] },
    16622: { ...BRK, nf: 5, c: [['brick', 0x9f7d6e]], st: 'aOkksaMk', yd: 'aksaMk', canc: 0xa8322c, roof: 'hip', par: 0.4 },
    16646: { ...BRK, nf: 5, c: [['sil', 0xd8d0c0], ['brick', 0xa58270]], fc: { y: 1 }, gh: 3.4, signs: ['Мясной маркет', 'Ломбард', 'OZON'], st: 'akMkaMk', shop: 1, fas: [0xe8e6e2, 0xc65a4a, 0x2a3f8c, 0xd9b429, 0x1f4fb0] },
    16415: { ...BRK, nf: 5, c: [['sil', 0xb9b3a6]], st: 'akMkaMk' },
    16643: { nf: 4, fh: 3.3, gh: 3.6, c: [['plain', 0xd8c49a]], st: 'a-a-', yd: 'a-a-s-', en: 'a-a', roof: 'hip', rise: 0.22, rc: 0x7a4a3c, par: 0.4, cor: [0xcdb98e, 0.45, 0.6], belt: [[2, 0xcfbb90, 0.3], [1, 0xcfbb90, 0.3]], old: 1, trim: 1, plinth: 0x8d8371, chim: 1 },
    16603: { ...BAR, nf: 2, c: [['old', 0xd59a4c]] }, 16602: { ...BAR, nf: 2, c: [['old', 0xdcb56c]] }, 16610: { ...BAR, nf: 2, c: [['old', 0xd9c89c]] }, 16595: { ...BAR, nf: 2, c: [['old', 0xbfb49c]] }, 16583: { ...BAR, nf: 2, c: [['old', 0xe4dccb]] },
    16594: { ...BAR, nf: 2, c: [['plain', 0xe8a65c]], rc: 0x7a3a2c, gc: 0x9a4f30, plinth: 0x4a3530, old: 0 },
    16592: { nf: 3, fh: 3.2, c: [['plain', 0xc9c3b4]], st: 'aa', en: 'a', roof: 'hip', rc: 0x2f5fa8, rise: 0.3, par: 0.3, cor: [0xe4dfd2, 0.3, 0.4], chim: 0 },
    16540: { nf: 2, fh: 3.4, c: [['plain', 0xe2d2b4]], st: '==k=', yd: '==k=', en: '==k', par: 1.1, cor: [0xe8dcc4, 0.9, 0.9], roofx: 0, door: 1 },
    16445: { nf: 16, fh: 3, gh: 3.6, c: [['red', 0xffe0d4], ['brick', 0xa8a196]], base: ['brick', 0xa29b90, 4], st: 'aQaVaQ', yd: 'aQsQa', en: 'aVa', shop: 1, fas: [0x0f6e62, 0x11786a, 0x2a2c2e], pc: [0xb0614a], pl: 'brick', pv: 1, bf: 4, slab: 0x9a958c, ac: 0.3, par: 1.2 },
    16409: { nf: 9, fh: 3, c: [['sil', 0xe9e6de]], st: 'aaMaaaa', yd: 'aaMsMaa', en: 'k==k', ac: 0.08, par: 0.9 },
    16408: { nf: 9, fh: 3, c: [['red', 0xc79a90]], st: 'aFaaFa', yd: 'aFsFa', en: 'aa', par: 1 },
    16460: { nf: 26, fh: 3, gh: 4, c: [['plain', 0xe6dcc6]], base: ['tile', 0x6c6a6a, 2], st: 'aaGaG', yd: 'aGaaG', en: 'aGa', pc: [0x5c2c2a], shop: 1, fas: [0x55585c], bf: 2, slab: 0xe6dcc6, par: 1.5 },
    16530: { nf: 24, fh: 3, gh: 4, c: [['tile', 0x7f8790], ['brick', 0xd58a52]], st: 'FFFF', yd: 'FFa1FF', en: 'a1FF', bf: 1, par: 1.5 },
    16517: { nf: 25, fh: 3, c: [['red', 0xf6cdbd], ['brick', 0xe6d9bd]], st: 'aGaGaa1', yd: 'aGsGa', en: 'aGa', pc: [0xd9ccb0, 0xa8553f], belt: [[24, 0xe6d9bd, 0.5]], par: 1.4 },
    16514: { nf: 25, fh: 3, c: [['red', 0xf0c4b2], ['brick', 0xe6d9bd]], st: 'aGaaGa1', yd: 'aGsGa', en: 'aGa', pc: [0xe6d9bd], par: 1.4 },
    16586: { nf: 19, fh: 3, gh: 3.6, c: [['red', 0xffd9ca], ['plain', 0xeee6d4]], st: 'aG1aa1G1a', yd: 'aG1s', en: 'aa1a', pc: [0xeee6d4, 0xeee6d4], belt: [[3, 0xeee6d4, 0.5], [9, 0xeee6d4, 0.5], [15, 0xeee6d4, 0.5]], shop: 1, fas: [0xb0503c], par: 1.3 },
    16624: { nf: 17, fh: 3, c: [['red', 0xe8c4b4], ['panel', 0xcfcac0]], st: 'aG1aQ1', yd: 'aG1sQ1', en: 'aa', pc: [0xb56a52, 0xcfcac0], par: 1.2 },
    16560: { nf: 4, fh: 3.7, gh: 4.2, c: [['brick', 0xb3a794]], st: 'BB', yd: 'BsB', en: 'a=a', canopy: 1, belt: [[2, 0x8a7f70, 0.2]], ac: 0.1, pipe: 0x5f5a52, par: 0.8 } };
  // no photograph: a typical house for its size and purpose. The key comes from the outline, so identical houses of one series look identical.
  function autoSpec(b, ar) { const h = b.h, n = b.outer.length / 2, near = (b.x0 + b.x1 | 0) >> 9, k = hsh(Math.round(ar / 40) * 31 + n, Math.round(h * 2) + 7), k2 = k >>> 9, nf = b.t === 1 && h > 16.5 && h < 19.9 && Math.abs(h - 19.2) > 0.05 ? 5 : Math.max(1, Math.round((h - 0.4) / 3)), pick = (a, q = k) => a[q % a.length], pl = placesOf(b).filter(p => p.g <= 5).length;
    const shop = pl >= 2 && nf >= 2 ? { shop: 1, gh: 3.5, fas: [0, 1, 2].map(i => SHOPS[(k2 + i * 3) % 7]) } : {};
    if (b.t === 1 || (b.t === 2 && nf >= 9 && k % 3 === 0)) {
      if (nf <= 3) return { ...BAR, nf, c: [[k2 % 4 ? 'old' : 'plain', pick([0xd9b46e, 0xcfa25a, 0xd8c79f, 0xc3b8a2, 0xe2d8c4, 0xc7d0c0])]], roof: k2 % 3 ? 'gable' : 'hip', ...shop };
      if (nf <= 6) { const v = (k + near) % 8; return { ...(v < 4 ? BRK : P5), nf, c: [[['sil', 0xc6bfb0], ['sil', 0xb5afa2], ['brick', 0xa98672], ['brick', 0xe2ddd0], ['pan2', 0xb8ab8e], ['pan2', 0xb39a78], ['pan2', 0xa9a7a0], ['pan2', 0xb08a70]][v]], ...shop }; }
      if (nf <= 11) { const v = k % 6; return v < 2 ? { ...P9, nf, c: [['panel', pick([0xc4c1b8, 0xb7b6b0, 0xc6b89c], k2)]], ...shop } : v === 2 ? { ...SL9, nf, ...shop } : v === 3 ? { ...P9, nf, c: [['panel', 0xc6c5bf], ['red', 0xd6a592]], st: 'aMaks1aM', yd: 'aMs1akaM', cor: [0x96483a, 0.6, 0.05], ...shop } : { ...RB, nf, c: [['red', pick([0xe0ad9c, 0xd8a08c, 0xecbca6], k2)], ['brick', 0xdcc79a]], st: v === 4 ? 'aaGaRa' : 'aGa1Ga', yd: 'aGsaRa', en: 'k=k', ...shop }; }
      const v = k % 7, T = [{ ...RB, st: 'aGaV1a', yd: 'aG1saG', en: 'aGa', fl: 0xdccbac, pv: 1 }, { ...RB, c: [['red', 0xe6ac94], ['brick', 0xdcb878]], st: 'aQa1Ga', yd: 'aGsQa1', en: 'aQ' }, { ...RB, c: [['red', 0xd8a090], ['brick', 0xd8c49a]], st: 'aVaaV1', yd: 'aVsaG1', en: 'aa', pv: 1, fl: 0xdcc9a4 }, { ...RB, c: [['red', 0xf4c2b0], ['plain', 0xeee8dc]], st: 'aG1aG1a', yd: 'aG1sG1a', en: 'a1a', pc: [0xb0614a, 0xeee8dc], pl: 'plain' },
        { ...HI, c: [['plain', 0xe6dcc4]], st: 'aGaRa', yd: 'aGsGa', en: 'aGa', pc: [0x8a3630], slab: 0xe6dcc4 }, { ...HI, c: [['tile', 0xe8e8e4], ['tile', 0x8b8f96]], st: 'aa1Ga', yd: 'aGsa1a', en: 'aa1', pc: [0x9a9ea4], slab: 0xe0e0dc }, { ...HI, c: [['stone', 0xdfd3b8], ['tile', 0x8f7d6c]], st: 'aG1a1aG', yd: 'aGsG1a', en: 'aG1', pc: [0xdfd3b8, 0x7d6b5c] }][v];
      return { ...T, nf, ...(nf >= 12 && k2 % 3 === 0 && !shop.shop ? { base: ['tile', pick([0x8a8580, 0x6f625a, 0xa39c90], k2), 1] } : {}), ...shop }; }
    if (b.t === 2) { if (h < 5) return { nf: 1, fh: h, c: [[pick(['tile', 'siding', 'brick'], k2), pick([0xd6d3ca, 0xb9aea0, 0x9aa3ab, 0xd8c49a, 0x8f5a4a])]], st: pl ? 'W' : 'a=', yd: '=a=', en: '=', ...(pl ? { shop: 1, fas: [SHOPS[k2 % 7]] } : {}), par: 0.5, roofx: 0 }; const v = k % 4; return { nf, fh: 3.2, c: [[pick(['tile', 'brick', 'tile', 'plain']), pick([0xd6d8d8, 0xc9b28e, 0xb9aea0, 0xdcd2ba])]], st: ['BB-', 'FFB', 'W', 'BFFB'][v], yd: 'BaBs', en: 'B', par: 0.8, ct: k2 % 2, ...shop }; }
    if (b.t === 4 || b.t === 5 || b.t === 6) return { nf, fh: Math.max(3, Math.min(3.6, h / nf)), auto: 1, c: [[pick(['brick', 'plain', 'sil', 'tile']), pick([0xe0d2ae, 0xd8c0a4, 0xcfcac0, 0xe6dcc6])]], st: 'WW', yd: 'WsW', en: 'W=', cor: [0xe4ddcc, 0.3, 0.35], par: 0.5, plinth: 0x86807a, ...(k2 % 2 && nf < 4 ? { roof: 'hip', rise: 0.16, chim: 0 } : {}) };
    if (b.t === 0 || (b.t === 3 && h < 4 && ar < 60 && k % 3 === 0 && !pl)) { const n2 = h > 5.4 ? 2 : 1, v = k % 7, trimC = v < 4;   // private houses: weatherboard, logs, brick, plaster
      if (ar < 26 || h < 2.6) return { nf: 1, fh: h, c: [[k2 % 2 ? 'wood' : 'siding', pick([0x8a6a4a, 0x6e5a48, 0x9a9488, 0x7d6a58])]], st: '=D', yd: '=D', en: '', roof: 'gable', rise: 0.25, gc: 0x7d6a52, par: 0.05, chim: 0, door: 0 };
      return { nf: n2, fh: h / n2, c: [[['siding', 'siding', 'siding', 'wood', 'red', 'plain', 'siding'][v], [pick([0x6f9a78, 0x5b8a9a, 0xc9a85c, 0x9fb4bd], k2), pick([0x7d5a3c, 0x6b4a32, 0x8f6a48], k2), 0xe2d6ba, 0x86623f, 0xd8a08e, pick([0xe6dcc6, 0xd9c08a, 0xd8d8d2], k2), 0xb9c0c2][v]]], st: 'ok', yd: 'oD', en: 'o', roof: k2 % 5 ? 'gable' : 'hip', rise: 0.36, rc: pick([0x7a3a30, 0x2f5a48, 0x7f868c, 0x3f5a7a], k2), gc: pick([0x8a7050, 0xb99a5c, 0x7d9a86, 0x9a8a78], k2), par: 0.08, chim: 2, door: 0, trim: trimC, old: 1, dep: 0.1, plinth: 0x77716a, bf: 9 }; }
    if (pl) return { nf: 1, fh: h, c: [[pick(['siding', 'tile', 'plain']), pick([0xd8d4c8, 0xd9b85c, 0x9ab0bc, 0xb86a50, 0x8fae86])]], st: 'W', yd: 'W', en: 'W', shop: 1, fas: [SHOPS[k2 % 7]], par: 0.4, roofx: 0, door: 0 };
    if (h < 5 || ar < 140) return { nf: 1, fh: h, c: [[pick(['red', 'brick', 'corr', 'red', 'sil', 'panel']), pick([0xc2978a, 0xcfc4ac, 0x8d9296, 0xb98876, 0xc6c0b4, 0xb5b2aa])]], st: ar < 18 ? 'g' : 'gg', yd: ar < 18 ? 'g' : 'gg', en: '=', par: 0.15, roofx: 0, door: 0 };
    const v = k % 4; return { nf: h > 6.6 ? 2 : 1, fh: h > 6.6 ? h / 2 : h, c: [[['red', 'panel', 'corr', 'sil'][v], [0xc99a8a, 0xbdbab2, pick([0x8aa0b0, 0xb9bec2, 0xc9c4b0], k2), 0xc2bdb0][v]]], st: 'B=g', yd: 'B=g', en: '=B', par: 0.5, plinth: 0x77716a, door: 0 }; }
  // ---------------------------------------------------------------- the area: a kilometre around Дуси Ковальчук 89
  Object.assign(SPEC, CITY); const areaOf = o => { let a = 0; const m = o.length / 2; for (let i = 0; i < m; i++) { const j = (i + 1) % m; a += o[i * 2] * o[j * 2 + 1] - o[j * 2] * o[i * 2 + 1]; } return Math.abs(a / 2); }, twinKey = (b, ar) => b.t + '|' + Math.round(b.h) + '|' + Math.round(ar / 90), twins = new Map(); let nTwin = 0;
  for (const b of buildings) if (SPEC[b.i] && b.t === 1 && b.h > 6) { const k = twinKey(b, areaOf(b.outer)), l = twins.get(k); if (l) l.push(b); else twins.set(k, [b]); }
  const twinOf = (b, ar) => { let best = null, bd = 320; for (const q of twins.get(twinKey(b, ar)) || []) { const d = Math.hypot(q.x0 + q.x1 - b.x0 - b.x1, q.z0 + q.z1 - b.z0 - b.z1) / 2; if (d < bd) { bd = d; best = q; } } if (!best) return null; nTwin++; const { signs, signY, shop, ...s } = SPEC[best.i]; return s; };
  // outside the kilometre: blocks of the same storeys and about the same size close to a house seen on photographs are taken for the same series
  const kin = []; for (const b of buildings) if (SPEC[b.i] && b.t === 1 && b.h > 6) kin.push([b, areaOf(b.outer)]);
  const kinOf = (b, ar) => { if (b.t !== 1 || b.h < 8) return null; let best = null, bd = 260; for (const [q, a] of kin) { if (Math.abs(q.h0 - b.h) > 1.6 || a > ar * 1.6 || a < ar / 1.6) continue; const d = Math.hypot(q.x0 + q.x1 - b.x0 - b.x1, q.z0 + q.z1 - b.z0 - b.z1) / 2; if (d < bd) { bd = d; best = q; } } if (!best) return null; const { signs, signY, shop, fas, nf, ...s } = SPEC[best.i], a = autoSpec(b, ar); return { ...s, nf: Math.max(1, Math.round((b.h - 0.4) / (s.fh || 3))) , ...(a.shop ? { shop: 1, gh: 3.5, fas: a.fas } : {}) }; };
  for (const b of buildings) b.h0 = b.h;
  const list = [], all = buildings.slice();
  // the map has only the shop floor of these two; the blocks of flats standing on it are visible on every photograph (place and size by eye)
  for (const [i, c, pc] of [[15877, 0xb7b2a2, [0xc3c6c4, 0x3f7f8a]], [15889, 0xc0baa8, [0xcfcdc4, 0x8f8a80]]]) { const p = buildings.find(b => b.i === i); if (!p) continue; const q = rectOf(p.outer).q, m = [(q[0] + q[4]) / 2, (q[1] + q[5]) / 2], l = Math.hypot(q[2] - q[0], q[3] - q[1]), w = Math.hypot(q[6] - q[0], q[7] - q[1]), lg = l > w, u = [(q[2] - q[0]) / l, (q[3] - q[1]) / l], v = [-u[1], u[0]], a = lg ? 13 : 7, d = lg ? 7 : 13, o = [[-a, -d], [a, -d], [a, d], [-a, d]].flatMap(([s0, t0]) => [m[0] + u[0] * s0 + v[0] * t0, m[1] + u[1] * s0 + v[1] * t0]), X = [0, 2, 4, 6].map(k => o[k]), Z = [1, 3, 5, 7].map(k => o[k]);
    SPEC[i + 1e6] = { ...PAN, nf: 12, c: [['sil', c], ['panel', 0x7f9aa0]], st: 'GGG', yd: 'GsG', en: 'aka', pc: [pc[0]], door: 0 }; all.push({ t: 1, h: 36, outer: o, holes: [], x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), i: i + 1e6 }); }
  const inKm = b => Math.hypot((b.x0 + b.x1) / 2 - 6, (b.z0 + b.z1) / 2 + 20) <= 1000;
  const describe = (b, wide) => { const o = b.outer, m = o.length / 2; let s = SPEC[b.i]; if (!s) { if (b.h < 2.2) return null; const ar = areaOf(o); if (ar < 11) return null; s = LM[b.i] ? null : kitOf(b, ar, placesOf(b), hsh); if (!s && (b.x1 - b.x0 > 260 || b.z1 - b.z0 > 260)) return null; s = s || twinOf(b, ar) || (wide && kinOf(b, ar)) || autoSpec(b, ar); }
    b.h = (s.gh || s.fh) + (s.nf - 1) * s.fh; const H = { b, s, hi: null, gen: null, walls: [], far: true }; let best = -1, bl = 0, Lm = 0; const tiny = b.x1 - b.x0 < 14 && b.z1 - b.z0 < 14;
    for (let i = 0; i < m; i++) { const j = (i + 1) % m, l = Math.hypot(o[j * 2] - o[i * 2], o[j * 2 + 1] - o[i * 2 + 1]) || 1e-6, tx = (o[j * 2] - o[i * 2]) / l, tz = (o[j * 2 + 1] - o[i * 2 + 1]) / l, mx = (o[i * 2] + o[j * 2]) / 2, mz = (o[i * 2 + 1] + o[j * 2 + 1]) / 2, nx = tz, nz = -tx, e = l < 4 || tiny && !s.shop ? null : nearestEdge(mx + nx * 3, mz + nz * 3, 75, q => q.cls <= 4 && q.w >= 7), d = e ? (e.x - mx) * nx + (e.z - mz) * nz : -1; Lm = Math.max(Lm, l); const sc = e && d > 0.55 * Math.hypot(e.x - mx, e.z - mz) ? 1 : 0; H.walls.push({ l, mx, mz, nx, nz, tx, tz, sc, d }); if (sc && l > bl) { bl = l; best = i; } }
    if (best < 0 && s.shop && Lm > 4) { let bd = 1e9; H.walls.forEach((w, i) => { if (w.l < Lm * 0.5) return; const e = nearestEdge(w.mx + w.nx * 3, w.mz + w.nz * 3, 60, q => q.cls <= 7); if (!e) return; const d = (e.x - w.mx) * w.nx + (e.z - w.mz) * w.nz; if (d > 0 && d < bd) { bd = d; best = i; } }); }   // shops look at the nearest lane
    const ref = H.ref = best >= 0 ? H.walls[best] : H.walls.reduce((a, w) => w.l > a.l ? w : a); if (best < 0) H.back = 1;
    for (const w of H.walls) { const dt = w.nx * ref.nx + w.nz * ref.nz; w.f = m <= 8 && w.l < Lm * 0.45 && (w.l < 18 || H.s.fc || H.s.en === '' || H.b.t !== 1) && Math.abs(dt) < 0.5 ? 'e' : dt > 0.35 ? (H.back ? 'y' : 's') : 'y'; }
    H.rk = roofKind(H); H.ent = []; H.dr = []; H.lm = LM[b.i] || (s.kit && LM[s.kit]) || null; H.arch = H.lm || H.s.dk ? null : archesOf(b, b.h); b.hd = H; if (s.kit && (!b.pk || KPK[s.kit])) b.pk = KPK[s.kit] ?? 9; b.signY = s.signY || (s.shop ? (s.gh || s.fh) + (s.shop - 1) * s.fh - 0.86 : 0); return H; };
  for (const b of all) if (b.i >= 1e6 || inKm(b)) { const H = describe(b, false); if (H) list.push(H); }
  // far houses share one mesh per cell; a house that is shown in detail is taken out of the index
  const root = new THREE.Group(); root.matrixAutoUpdate = false; scene.add(root); const CELL = 220, cells = new Map();
  const farOb = (x, z) => { const q = Math.floor(x / 5) * 65536 + Math.floor(z / 5), l = FAROB.get(q); if (!l) FAROB.set(q, [x, z]); else { let has = false; for (let j = 0; j < l.length; j += 2) if (l[j] === x && l[j + 1] === z) has = true; if (!has) l.push(x, z); } };
  const putLo = (H, c) => { H.i0 = c.B.i.length; bLevel(H.b); c.B.b = H.b; c.B.lm = H.lm ? H.s.kit ? 20 : 4 : 0; c.B.arch = H.arch; c.B.plinth(H.b, L.plain, PLN); try { if (H.arch) tunnels(H, c.B); buildLo(H, c.B); } finally { c.B.b = null; c.B.arch = null; } H.i1 = c.B.i.length; H.cell = c; c.hs.push(H);
    for (const w of walls(H)) if (!w.shop) for (const c1 of w.stairs) { const x = w.x1 + w.tx * c1, z = w.z1 + w.tz * c1; H.dr.push([x, z]); if ((H.b.t === 1 || H.b.t > 3) && !solidAt(x + w.nx * 2, z + w.nz * 2)) H.ent.push([x, z, w.nx, w.nz]); } };
  const closeCell = c => { if (!c.B.i.length) { c.B = null; return false; } const g = c.B.geo(false), me = new THREE.Mesh(g, matLo); c.full = g.index.array.slice(); g.index.setUsage(THREE.DynamicDrawUsage); for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = null; }); c.B = null; me.matrixAutoUpdate = false; me.castShadow = me.receiveShadow = true; c.me = me; c.s = g.boundingSphere; root.add(me); return true; };
  for (const H of list) { const k = Math.floor((H.b.x0 + H.b.x1) / 2 / CELL) * 1000 + Math.floor((H.b.z0 + H.b.z1) / 2 / CELL); let c = cells.get(k); if (!c) cells.set(k, c = { B: new Buf(true), hs: [] }); if (H.s.kit) H.ob = []; putLo(H, c); if (H.s.kit) for (let i = 0; i < H.ob.length; i += 2) farOb(H.ob[i], H.ob[i + 1]); }
  for (const c of cells.values()) closeCell(c);
  // the rest of the district: houses come and go together with their block of the map (addBlock is run in slices by the block builder)
  function* addBlock(ch) { const c = { B: new Buf(true), hs: [] }; for (const b of ch.b) { if (b.hd) continue; b.h = b.h0; const H = describe(b, true); if (!H) continue; const k = c.B.i.length, O = ch.obst, n0 = O.length; H.ob = O; try { putLo(H, c); } catch (e) { c.B.i.length = k; b.hd = null; b.h = b.h0; console.warn('house', b.i, e); }
    for (let i = O.length - 2; i >= n0; i -= 2) { const x = O[i], z = O[i + 1]; if (Math.floor(x / 250) + 64 === ch.cx && Math.floor(z / 250) + 64 === ch.cz) continue; O.splice(i, 2); farOb(x, z); } yield; } if (closeCell(c)) { cells.set(ch, c); for (const H of c.hs) list.push(H); } }
  function dropBlock(ch) { const c = cells.get(ch); if (!c) return; cells.delete(ch); const S = new Set(c.hs); let n = 0; for (const H of list) if (!S.has(H)) list[n++] = H; list.length = n; for (const H of c.hs) { if (H.hi) drop(H); H.b.hd = null; H.b.h = H.b.h0; } root.remove(c.me); c.me.geometry.dispose(); }
  const recut = c => { const ix = c.me.geometry.index; let n = 0; for (const H of c.hs) if (H.far) { ix.array.set(c.full.subarray(H.i0, H.i1), n); n += H.i1 - H.i0; } ix.needsUpdate = true; c.me.geometry.setDrawRange(0, n); c.dirty = false; };
  const drop = H => { root.remove(H.hi); H.hi.children.forEach(m => m.geometry.dispose()); H.hi = null; }, far = (H, v) => { if (H.far !== v) { H.far = v; H.cell.dirty = true; } };
  // detailed models are made a few milliseconds per frame, the nearest first; the list of all houses is only gone through now and then
  let turn = 0, lx = 1e9, lz = 1e9, cur = null, lh = null;
  return { archesOf, addBlock, dropBlock, list, cells, stat: { spec: list.filter(H => SPEC[H.b.i]).length, twins: nTwin }, mats: [matWall, matWin, matLo], matWin, ROOM,
    update(x, z, R, hidden, dkOn, view = 900, ms = 3) { root.visible = !hidden; if (hidden) return false; U.uEm.value = matWin.emissiveIntensity; let job = null, jd = 1e9, ch = false; const t0 = performance.now(), key = R + ':' + dkOn + ':' + list.length;
      const full = ms > 4 || ++turn % 8 === 0 || key !== lh || Math.abs(x - lx) + Math.abs(z - lz) > 4 || cur && !cur.gen; if (!full) job = cur; else { lx = x; lz = z; lh = key; for (const H of list) { const b = H.b, d = Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)); H.d = d; if (H.s.dk) { far(H, !dkOn); continue; } if (H.lm && !LMN.has(b.i) && (small || !H.s.kit)) { far(H, true); continue; }
        if (!H.hi && d < R && d < jd) { jd = d; job = H; } if (H.gen && d > R * 1.3) H.gen = null;
        if (H.hi) { if (d > R * 1.6) { drop(H); far(H, true); } else { const v = d < R * 1.2; if (H.hi.visible !== v) { H.hi.visible = v; ch = true; } far(H, !v); } } } }
      cur = job; if (job) { const g = job.gen || (job.gen = job.lm ? buildLm(job) : build(job)); let q; do q = g.next(); while (!q.done && performance.now() - t0 < ms); if (q.done) { job.gen = null; job.hi = q.value; q.value.updateMatrixWorld(true); root.add(q.value); far(job, false); ch = true; cur = null; } }
      if (full || ch) for (const c of cells.values()) { c.me.visible = Math.hypot(c.s.center.x - x, c.s.center.z - z) < view + c.s.radius; if (c.dirty) { recut(c); ch = true; } } return ch; } };
}
