// Rooms behind the window panes. Twenty-four rooms (sixteen of homes, shops and offices, eight of public buildings: foyer, music class, gallery, ward, lecture room,
// library, church, waiting hall) were rendered in Blender (Cycles) by daylight and by lamplight, each together with its depth
// (rooms/day.webp, lamp.webp, depth.webp, 4 x 6 tiles). The camera of the renders stood in front of the room at a distance equal to its depth, so in the space
// (x, y, 1 - 1/(1 + z)) every view ray stays straight: the shader marches the ray through the depth picture and real sofas, tables and lamps shift
// against each other as one walks past.
import { slim } from './mem.js';
// what a public building is for, from its name on the map; 0: people live here (or nobody knows)
export const KIND = { theatre: 1, music: 2, museum: 3, med: 4, school: 5, univ: 6, church: 7, hall: 8, office: 9, library: 10, nave: 11 };
const WHAT = [[/общежит|\bжк\b|жилой|стоквартирный|дом с часами|тп-?\d|цтп|магазин|мебел|гараж/i, 0], [/консерватор|музыкальн\S* (школ|колледж|училищ|лице)|школа искусств|дши|филармони/i, 2], [/мечет|синагог|центр «лев»|общинный центр/i, 10], [/католич|костёл|лютеран|кирх/i, 11], [/храм|церковь|собор|часовн|монастыр/i, 7], [/музе[йя]\b|музей|картинная галере|выставочн/i, 3], [/библиотек|гпнтб|нгонб/i, 10], [/театр|кинотеатр|цирк|дворец культ|дом культ|(^|\s)дк(\s|$)|концертн|дом офицеров|планетар|красный факел|^победа$/i, 1],
  [/больниц|поликлин|клиник|госпитал|роддом|родильн|диспансер|медицинский центр|медсанчаст|санатори|травмпункт|диагностический центр/i, 4], [/школ|гимнази|лице[йя]|детский сад|детсад|ясли|сад №|интернат|ддт/i, 5], [/университет|институт|академи|колледж|техникум|училищ|нгту|нгу(\s|$)|нгавт|нгпу|корпус/i, 6], [/вокзал|аэропорт|автостанц|новосибирск-главный|почт|сбербанк|втб|банк/i, 8],
  [/администрац|мэри[яи]|правительств|прокурат|полици|министер|управлени|инспекц|налогов|завод|фабрик|бизнес|офис|(^|\s)бц|комбинат|нии|проект|гувд|мвд|мчс|ифнс|депутатов|деловой центр|облпотреб|энерго|суд(\s|$)/i, 9]];
const CAP = { 'театр': 1, 'дом культуры': 1, 'кинотеатр': 1, 'концерты': 1, 'музей': 3, 'вуз': 6, 'библиотека': 10, 'госучреждение': 9, 'образование': 5, 'детский сад': 5 };
export function roomsOf(b, title, places) { let k = -1; if (title) for (const [r, v] of WHAT) if (r.test(title)) { k = v; break; } if (k < 0 && b.t === 4 && places) for (const p of places) if (CAP[p.c]) { k = CAP[p.c]; break; }
  if (k < 0 && b.lmk && places) for (const p of places) for (const [r, v] of WHAT) if (k < 0 && r.test(p.n)) k = v;   // a landmark without a name of its own takes it from the places in it
  if (k === 3 && b.h > 22) k = 0;   // a museum on the ground floor of a tower block
  return k >= 0 ? k : b.t === 5 || b.t === 6 ? 5 : b.t === 4 || b.t === 2 ? 9 : 0; }
