// Passers-by talk: short calm phrases above their heads, chosen by the place, the weather, the hour and the calendar; recorded synthetic voices read them.
// A single line is a remark to somebody who is beside the speaker, an array is a dialogue of the two; whoever has no company talks on the telephone (CALLS below). Rules for new lines: polite and neutral, true wherever the key is used, no exact
// temperature, price or minute that the game does not show, no word that gives away whether a woman or a man is speaking (otherwise add it to SEX).
export const T = {
  // fits everywhere, at any hour: in a shop, in an underpass, in the street
  any: [
    ['Как у вас дела?', 'Спасибо, всё хорошо. А у вас?', 'Тоже всё хорошо.'], ['Давно не виделись!', 'Да, давно. Как ваши дела?'], ['Не подскажете, который час?', 'Сейчас посмотрю.'], ['Как родители?', 'Всё хорошо, передают привет.'], ['Созвонимся завтра?', 'Да, после обеда удобно.'], ['Где мы договорились встретиться?', 'Там же, где в прошлый раз.'], ['Вам помочь?', 'Спасибо, не нужно.'], ['Как на работе?', 'Всё идёт по плану.'], ['Напомните мне завтра, пожалуйста.', 'Хорошо, напомню.'], ['Ничего не забыли?', 'Нет, всё на месте.']],
  street: ['Осторожнее, здесь скользко.', 'Пойдёмте не спеша.', ['Далеко ещё идти?', 'Нет, совсем рядом.'], ['Извините, вы не знаете, где здесь аптека?', 'К сожалению, не знаю.'], ['Здесь скользко, возьмите меня под руку.', 'Спасибо.'], ['Пройдёмся пешком?', 'Да, с удовольствием.'], ['Перчатки с собой?', 'Да, в кармане.'], ['Нам прямо?', 'Да, прямо и потом направо.']],
  road: ['Давайте перейдём по переходу.', 'Сначала посмотрим по сторонам.', ['Здесь можно перейти?', 'Лучше дойти до перехода.']],
  cold: ['Сегодня морозно.', 'Хорошо, что есть тёплые перчатки.', 'Лучше застегнуться, холодно.', ['Не замёрзли?', 'Нет, спасибо, мне тепло.'], ['Холодно сегодня.', 'Да, настоящая зима.'], ['Зайдём погреться?', 'Да, давайте.']],
  clear: ['Хорошая сегодня погода.', ['Сегодня без снега.', 'Да, и ветра почти нет.']],
  snow: ['Красивый снег.', 'Снег всё идёт.', ['Какой пушистый снег.', 'Да, красиво.'], ['Много снега выпало.', 'Да, но дорожки чистят.']],
  storm: ['Очень сильный ветер.', 'Почти ничего не видно, идите осторожнее.', 'Лучше переждать метель в помещении.', 'Наденьте капюшон.', ['Какая метель!', 'Да, пойдёмте скорее в тепло.'], ['Держитесь рядом со мной.', 'Хорошо.'], ['Это надолго?', 'Надеюсь, скоро стихнет.']],
  morning: ['Сначала кофе, потом дела.', ['Доброе утро!', 'Доброе утро!'], ['Вы сегодня рано.', 'Да, много дел.']],
  day: [['Идём обедать?', 'Да, давайте.'], ['Какие планы на вечер?', 'Побуду дома, почитаю.'], ['Добрый день!', 'Здравствуйте!']],
  evening: ['Зайду в магазин и сразу домой.', ['Добрый вечер!', 'Добрый вечер!'], ['Как прошёл день?', 'Хорошо, спокойно.'], ['Что приготовим на ужин?', 'Можно пельмени.']],
  night: ['Уже поздно, пора домой.', 'Как тихо вокруг.', ['Вызовем такси?', 'Да, так будет удобнее.'], ['Уже поздно.', 'Да, пойдём домой.']],
  stop: ['Подождём, скоро подойдёт.', 'Приготовлю карту заранее.', 'Посмотрю в приложении, когда следующий.', ['Не подскажете, автобус давно был?', 'Не знаю, я только подхожу.'], ['Какой номер вам нужен?', 'Мне подойдёт любой.'], ['Поедем на этом?', 'Нет, подождём следующий.']],
  metro: ['На метро будет быстрее.', ['Вы на метро?', 'Да, так быстрее.'], ['Где встретимся?', 'У входа в метро.'], ['Вам с пересадкой?', 'Нет, мне по прямой.']],
  uni: ['Завтра у нас консультация.', ['Как прошёл зачёт?', 'Хорошо, спасибо.'], ['Ты в библиотеку?', 'Да, нужно подготовиться.'], ['В какой аудитории лекция?', 'Сейчас посмотрю расписание.'], ['Когда экзамен?', 'На следующей неделе.']],
  marx: [['Зайдём в «Сан Сити»?', 'Да, ненадолго.'], ['Вы живёте на левом берегу?', 'Да, недалеко отсюда.']],
  lenin: ['Сфотографируйте меня, пожалуйста, на фоне театра.', ['Какой большой купол!', 'Да, это оперный театр.'], ['Пройдёмся по Красному проспекту?', 'Да, до часовни и обратно.'], ['Вы бывали в оперном театре?', 'Да, на балете. Очень понравилось.']],
  zoo: ['Здесь рядом зоопарк.', ['Сходим в зоопарк?', 'Давайте, зимой там спокойно.'], ['Вход в зоопарк далеко?', 'Нет, это рядом.']],
  station: ['Билеты и паспорт с собой.', 'Посмотрю на табло, с какого пути поезд.', ['Скоро ваш поезд?', 'Да, но время ещё есть.'], ['Помочь вам с чемоданом?', 'Да, спасибо большое.']],
  shop: ['Подскажите, где молочный отдел?', 'Пакет, пожалуйста.', 'Хлеб, молоко, яйца. Кажется, всё.', 'Оплачу картой.', 'Посмотрю срок годности.', ['Что нам ещё нужно?', 'Хлеб и молоко.'], ['Какой сыр возьмём?', 'Давай тот, что обычно.'], ['Вы в кассу?', 'Да, вставайте за мной.'], ['Мандарины возьмём?', 'Да, один килограмм.'], ['Список у тебя?', 'Да, сейчас проверю.']],
  // the last days of December, then the first days of January
  ny: ['Нужно ещё купить подарки.', 'С наступающим вас!', ['С наступающим!', 'Спасибо, и вас!'], ['Ёлку уже поставили?', 'Да, и нарядили.'], ['Где будете встречать Новый год?', 'Дома, с семьёй.']],
  ny2: ['С Новым годом!', ['С Новым годом!', 'И вас с праздником!'], ['Как встретили Новый год?', 'Хорошо, всей семьёй.'], ['Отдыхаете?', 'Да, гуляем понемногу.']],
  fair: ['Красивая ёлка.', 'Давайте сфотографируемся у ёлки.', 'Осторожно, чай горячий.', ['Возьмём горячего чая?', 'Да, с удовольствием.'], ['Красиво украсили.', 'Да, очень уютно.'], ['Погуляем ещё немного?', 'Да, здесь хорошо.']],
  under: ['Здесь нет ветра.', ['В какую сторону нам выходить?', 'Посмотрим на указатель.']],
  kid: ['Мама, смотри, сколько снега!', 'Можно ещё немного погулять?', 'Мне не холодно!', 'Пойдём туда, пожалуйста!', 'Смотри, что я вижу!', 'А мы скоро придём?'],
};

