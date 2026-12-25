// Memory: what the graphics card already has is not kept a second time in the page. Phones close a tab that grows too big, and iPhones
// have a separate small limit for canvases. After a lost graphics context the page starts again from the saved place (guard.js), so the copies are never needed.
const drop = t => { const i = t.image; if (!i || !i.width || i.width < 9) return; t.onUpdate = null; t.image = { width: i.width, height: i.height, depth: i.depth || 1, data: null }; t.userData.up = t.version; if (i.getContext) i.width = i.height = 0; else if (i.close) i.close(); };
// a texture that is drawn once: its picture is let go after the upload. A texture that has been cloned shares the picture and keeps it
export function slim(t) { const c = t.clone; t.onUpdate = () => { if (!t.userData.keep) drop(t); }; t.clone = function () { t.userData.keep = 1; return c.call(t); }; return t; }
export function keep(t) { t.userData.keep = 1; return t; }
// a picture that is made only when the graphics card asks for it for the first time: the signs of a station nobody has entered cost nothing
export function lazy(t, make) { let d = null, f = make; Object.defineProperty(t.source, 'data', { configurable: true, enumerable: true, get() { if (f) { const m = f; f = null; d = m(); } return d; }, set(v) { f = null; d = v; } }); t.needsUpdate = true; return t; }
const gone = function () { this.array = null; };
// geometry that nobody reads after it is drawn for the first time
export function gpuOnly(g) { if (g.index) g.index.onUpload(gone); for (const k in g.attributes) { const a = g.attributes[k]; (a.data || a).onUpload(gone); } return g; }
// normals in 8 bytes and colours in 4 instead of 12 and 12; the shaders see the same values
export function normals(T, n) { const N = n.length / 3, a = new Int16Array(N * 4); for (let i = 0, j = 0; i < N * 3; i += 3, j += 4) { a[j] = Math.round(n[i] * 32767); a[j + 1] = Math.round(n[i + 1] * 32767); a[j + 2] = Math.round(n[i + 2] * 32767); } return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a, 4), 3, 0, true); }
export function colors(T, c) { const N = c.length / 3; for (let i = 0; i < c.length; i++) if (c[i] > 1 || c[i] < 0) return new T.Float32BufferAttribute(c, 3); const a = new Uint8Array(N * 4); for (let i = 0, j = 0; i < N * 3; i += 3, j += 4) { a[j] = c[i] * 255 + 0.5; a[j + 1] = c[i + 1] * 255 + 0.5; a[j + 2] = c[i + 2] * 255 + 0.5; } return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a, 4), 3, 0, true); }