export function createRooms({ THREE, small }) {
  const tx = (n, srgb) => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; else { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
    const go = k => fetch('./rooms/' + n, { priority: 'low' }).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(small ? { resizeWidth: 1024, resizeHeight: 1536, resizeQuality: 'medium' } : {}) })).then(i => { t.image = i; t.needsUpdate = true; }).catch(e => { if (k) setTimeout(() => go(k - 1), 3000); else console.warn('rooms', n, e); }); go(2); return slim(t); };
  const U = { tRd: { value: tx('day.webp', true) }, tRn: { value: tx('lamp.webp', true) }, tRz: { value: tx('depth.webp', false) } };
  // kind: 0 flat, 1 shop, 2 office, 3 staircase, 4 class room, 11... public buildings (KIND below); uv: position in cells / 8, uvd: the same without jumps (for the size of the pane in metres); whole: the cell is the whole front of the room
  const GLSL = `
#ifdef LOWQ
#define RM_N 8
#define RM_B 3
#define RM_A 28.0
#define RM_Z 42.0
#else
#define RM_N 13
#define RM_B 4
#define RM_A 60.0
#define RM_Z 85.0
#endif
      uniform sampler2D tRd, tRn, tRz; float rmG = 0.0, rmO = 0.0; vec3 rmE = vec3(1.0), rmV = vec3(0.0);   // rmE: the room by lamplight, rmV: view ray in panes per metre of depth
      float rh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float rmP(float k, float h) {   // which rooms a public building has: theatre, music school, museum, hospital, school, university, church, station, office, library
        if (k < 1.5) return h < 0.58 ? 16.0 : h < 0.74 ? 17.0 : 11.0; if (k < 2.5) return h < 0.58 ? 17.0 : h < 0.76 ? 16.0 : 20.0; if (k < 3.5) return h < 0.82 ? 18.0 : 16.0; if (k < 4.5) return h < 0.66 ? 19.0 : h < 0.84 ? 10.0 : 11.0; if (k < 5.5) return h < 0.76 ? 15.0 : h < 0.88 ? 21.0 : 10.0;
        if (k < 6.5) return h < 0.42 ? 20.0 : h < 0.66 ? 15.0 : h < 0.80 ? 21.0 : 10.0; if (k < 7.5) return 22.0; if (k < 8.5) return h < 0.62 ? 23.0 : h < 0.82 ? 11.0 : 10.0; if (k < 9.5) return h < 0.52 ? 10.0 : h < 0.90 ? 11.0 : 20.0; return k > 10.5 ? 16.0 : h < 0.80 ? 21.0 : 10.0; }
      vec3 room(vec2 uv, vec2 uvd, vec3 n, float sd, float kind, float whole, vec3 vp) { vec3 rel = -(vec4(vp, 0.0) * viewMatrix).xyz, V = normalize(rel), T = normalize(vec3(n.z, 0.0, -n.x) + 1e-5); vec2 c = fract(uv * 8.0), dx = dFdx(uvd * 8.0), dy = dFdy(uvd * 8.0); float al = dot(rel, T);
        float W = (dFdx(al) * dx.x + dFdy(al) * dy.x) / max(dx.x * dx.x + dy.x * dy.x, 1e-12), H = (dFdx(rel.y) * dx.y + dFdy(rel.y) * dy.y) / max(dx.y * dx.y + dy.y * dy.y, 1e-12), sg = sign(W); W = clamp(abs(W), 0.5, 9.0); H = clamp(abs(H), 0.5, 4.5);
        float h1 = fract(sd * 7.31 + 0.13), h2 = fract(sd * 17.7 + 0.37), h3 = fract(sd * 41.3 + 0.71), id = kind < 0.5 ? floor(h1 * 9.99) : kind < 1.5 ? (kind > 1.1 ? 12.0 : 12.0 + step(0.62, h1)) : kind < 2.5 ? (h1 < 0.45 ? 10.0 : h1 < 0.85 ? 11.0 : 8.0) : kind < 3.5 ? 14.0 : kind < 10.0 ? 15.0 : rmP(kind - 10.0, sd);
        float Wr = max(W + 0.8, 3.0 + h3), fy = kind > 0.5 && kind < 1.5 ? -0.1 : -0.85, D = kind > 0.5 && kind < 1.5 ? 5.0 : 3.7 + h2 * 0.9; vec3 lo = vec3((W - Wr) * (0.25 + 0.5 * h2), fy, 0.0), hi = vec3(lo.x + Wr, max(fy + 2.65, H + 0.25), D); if (kind > 10.0) { Wr = max(W + 1.0, 4.4 + h3); D = 5.4 + h2; lo.x = (W - Wr) * (0.3 + 0.4 * h2); hi = vec3(lo.x + Wr, max(fy + 3.3, H + 0.35), D); } if (whole > 0.5) { lo = vec3(0.08, 0.06, 0.0); hi = vec3(W - 0.08, H - 0.12, D); }
        vec3 o = vec3(c.x * W, c.y * H, 0.0), d = vec3(dot(V, T) * sg, V.y, max(-dot(V, n), 0.02)); rmV = vec3(d.xy / d.z / vec2(W, H), sg); o = clamp(o, lo + 1e-3, hi - 1e-3);
        vec3 q = (mix(lo, hi, step(0.0, d)) - o) / (d + sign(d) * 1e-5 + 1e-7); float t = min(q.x, min(q.y, q.z)); vec3 p = o + d * t, S = hi - lo, a = vec3((o.xy - lo.xy) / S.xy - 0.5, 0.0), e = (p - lo) / S; float w = 1.0 / (1.0 + e.z); e = vec3((e.xy - 0.5) * w, 2.0 * (1.0 - w)); if (h3 > 0.5 && abs(kind - 1.0) > 0.4) { a.x = -a.x; e.x = -e.x; }
        vec2 tl = vec2(mod(id, 4.0), floor(id / 4.0)); vec3 s = (e - a) / float(RM_N), r = a; r.y = -r.y; s.y = -s.y; 
#ifndef LOWQ
        r += s * (0.35 + 0.3 * rh(gl_FragCoord.xy * 0.173));
#endif
        float z = 1.0; const vec2 E = vec2(0.002, 0.998), TS = vec2(0.25, 1.0 / 6.0);
        for (int i = 0; i < RM_N; i++) { z = textureLod(tRz, (tl + clamp(r.xy + 0.5, E.x, E.y)) * TS, 0.0).r; if (r.z >= z - 0.004) break; r += s; }
        vec3 b = r - s, g = r; for (int i = 0; i < RM_B; i++) { vec3 m = (b + g) * 0.5; if (m.z >= textureLod(tRz, (tl + clamp(m.xy + 0.5, E.x, E.y)) * TS, 0.0).r - 0.004) g = m; else b = m; }
        float zz = clamp(g.z, 0.0, 1.0) * 0.5, lod = max(0.0, log2((length(vp) + zz / (1.0 - zz) * D) * ${small ? '0.09' : '0.18'} * (1.0 - zz))), k = min(0.2, exp2(lod) / ${small ? '256.0' : '512.0'} * 0.7); vec2 u = (tl + clamp(g.xy + 0.5, k, 1.0 - k)) * TS;
        rmE = textureLod(tRn, u, lod).rgb * mix(vec3(1.0), vec3(1.12, 0.96, 0.78), h2); return textureLod(tRd, u, lod).rgb * (0.75 + 0.4 * h3); }
      // light of a lit window: the colour of the lamp stays, painted shades go; the rest is in the picture of the room
      vec3 rmLit(vec3 e, float k) { float m = max(e.r, max(e.g, e.b)); return mix(vec3(m), e, 0.4) / max(m, 0.04 * k + 1e-5) * k * step(0.03 * k, m); }
      // a curtain hangs a hand behind the pane: x across the window, y up, both 0..1; alpha is how much it hides
      vec4 drape(vec2 c, float W, float sd) { float h1 = fract(sd * 5.7 + 0.21), h2 = fract(sd * 23.1 + 0.43), h3 = fract(sd * 37.9 + 0.17); if (h1 > 0.78) return vec4(0.0); vec2 p = c + rmV.xy * 0.14; float l = 0.08 + 0.26 * h2, r = 0.06 + 0.26 * h3, k = max(step(p.x, l), step(1.0 - r, p.x)), x = p.x * W, f = 0.5 + 0.5 * sin(x * 46.0 + 1.6 * sin(x * 13.0 + sd * 50.0) + (1.0 - p.y) * 0.8);
        vec3 col = mix(mix(vec3(0.74, 0.68, 0.58), vec3(0.42, 0.46, 0.48), step(0.55, h2)), mix(vec3(0.50, 0.22, 0.18), vec3(0.62, 0.55, 0.36), h3), step(0.7, h3)) * (0.45 + 0.55 * f); if (k > 0.5) return vec4(col, 1.0); if (h1 < 0.4) return vec4(vec3(0.82) * (0.7 + 0.3 * (0.5 + 0.5 * sin(x * 90.0 + 2.0 * sin(x * 17.0)))), 0.38); return vec4(0.0); }
`;
  return { U, GLSL, KIND };
}