// One side of a telephone call: a person who has nobody beside them takes out the phone and says these lines one after another, listening in between.
// The first line opens the call, the last one ends it; as above, nothing that gives away a woman or a man. Every line is recorded separately, one voice for the whole call.
export const CALLS = {
  any: [['Алло, здравствуйте.', 'Да, мне удобно говорить.', 'Хорошо, тогда созвонимся завтра.'], ['Алло, привет!', 'У меня всё хорошо, а у тебя?', 'Передавай привет родителям.'], ['Да, слушаю вас.', 'Напишите, пожалуйста, адрес сообщением.', 'Спасибо, до свидания.'], ['Алло, плохо слышно.', 'Вот, теперь слышно хорошо.', 'Хорошо, договорились.'], ['Алло, документы у меня с собой.', 'Да, подъеду к вам завтра утром.', 'Спасибо, до встречи.'], ['Алло, мама, привет!', 'Да, шапка на мне, не волнуйся.', 'Позже ещё позвоню. Целую!'], ['Алло, вы по поводу посылки?', 'Да, её можно оставить в пункте выдачи.', 'Спасибо, всего доброго.']],
  street: [['Алло, я уже подхожу.', 'Да, иду пешком, здесь недалеко.', 'Встречай меня у подъезда.'], ['Привет, ты где?', 'А, я тоже на улице.', 'Хорошо, скоро увидимся.'], ['Алло, я немного задержусь.', 'Здесь скользко, иду не спеша.', 'Начинайте без меня.']],
  cold: [['Да, сегодня холодно.', 'Оденься потеплее и возьми перчатки.', 'Всё, до встречи, а то руки мёрзнут.']],
  snow: [['Алло, ты видишь, какой снег?', 'Да, очень красиво.', 'Посмотри в окно!']],
  storm: [['Алло, здесь сильная метель.', 'Нет, всё в порядке, я скоро буду в тепле.', 'Позвоню, как приду.'], ['Лучше сегодня никуда не выходи.', 'Да, почти ничего не видно.', 'Береги себя, пока!']],
  morning: [['Доброе утро!', 'Да, я уже в пути.', 'Скоро буду на месте.']],
  day: [['Добрый день!', 'Да, можно записаться на завтра?', 'Отлично, спасибо большое.']],
  evening: [['Привет, я уже иду домой.', 'Хлеб и молоко? Хорошо, куплю.', 'Скоро буду, ставь чайник.']],
  night: [['Я скоро буду дома, не волнуйся.', 'Да, всё спокойно.', 'Ложись, ключи у меня с собой.']],
  stop: [['Алло, я на остановке.', 'Да, жду автобус.', 'Приеду и сразу позвоню.']],
  metro: [['Давай встретимся у входа в метро.', 'Да, там же, где всегда.', 'Хорошо, до встречи.']],
  uni: [['Привет, ты идёшь на лекцию?', 'Пришли мне, пожалуйста, конспект.', 'Спасибо, увидимся на консультации.']],
  marx: [['Алло, я на площади Маркса.', 'Давай встретимся у «Сан Сити».', 'Договорились, до встречи.']],
  lenin: [['Алло, я на площади Ленина.', 'Да, рядом с оперным театром.', 'Встретимся у входа.']],
  zoo: [['Алло, я у зоопарка.', 'Да, вход совсем рядом.', 'Приезжайте, погуляем вместе.']],
  station: [['Алло, я у вокзала.', 'Да, билет и паспорт с собой.', 'Позвоню из поезда.']],
  shop: [['Алло, я в магазине.', 'Что нужно купить?', 'Хорошо, возьму хлеб и молоко.'], ['Напомни, какой сыр мы берём?', 'Понятно, возьму его.', 'Мандарины тоже куплю.']],
  ny: [['Алло, с наступающим!', 'Спасибо, и вас с праздником!', 'Конечно, приезжайте в гости.'], ['Привет! Ёлку уже нарядили?', 'Здорово! А я сейчас за подарками.', 'Только никому не говори!']],
  ny2: [['Алло, с Новым годом!', 'Спасибо, и вам всего самого доброго.', 'Заходите к нам на чай.']],
  fair: [['Алло, я у большой ёлки.', 'Да, здесь очень красиво.', 'Приходи скорее!']],
  under: [['Алло, я в подземном переходе.', 'Да, здесь плохо слышно.', 'Сейчас выйду и перезвоню.']],
};
export const callKey = (tag, i, s) => tag + i + '|' + s;   // the name of a recording in voice/index.json

