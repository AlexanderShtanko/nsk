// Recorded voices of passers-by, passengers and the stop announcements. The clips are synthetic speech made beforehand (see licenses.txt), so they sound
// on every device; the browser's own speech is only the fallback for a line that has no clip.
const key = s => s.replace(/[«»„“"]/g, '').trim().toLowerCase();
export function createVoice({ getAC, getAud, isMuted }) {
  let idx = null, state = 0; const pack = {}, buf = new Map(), live = new Set(); let ann = [], played = [];
  function load() { if (state) return; state = 1; const get = n => fetch('./voice/' + n + '.mp3').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => { pack[n] = b; }); fetch('./voice/index.json').then(r => r.json()).then(j => { idx = j; return Promise.all([get('f'), get('m')]).then(() => get('a')); }).catch(e => { console.warn('voice', e.message); setTimeout(() => { state = 0; }, 20000); }); }
  // the conversations of the New Year evening: fetched only when the evening begins
  let ex = 0; function extra() { if (ex) return; ex = 1; fetch('./voice/s.mp3').then(r => { if (!r.ok) throw new Error('s'); return r.arrayBuffer(); }).then(b => { pack.s = b; }).catch(() => { setTimeout(() => { ex = 0; }, 20000); }); }
  const find = (v, t) => { const e = idx && idx[v] && idx[v][key(t)]; return e && pack[e[0]] ? e : null; };
  function decode(e) { const k = e[0] + e[1]; let p = buf.get(k); if (p) { buf.delete(k); buf.set(k, p); return p; } p = getAC().decodeAudioData(pack[e[0]].slice(e[1], e[1] + e[2])); buf.set(k, p); p.catch(() => buf.delete(k)); if (buf.size > 48) buf.delete(buf.keys().next().value); return p; }
  function start(b, at, vol, rate, pan) { const AC = getAC(), A = getAud(), s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); let o = g; if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; } o.connect(A.masterNode); s.start(at); live.add(s); s.onended = () => { live.delete(s); o.disconnect(); }; played.push(Math.round(b.duration * 100) / 100); if (played.length > 30) played.shift(); return s; }
  const ready = () => { const AC = getAC(); return AC && getAud() && AC.state === 'running' && !isMuted(); };
  return { load, extra, get ready() { return !!(idx && pack.a); }, get played() { return played; }, get live() { return live.size; }, find,
    dur(t, v) { const e = find(v, t) || find(v === 'f' ? 'm' : 'f', t); return e ? e[3] / 0.95 : 0; },
    // v: 'f' woman, 'm' man, 'k' child; id gives every person a slightly different pitch
    say(t, v, id = 0, d = 3, pan = 0) {   // t may be the name of a recording of a telephone call (callKey in talk.js)
      if (isMuted()) return true; if (!ready()) return false; const e = find(v, t) || find(v === 'f' ? 'm' : 'f', t); if (!e) return false; if (live.size > 3) return true; decode(e).then(b => { if (ready()) start(b, 0, 2.2 / (1 + (d / 4.5) ** 2), 0.95 + (id * 37 % 11) * 0.01, Math.max(-0.8, Math.min(0.8, pan))); }).catch(() => {}); return true; },
    // the navigator of the car: one phrase at a time
    nav(t) { if (!ready()) return 0; const e = find('n', t); if (!e) return 0; decode(e).then(b => { if (ready()) start(b, 0, 0.95, 1, 0); }).catch(() => {}); return e[3]; },
    // an announcement is put together from the phrase and the name of the stop
    announce(txt) { for (const s of ann) try { s.stop(); } catch (e) {} ann = []; if (!ready()) return false; const L = []; for (const m of txt.matchAll(/«(.+?)»|Осторожно, двери закрываются|Следующая остановка|Следующая станция|Остановка|Станция|Конечная|Поезд дальше не идёт/g)) { const e = find('a', m[1] || (/Осторожно|Конечная/.test(m[0]) ? m[0] + '.' : /Поезд/.test(m[0]) ? 'Поезд дальше не идёт, просьба выйти из вагонов.' : m[0])); if (!e) return false; L.push([e, m[1] ? 0.04 : 0.28]); } if (!L.length) return false; const my = ann;
      Promise.all(L.map(q => decode(q[0]))).then(B => { if (my !== ann || !ready()) return; let t = getAC().currentTime + 0.75; B.forEach((b, i) => { t += L[i][1]; ann.push(start(b, t, 0.95, 1, 0)); t += b.duration; }); }).catch(() => {}); return true; },
    probe() { const n = getAC().createAnalyser(); getAud().masterNode.connect(n); return n; },
    stop() { for (const s of live) try { s.stop(); } catch (e) {} ann = []; } };
}
