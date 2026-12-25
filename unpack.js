// Packed binary parts of the .json files: numbers of one kind lie together and as differences, so the server's gzip makes them much smaller.
// z = { n: size, s: [[offset, count, components, bytes, mode], ...] }; mode 0: as it is, 1: split into planes, 2: differences split into planes, 3: 16-bit differences of floats
export function unpack(t, z) {
  const b = atob(t), src = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) src[i] = b.charCodeAt(i); if (!z) return src.buffer;
  const buf = new ArrayBuffer(z.n), u8 = new Uint8Array(buf); let p = 0;
  for (const [o, n, c, w, m] of z.s) {
    if (!m) { u8.set(src.subarray(p, p + n * c * w), o); p += n * c * w; continue; }
    const N = n * c, out = w === 4 ? new Float32Array(buf, o, N) : w === 2 ? new Uint16Array(buf, o, N) : new Uint8Array(buf, o, N);
    for (let k = 0; k < c; k++) { let v = 0; const q = p + k * n; for (let i = 0; i < n; i++) { let a = src[q + i]; if (w > 1) a |= src[q + N + i] << 8; if (m > 1) { a = a >> 1 ^ -(a & 1); v = a = v + a; } out[i * c + k] = m === 3 ? (a << 16 >> 16) * z.f : a; } }
    p += N * (w > 1 ? 2 : 1); }
  return buf;
}