// lines that only a woman ('f') or only a man ('m') would say; now every line suits both
export const SEX = new Map();
// what a child does not ask for at night or in a blizzard
const KIDOUT = new Set(['Можно ещё немного погулять?', 'Пойдём туда, пожалуйста!']);

// the calendar of Novosibirsk: 'ny' in the last days of December, 'ny2' in the first days of January, '' on all the others
export function festive() { const d = new Date(Date.now() + 7 * 3600e3), m = d.getUTCMonth(), n = d.getUTCDate(); return m === 11 && n >= 18 ? 'ny' : m === 0 && n <= 10 ? 'ny2' : ''; }

export function createTalk({ THREE, camera, people, context, isMuted, vox }) {
  const css = document.createElement('style'); css.textContent = '#talk{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2}#talk div{position:absolute;left:0;top:0;max-width:230px;width:max-content;box-sizing:border-box;background:#fffffff0;color:#141a26;border-radius:13px;padding:6px 11px;font:600 14px/1.3 "Segoe UI",Roboto,system-ui,sans-serif;box-shadow:0 2px 10px #0005;transition:opacity .25s;opacity:0}#talk div::after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid #0000;border-top-color:#fffffff0;border-bottom:0}#talk .tel::before{content:"";display:inline-block;width:8px;height:13px;margin:0 7px -2px 0;border-radius:2px;background:#141a26;box-shadow:inset 0 0 0 1.5px #141a26,inset 0 0 0 9px #7fb2ff}.intro #talk,.nohud #talk{visibility:hidden}'; document.head.append(css);
  const box = document.createElement('div'); box.id = 'talk'; box.setAttribute('aria-hidden', 'true'); document.body.append(box); const pool = [0, 1, 2].map(() => { const d = document.createElement('div'); box.append(d); return { d, p: null, t: 0 }; });
  let mode = 0, wait = 5, dlg = null, lastP = null; const recent = [], v = new THREE.Vector3(), used = new WeakMap(); try { const m = localStorage.getItem('zael-talk'); if (m !== null && +m >= 0 && +m < 3) mode = +m; } catch (e) {}
  const len = s => 1.5 + s.length * 0.062;
  function voice(s, p, d, k) { if (mode !== 0 || isMuted()) return; { const E = camera.matrixWorld.elements, dx = (p.x ?? camera.position.x) - camera.position.x, dz = (p.z ?? camera.position.z) - camera.position.z, l = Math.hypot(dx, dz) || 1; if (vox && vox.say(k || s, p.kid ? 'k' : p.fem ? 'f' : 'm', p.id | 0, d, p.x === undefined ? 0 : (dx * E[0] + dz * E[2]) / l * 0.7)) return; } const SS = window.speechSynthesis; if (!SS || SS.speaking || SS.pending) return; try { const vs = SS.getVoices().filter(q => /^ru/i.test(q.lang)); if (!vs.length) return; const fem = /female|irina|milena|alena|katya|elena|svetlana|женск|google/i, men = /male|pavel|yuri|dmitr|maxim|мужск/i, own = vs.filter(q => p.fem || p.kid ? fem.test(q.name) : men.test(q.name) && !/female/i.test(q.name)), u = new SpeechSynthesisUtterance(s.replace(/[«»…]/g, ' ')); let h = 0; h = (p.id * 37) % 10 / 10; u.voice = own[p.id % Math.max(1, own.length)] || vs[p.id % vs.length]; u.lang = 'ru-RU'; u.pitch = p.kid ? 1.7 : p.fem ? 1.05 + h * 0.3 : own.length ? 0.8 + h * 0.3 : 0.55 + h * 0.2; u.rate = 1.02 + h * 0.18; u.volume = Math.max(0.1, 0.62 / (1 + (d / 3.5) ** 2)); SS.speak(u); } catch (e) {} }
  const heard = (p, s) => mode === 0 && vox ? vox.dur(s, p.kid ? 'k' : p.fem ? 'f' : 'm') : 0;   // how long the recording lasts: the bubble and the answer wait for it
  // a telephone call: {p: who, c: lines, k: names of the recordings, i: next line, t: until then, e: how far the phone is raised}
  let call = null; const LISTEN = () => 1.3 + Math.random() * 1.5;
  function show(p, s, k) { let b = pool.find(q => q.t > 0 && q.p && q.p.key === p.key) || pool.find(q => q.t <= 0) || pool[0]; b.p = p; b.t = Math.max(k ? 1.2 + s.length * 0.055 : len(s), heard(p, k || s) + 0.4); b.d.textContent = s; b.d.classList.toggle('tel', !!k); b.d.style.opacity = 1; voice(s, p, p.d || 3, k); return b.t; }
  // when everything that fits has been said, the oldest line comes back
  function pick(kid, sa, sb) { const two = sb !== undefined, fits = (s, q) => { const x = SEX.get(s); return !x || x === q; }, C = context(), tags = kid ? ['kid'] : C, home = kid && (C.includes('storm') || C.includes('night')), L = []; for (const t of tags) { const A = T[t] || []; for (const s of A) if (Array.isArray(s) === two && !(home && KIDOUT.has(s)) && (kid || (two ? s.every((q, i) => fits(q, i & 1 ? sb : sa)) : fits(s, sa)))) L.push(s); } if (!L.length) return null; const F = L.filter(s => !recent.includes(s)), s = F.length ? F[Math.random() * F.length | 0] : recent.find(r => L.includes(r)), k = recent.indexOf(s); if (k >= 0) recent.splice(k, 1); recent.push(s); if (recent.length > 36) recent.shift(); return s; }
  // two people are together when they stand near each other or walk the same way side by side; a child talks to a grown-up, a remark is made to somebody, and whoever is alone telephones
  const near = (p, L, R, kid) => { let b = null, m = R; for (const q of L) { if (q.key === p.key || q.kid || q.tel && !kid) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m && (kid || !(q.v > 0.15) === !(p.v > 0.15) && (!(p.v > 0.15) || Math.cos(p.yaw - q.yaw) > 0.7))) { m = d; b = q; } } return b; };
  let lastC = []; function ring(p) { const C = context(), L = []; for (const t of new Set(C)) (CALLS[t] || []).forEach((c, i) => { if (!lastC.includes(t + i)) for (let n = t === 'any' ? 1 : 2; n; n--) L.push([t, i, c]); }); if (!L.length) { lastC = []; return false; } const [t, i, c] = L[Math.random() * L.length | 0]; lastC.push(t + i); if (lastC.length > 9) lastC.shift(); lastP = p.key; call = { key: p.key, c, k: c.map(s => callKey(t, i, s)), i: 0, t: p.tel ? 0.3 : 1.1 }; return true; }
  function begin(L) { const N = L.filter(p => p.d < 11 && p.front && p.key !== lastP).sort((a, b) => a.d - b.d).slice(0, 6); if (!N.length) return false; const lone = [];
    for (const p of N.sort(() => Math.random() - 0.5)) { if (p.tel) { lone.push(p); continue; } const q = near(p, L, p.kid ? 4 : 2.6, p.kid); if (!q) { if (!p.kid && !p.busy) lone.push(p); continue; } if (lone.length && Math.random() < 0.3) break;
      const two = !p.kid && Math.random() < 0.75 ? pick(false, p.fem ? 'f' : 'm', q.fem ? 'f' : 'm') : null, s = two || pick(p.kid, p.fem ? 'f' : 'm'); if (!s || p.kid && !q.fem && s.startsWith('Мама')) continue; lastP = p.key; dlg = { a: p.key, b: q.key, s: two || [s], i: 0, t: 0.25 }; return true; }
    return lone.length ? ring(lone.find(p => p.tel) || lone[0]) : false; }
  // what the people of the talk do with their hands and heads: [person, 'tel'] or [person, 'look', at whom]
  const acts = () => call ? [[call.key, 'tel']] : dlg ? [[dlg.a, 'look', dlg.b], [dlg.b, 'look', dlg.a]] : [];
  function update(dt, on) {
    if (!on || mode === 2) { if (dlg || call || pool.some(b => b.t > 0)) { dlg = call = null; for (const b of pool) { b.t = 0; b.p = null; b.d.style.opacity = 0; } } return; }
    let L = null; if (call) { if ((call.t -= dt) <= 0) { L = people(); const p = L.find(q => q.key === call.key); if (!p || p.d > 19 || call.i >= call.c.length) call = null; else { const i = call.i++; call.t = show(p, call.c[i], call.k[i]) + (call.i < call.c.length ? LISTEN() : 0.7); } } } else if (!dlg) { if ((wait -= dt) < 0) { wait = begin(L = people()) ? 5 + Math.random() * 9 : 1.5; } } else if ((dlg.t -= dt) <= 0) { if (dlg.i >= dlg.s.length) dlg = null; else { L = people(); const k = dlg.i & 1 ? dlg.b : dlg.a, p = L.find(q => q.key === k); if (!p || p.d > 17) dlg = null; else { const s = dlg.s[dlg.i++]; show(p, s); dlg.t = Math.max(len(s) * 0.86, heard(p, s) + 0.25); } } }
    if (!pool.some(b => b.t > 0)) return; L = L || people(); const W = innerWidth, H = innerHeight;
    for (const b of pool) { if (b.t <= 0) continue; b.t -= dt; const p = L.find(q => q.key === b.p.key); if (!p || b.t <= 0) { b.t = 0; b.d.style.opacity = 0; continue; } v.set(p.x, p.y, p.z); const dx = v.x - camera.position.x, dz = v.z - camera.position.z; v.project(camera); if (v.z > 1 || p.d > 18) { b.d.style.opacity = 0; continue; } const k = Math.max(0.72, Math.min(1, 1.15 - p.d * 0.03)); b.d.style.opacity = 1; b.d.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px,${((0.5 - v.y * 0.5) * H).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; } }
  return { update, acts, around: people, ring, say: (p, s) => { show(p, s); }, get call() { return call; }, get dlg() { return dlg; }, voice, get mode() { return mode; }, setMode(m) { mode = m; try { localStorage.setItem('zael-talk', m); } catch (e) {} if (m !== 0 && window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {} }, get active() { return pool.filter(b => b.t > 0).map(b => b.d.textContent); }, now() { wait = 0; }, hush() { wait = Math.max(wait, 4); }, TXT: T };
}
