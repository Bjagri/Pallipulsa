{
const D = makeData(), Engine = makeEngine(), $ = i => document.getElementById(i), svg = $('panel');
const COL = ['#1c6cff', '#f2b100', '#0a9a68', '#e2432a', 'var(--w0)', '#d64fb0'];
const isOut = id => Engine.OUTS.includes(id) || Engine.BOTH.includes(id);
const PIN = Object.fromEntries(D.pins.map(p => [p.id, p])), KN = Object.fromEntries(D.knobs.map(p => [p.id, p])), SW = Object.fromEntries(D.sw.map(p => [p.id, p]));
let st = D.state(0), node = null, ctx = null, playing = true, lat = null;
const undo = [], redo = [];

// ---- teikning ----
const pol = (x, y, r, v) => { const a = (-225 + 270 * v) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; };
const arc = (x, y, r, v) => { const [a, b] = pol(x, y, r, 0), [c, d] = pol(x, y, r, v); return `M${a} ${b}A${r} ${r} 0 ${v > .667 ? 1 : 0} 1 ${c} ${d}`; };
svg.innerHTML = D.box.map(b => `<rect class="bx" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="9"/>` + (b.t ? `<path class="tb" d="M${b.x + (b.w < 50 ? 4 : 9)} ${b.y}h${b.t.length * 7.6 + 12}v13q0 4-4 4h-${b.t.length * 7.6 + 4}q-4 0-4-4z"/><text class="t" x="${b.x + (b.w < 50 ? 10 : 15) + b.t.length * 3.8}" y="${b.y + 12.5}">${b.t}</text>` : '')).join('')
  + D.txt.map(([x, y, t]) => `<text x="${x}" y="${y}">${t}</text>`).join('')
  + `<g stroke="var(--ink)" stroke-width="2" fill="none"><path d="M38 282H74M50 275v14l12-7zM62 275v14M38 336H53M59 336H74M53 328v16M59 328v16M38 390H53M59 390H74M53 382v16M59 382v16M40 444h5v-7h6v7h4M60 437q1 7 8 7h4M40 498h5v-7h6v7h4M60 491q1 7 8 7h4"/></g>`
  + `<g id="scr" style="cursor:pointer"><rect x="18" y="32" width="174" height="88" rx="6" fill="var(--ink)"/><path d="M18 98H192" stroke="var(--dim)" stroke-width="1" opacity=".6"/><path id="wave" fill="none" stroke="#ff6a4d" stroke-width="2"/></g>`
  + D.leds.map(l => `<circle class="led" id="led-${l.id}" cx="${l.x}" cy="${l.y}" r="5"/>`).join('')
  + D.sw.map(s => { const w = Math.max(...s.labels.map(l => l.length)) * 6.6 + 9, n = s.opts.length; return `<g class="sw" id="s-${s.id}" tabindex="0" role="button" data-el="s:${s.id}"><rect class="h" style="stroke:none;fill:transparent" x="${s.x - w * n / 2}" y="${s.y - 15}" width="${w * n}" height="30"/>` + s.opts.map((o, i) => `<g data-o="${o}"><rect x="${s.x - w * n / 2 + i * w}" y="${s.y - 10}" width="${w}" height="20" rx="3"/><text x="${s.x - w * n / 2 + (i + .5) * w}" y="${s.y + 4}">${s.labels[i]}</text></g>`).join('') + '</g>'; }).join('')
  + D.knobs.map(k => `<g class="kn" id="k-${k.id}" tabindex="0" role="slider" aria-label="${k.l}" aria-valuemin="0" aria-valuemax="100" data-el="k:${k.id}"><circle class="h" cx="${k.x}" cy="${k.y}" r="${k.r + 9}" style="fill:transparent"/><path class="ring" d="${arc(k.x, k.y, k.r + 2, 1)}"/><path class="arc"/><circle cx="${k.x}" cy="${k.y}" r="${k.r - 3}"/><line/><text x="${k.x}" y="${k.y + k.r + 15}">${k.l}</text></g>`).join('')
  + D.pads.map(p => p.id === 'cv' ? `<g class="pad" data-el="p:cv${p.c}" data-p="cv" data-c="${p.c}"><rect class="h" x="${p.x - 27}" y="${p.y - 22}" width="68" height="70" rx="7"/><rect id="cvb${p.c}" x="${p.x - 25}" y="${p.y + 46}" width="64" height="0" style="fill:var(--hot);stroke:none"/></g>` : `<g class="pad" id="pad-${p.id}${p.c ?? ''}" tabindex="0" role="button" aria-label="${p.l}${p.c !== undefined ? ' ' + D.NAMES[p.c] : ''}" data-el="p:${p.id}${p.c ?? ''}" data-p="${p.id}" data-c="${p.c ?? ''}"><circle cx="${p.x}" cy="${p.y}" r="${p.r}"/><text x="${p.x}" y="${p.y + 4}">${p.l}</text></g>`).join('')
  + D.pins.map(p => { const sd = p.side === 'r'; return `<g class="pin${isOut(p.id) ? ' out' : ''}" id="n-${p.id}" data-el="n:${p.id}"><circle class="h" cx="${p.x}" cy="${p.y}" r="13"/><circle class="o" cx="${p.x}" cy="${p.y}" r="6.5"/><circle class="v" cx="${p.x}" cy="${p.y}" r="4.6"/><text x="${p.x + (sd ? 9.5 : 0)}" y="${p.y + (sd ? 4 : 17)}" ${sd ? 'style="text-anchor:start"' : ''}>${p.l}</text></g>`; }).join('')
  + [210, 400, 590, 780].map((x, c) => `<g class="smp" data-smp="${c}" tabindex="0" role="button" aria-label="Velja hljóð, ${D.NAMES[c]}"><rect x="${x + 80}" y="752" width="97" height="20" rx="3"/><text x="${x + 85}" y="766" id="smn${c}"></text></g>`).join('')
  + '<g id="cables"></g>';
const knobEl = {}; for (const k of D.knobs) { const g = $('k-' + k.id); knobEl[k.id] = { g, a: g.querySelector('.arc'), l: g.querySelector('line') }; }
function drawKnob(id) { const k = KN[id], v = st.k[id], e = knobEl[id]; e.a.setAttribute('d', arc(k.x, k.y, k.r + 2, Math.max(v, .001))); const [a, b] = pol(k.x, k.y, k.r * .35, v), [c, d] = pol(k.x, k.y, k.r - 7, v); for (const [n, q] of [['x1', a], ['y1', b], ['x2', c], ['y2', d]]) e.l.setAttribute(n, q); e.g.setAttribute('aria-valuenow', Math.round(v * 100)); }
function drawSw(id) { for (const g of $('s-' + id).querySelectorAll('[data-o]')) { const on = g.dataset.o === st.s[id]; g.children[0].classList.toggle('on', on); g.children[1].classList.toggle('ont', on); } }
const sag = (a, b, c, d) => { const l = Math.hypot(c - a, d - b), m = Math.min(70, 14 + l * .16); return `M${a} ${b}C${a + (c - a) * .25} ${b + (d - b) * .25 + m} ${a + (c - a) * .75} ${b + (d - b) * .75 + m} ${c} ${d}`; };
let temp = null;
function drawCables() {
  $('cables').innerHTML = st.w.map(([a, b, c], i) => { const p = PIN[a], q = PIN[b], d = sag(p.x, p.y, q.x, q.y); return `<path class="sh" d="${d}" transform="translate(2 4)"/><path d="${d}" style="stroke:${COL[(c ?? i) % 6]}"/>`; }).join('') + (temp ? `<path d="${sag(...temp)}" style="stroke:#1c6cff" stroke-dasharray="2 9"/>` : '');
}

// ---- samband við vélina ----
let q = []; const send = m => { if (!node) return; q.push(m); if (q.length === 1) queueMicrotask(() => { const a = q; q = []; node.post(a); }); };
const allMsgs = () => [...Object.entries(st.k).map(([id, v]) => ({ t: 'k', id, v })), ...Object.entries(st.s).map(([id, v]) => ({ t: 's', id, v })), { t: 'w', v: st.w }, ...st.p.map((v, i) => ({ t: 'pat', b: i >> 2, c: i & 3, v })), ...smpMsgs(), { t: 'bank', v: st.bank }, { t: 'play', v: playing }];
let starting = null;
function start() {
  if (node) { ctx.resume(); return Promise.resolve(); }
  return starting ||= (async () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ctx.resume();
    let ok = false;
    if (ctx.audioWorklet) {
      const src = `const makeEngine=${makeEngine};(${engineWorklet})();`;
      for (const url of ['engine.js', URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))]) if (!ok) try { await ctx.audioWorklet.addModule(url); ok = true; } catch (e) { }
    }
    if (ok) {
      const w = new AudioWorkletNode(ctx, 'palli-pulsa', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { init: allMsgs() } });
      w.port.onmessage = e => status(e.data); w.connect(ctx.destination); node = { post: a => w.port.postMessage(a), kind: 'worklet' };
    } else {
      const e = new Engine(ctx.sampleRate); allMsgs().forEach(m => e.msg(m)); const s = ctx.createScriptProcessor(1024, 0, 2);
      s.onaudioprocess = v => { e.render(v.outputBuffer.getChannelData(0), v.outputBuffer.getChannelData(1)); status(e.status()); }; s.connect(ctx.destination); node = { post: a => a.forEach(m => e.msg(m)), kind: 'script', keep: s };
    }
    window.__node = node; $('power').textContent = 'Slökkva'; $('led-pwr').style.fill = '#19c37d';
  })();
}
$('power').onclick = async () => { if (!node) { await start(); return; } const on = ctx.state === 'running'; await (on ? ctx.suspend() : ctx.resume()); $('power').textContent = on ? 'Kveikja' : 'Slökkva'; $('led-pwr').style.fill = on ? '' : '#19c37d'; };

// ---- staða, afturköllun, vistun ----
const snap = () => JSON.stringify(st); let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('palli-pulsa1', snap()); } catch (e) { } }, 400); }
function push() { undo.push(snap()); if (undo.length > 80) undo.shift(); redo.length = 0; btns(); }
const btns = () => { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; };
function apply(s) {
  st = s; syncSmp(); for (const k of D.knobs) drawKnob(k.id); for (const k of D.sw) drawSw(k.id); drawCables(); chips(); drawLoop(); btns(); save(); for (const m of allMsgs()) send(m);
}
function valid(o) { // óþekkt gildi falla út
  const s = D.state(5); if (!o || typeof o !== 'object') return null;
  for (const k in s.k) if (Number.isFinite(o.k?.[k])) s.k[k] = Math.min(1, Math.max(0, o.k[k]));
  for (const k in s.s) if (SW[k].opts.includes(o.s?.[k])) s.s[k] = o.s[k];
  if (Array.isArray(o.w)) s.w = o.w.filter(w => Array.isArray(w) && Object.hasOwn(PIN, w[0]) && Object.hasOwn(PIN, w[1])).slice(0, 300).map(([a, b, c]) => Number.isInteger(c) && c >= 0 ? [a, b, c] : [a, b]);
  if (Array.isArray(o.p)) s.p = s.p.map((_, i) => (Array.isArray(o.p[i]) ? o.p[i] : []).filter(n => Array.isArray(n) && n.length > 3 && n.every(Number.isFinite)).slice(0, 512).map(([a, l, v, n]) => [((a | 0) % 512 + 512) % 512, Math.min(512, Math.max(1, l | 0)), Math.min(1, Math.max(.05, v)), Math.min(127, Math.max(0, n | 0))]));
  if (Array.isArray(o.m)) s.m = s.m.map((_, i) => typeof o.m[i] === 'string' ? o.m[i].slice(0, 400) : null);
  if ([0, 1, 2, 3].includes(o.bank)) s.bank = o.bank; return s;
}
$('undo').onclick = () => { if (undo.length) { redo.push(snap()); apply(JSON.parse(undo.pop())); } };
$('redo').onclick = () => { if (redo.length) { undo.push(snap()); apply(JSON.parse(redo.pop())); } };
$('preset').innerHTML = '<option value="" disabled>Eigin uppsetning</option>' + D.presets.map((p, i) => `<option value="${i}">${p.n}</option>`).join(''); $('preset').value = 0;
$('preset').onchange = e => { push(); const n = D.state(+e.target.value); st.m.forEach((m, c) => { n.m[c] = m; if (m && st.s['src' + c] === 'SMP') { n.s['src' + c] = 'SMP'; for (const k of Object.keys(OPEN[c])) n.k[k] = st.k[k]; } }); apply(n); send({ t: 'rst' }); };
$('clear').onclick = () => { push(); st.w = []; wired(); };
$('wipe').onclick = () => { push(); for (let c = 0; c < 4; c++) setPat(c, []); drawLoop(); };
$('rand').onclick = () => {
  const o = D.pins.filter(p => isOut(p.id) && !['gnd', 'v10'].includes(p.id) && !/^midi[2-4]/.test(p.id)), i = D.pins.filter(p => Engine.INS.includes(p.id) && !['scope', 'mixin', 'lrst'].includes(p.id) && !/^(att|vca|sw|inv|p)\d/.test(p.id)), r = a => a[Math.random() * a.length | 0];
  connect(r(o).id, r(i).id); sel('n:' + st.w.at(-1)[1]);
};
$('share').onclick = () => { $('io').hidden = !$('io').hidden; if (!$('io').hidden) { $('code').value = snap(); $('iomsg').textContent = 'Kóðinn geymir alla uppsetninguna: takka, snúrur og nótur.'; } };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('code').value); $('iomsg').textContent = 'Afritað.'; } catch (e) { $('code').select(); $('iomsg').textContent = 'Kóðinn er valinn, afritaðu hann með lyklaborðinu.'; } };
$('load').onclick = () => { let s = null; try { s = valid(JSON.parse($('code').value)); } catch (e) { } if (!s) { $('iomsg').textContent = 'Þetta er ekki gildur kóði.'; return; } push(); apply(s); $('preset').value = ''; $('iomsg').textContent = 'Opnað.'; };

// ---- hljóðasafn ----
const lib = new Map(), VN = ['BD', 'BASS', 'SD', 'HHT'], buf = [null, null, null, null]; // buf: {key, d}
// takkar sem opnast þegar hljóð er sett á rödd, svo það heyrist óbreytt
const OPEN = [{ bdtune: .22, bdpitch: 0, bddrive: .4, att_0: 0, rel_0: .75 }, { bstune: .5, shape: 0, warp: 0, lpf: 1, lpq: .1, att_1: 0, rel_1: .7 }, { sdtune: .6, clap: 0, sdmix: 0, att_2: 0, rel_2: .75 }, { hhtune: .6, hhwarp: 0, hpf: 0, hpq: 0, att_3: 0, rel_3: .7 }];
const smpMsgs = () => buf.map((b, c) => ({ t: 'smp', c, d: b?.d || null, sr: 48000 }));
const base = k => k.split('/').pop().replace(/\.\w+$/, '');
const smpName = () => st.m.forEach((m, c) => { const n = m ? base(m) : 'Velja hljóð'; $('smn' + c).textContent = (m && !lib.has(m) ? '? ' : '') + (n.length > 15 ? n.slice(0, 14) + '…' : n); });
async function decode(key) {
  const b = await Samples.decoder().decodeAudioData(await lib.get(key).arrayBuffer()), n = Math.min(b.length, 48000 * 20), d = new Float32Array(n + 1); let pk = 0;
  for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] += x[i]; }
  for (const v of d) if (Math.abs(v) > pk) pk = Math.abs(v); if (pk > 1e-5) for (let i = 0; i < n; i++) d[i] *= .95 / pk; return d;
}
async function syncSmp() {
  smpName(); drawLib();
  await Promise.all(st.m.map(async (m, c) => {
    if ((buf[c]?.key ?? null) === m) return; let d = null;
    if (m && lib.has(m)) try { d = await decode(m); } catch (e) { $('libmsg').textContent = `Vafrinn getur ekki lesið ${base(m)}.`; }
    if (st.m[c] !== m) return; buf[c] = m && d ? { key: m, d } : null; send({ t: 'smp', c, d, sr: 48000 });
  }));
}
function assign(c, key, keepUndo) {
  if (!keepUndo) push(); if (st.s['src' + c] !== 'SMP' || !st.m[c]) for (const [k, v] of Object.entries(OPEN[c])) { st.k[k] = v; drawKnob(k); send({ t: 'k', id: k, v }); }
  st.m[c] = key; st.s['src' + c] = 'SMP'; drawSw('src' + c); send({ t: 's', id: 'src' + c, v: 'SMP' }); save(); return syncSmp();
}
const GUESS = [/kick|\bbd\b|bassdrum|bass drum/i, /808|\bsub|bass|reese/i, /snare|clap|\bsd\b|rim|snap/i, /hat|\bhh|\boh\b|\bch\b|cymbal|ride|shaker|perc|tamb/i];
const guess = k => { const n = GUESS.findIndex(r => r.test(base(k))); return n >= 0 ? n : GUESS.findIndex(r => r.test(k)); };
$('kit').onclick = () => {
  if (!lib.size) return; push(); const g = [[], [], [], []], all = [...lib.keys()]; for (const k of all) { const n = guess(k); if (n >= 0) g[n].push(k); }
  g.forEach((a, c) => { if (!a.length && g.some(x => x.length)) return; const p = a.length ? a : all; assign(c, p[Math.random() * p.length | 0], true); });
};
let pv = null;
async function preview(key) { await start(); try { const d = await decode(key); pv?.stop(); const b = ctx.createBuffer(1, d.length, 48000); b.copyToChannel(d, 0); pv = ctx.createBufferSource(); pv.buffer = b; const g = ctx.createGain(); g.gain.value = .5; pv.connect(g).connect(ctx.destination); pv.start(); } catch (e) { $('libmsg').textContent = `Vafrinn getur ekki lesið ${base(key)}.`; } }
function drawLib() {
  const q = $('find').value.toLowerCase(), all = [...lib.keys()].sort((a, b) => a.localeCompare(b, 'is', { numeric: true })), hit = all.filter(k => k.toLowerCase().includes(q));
  $('find').hidden = $('kit').hidden = $('libclear').hidden = !lib.size;
  $('list').replaceChildren(...hit.slice(0, 200).map(k => {
    const r = document.createElement('div'), n = document.createElement('button'), s = document.createElement('small'); n.className = 'nm'; n.textContent = base(k); n.title = 'Hlusta'; s.textContent = k.split('/').slice(0, -1).join(' / '); n.append(s); n.onclick = () => preview(k); r.append(n);
    VN.forEach((v, c) => { const b = document.createElement('button'); b.textContent = v; b.title = `Setja á ${D.NAMES[c]}`; if (st.m[c] === k) b.className = 'on'; b.onclick = () => assign(c, k); r.append(b); }); return r;
  }));
  if (lib.size) $('libmsg').textContent = `${lib.size} hljóð í safninu.` + (hit.length > 200 ? ` Sýni 200 af ${hit.length}, leitaðu til að þrengja.` : '') + ' Smelltu á nafn til að hlusta og á rödd til að nota hljóðið þar.';
}
async function addFiles(files, voice) {
  $('libmsg').textContent = 'Les skrár…';
  let r; try { r = await Samples.read(files); } catch (e) { $('libmsg').textContent = `Gat ekki lesið skrána: ${e.message}`; return; }
  if (!r.length) { $('libmsg').textContent = 'Engin hljóð fundust í þessum skrám.'; return; }
  const first = !lib.size; for (const [k, b] of r) lib.set(k, b); const ok = await Samples.save(r); drawLib();
  if (!ok) $('libmsg').textContent += ' Vafrinn vildi ekki geyma þau, svo þau hverfa þegar síðunni er lokað.';
  if (voice !== undefined) assign(voice, r[0][0]); else if (first && !st.m.some(Boolean)) $('kit').click(); else { buf.forEach((b, c) => { if (!b) buf[c] = null; }); syncSmp(); }
}
let wantV; $('addsmp').onclick = () => { wantV = undefined; $('files').click(); };
$('files').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addFiles(f, wantV); };
$('find').oninput = drawLib;
$('libclear').onclick = async () => { const b = $('libclear'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Staðfesta tæmingu'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Tæma safnið'; }, 3000); return; } b.dataset.sure = ''; b.textContent = 'Tæma safnið'; lib.clear(); await Samples.clear(); push(); st.m = [null, null, null, null]; for (let c = 0; c < 4; c++) setS('src' + c, 'SYN'); syncSmp(); $('libmsg').textContent = 'Safnið er tómt. Dragðu hljóðskrár eða zip-pakka hingað.'; };
const pickFor = g => { if (!g) return; if (lib.size) $('lib').scrollIntoView({ block: 'start' }); else { wantV = +g.dataset.smp; $('files').click(); } };
svg.addEventListener('click', e => pickFor(e.target.closest('.smp'))); svg.addEventListener('keydown', e => { if (e.key === 'Enter') pickFor(e.target.closest('.smp')); });
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); document.body.classList.add('drop'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
addEventListener('drop', e => {
  if (!e.dataTransfer?.files.length) return; e.preventDefault(); document.body.classList.remove('drop'); const f = [...e.dataTransfer.files]; let v;
  if (e.target.closest?.('#panel') && f.length === 1 && !/\.zip$/i.test(f[0].name)) { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * 1200 / r.width; v = [210, 400, 590, 780].findIndex(a => x >= a && x < a + 190); if (v < 0) v = undefined; }
  addFiles(f, v);
});
async function initLib() { for (const [k, b] of await Samples.load()) lib.set(k, b); drawLib(); buf.fill(null); syncSmp(); }

// ---- hjálparlína og snúrulisti ----
let cur = null;
function sel(el) {
  cur = el; svg.querySelectorAll('.sel').forEach(e => e.classList.remove('sel')); svg.querySelector(`[data-el="${el}"]`)?.classList.add('sel');
  const [t, id] = el.split(':'), it = t === 'k' ? KN[id] : t === 's' ? SW[id] : t === 'n' ? PIN[id] : D.pads.find(p => p.id + (p.c ?? '') === id);
  const b = document.createElement('b'); b.textContent = (it.l || it.labels?.join(' / ') || 'CV') + (t === 'k' ? ` ${Math.round(st.k[id] * 100)}%` : '') + '  '; $('help').replaceChildren(b, it.h); chips();
}
const label = id => { const p = PIN[id], b = D.box.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h), a = /^att(\d)/.exec(id); return `${a ? 'ATT ' + a[1] : b?.t || ''} ${p.l}`.trim(); };
function chips() {
  const c = $('chips'); c.replaceChildren(); if (!cur?.startsWith('n:')) return; const id = cur.slice(2);
  st.w.forEach((w, i) => { if (w[0] !== id && w[1] !== id) return; const b = document.createElement('button'); b.textContent = `${label(w[0] === id ? w[1] : w[0])} ×`; b.title = 'Taka snúruna úr'; b.onclick = () => { push(); st.w.splice(i, 1); wired(); }; c.append(b); });
}
function wired() { drawCables(); chips(); save(); send({ t: 'w', v: st.w }); }
let nextCol = 0;
function connect(a, b) { if (a === b) return; push(); const i = st.w.findIndex(w => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a)); if (i >= 0) st.w.splice(i, 1); else st.w.push([a, b, nextCol++ % 6]); wired(); }

// ---- mús og snerting ----
const pt = e => { const r = svg.getBoundingClientRect(), k = 1200 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
const near = ([x, y]) => { let b = null, m = 18; for (const p of D.pins) { const d = Math.hypot(p.x - x, p.y - y); if (d < m) { m = d; b = p; } } return b; };
let armed = null; const drags = new Map(), held = {};
function arm(id) { if (armed) $('n-' + armed).classList.remove('arm'); armed = id; if (id) $('n-' + id).classList.add('arm'); }
function setK(id, v) { st.k[id] = Math.min(1, Math.max(0, v)); drawKnob(id); send({ t: 'k', id, v: st.k[id] }); save(); if (cur === 'k:' + id) sel(cur); }
function setS(id, v) { st.s[id] = v; drawSw(id); send({ t: 's', id, v }); save(); }
function pad(id, c, on) {
  const el = $('pad-' + id + (c ?? '')); el?.classList.toggle('dn', on); held[id + (c ?? '')] = on;
  if (on) start();
  if (id === 'rst') { if (on) send({ t: 'rst' }); return; }
  if (on && (id === 'add' || id === 'del') && st.s['rec' + c] === 'rec' && !held.B) push();
  send({ t: 'sens', id, c, v: on ? 1 : 0 });
  if (id === 'B' && !on) for (const s of ['L', 'M']) if (latched[s]) { latched[s] = false; pad(s, undefined, false); }
}
const latched = {};
svg.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-el]'); if (e.target.closest('#scr')) { scD = scD === 24 ? 96 : scD === 96 ? 4 : 24; send({ t: 'scdiv', v: scD }); return; }
  if (!g || e.button) return; const [t, id] = g.dataset.el.split(':'); sel(g.dataset.el);
  if (learn && t !== 'n' && t !== 's') { learnT = g.dataset.el; $('help').textContent = 'Hreyfðu nú stýringu eða ýttu á nótu á MIDI-tækinu.'; return; }
  if (learn && /^midi[1-4]$/.test(id)) { learnT = g.dataset.el; $('help').textContent = 'Hreyfðu nú stýringu eða ýttu á nótu á MIDI-tækinu.'; return; }
  if (t === 's') { const o = e.target.closest('[data-o]')?.dataset.o, op = SW[id].opts; push(); setS(id, o && o !== st.s[id] ? o : op[(op.indexOf(st.s[id]) + 1) % op.length]); return; }
  e.preventDefault(); g.focus?.({ preventScroll: true }); svg.setPointerCapture(e.pointerId);
  if (t === 'k') { push(); drags.set(e.pointerId, { t, id, y: e.clientY, v: st.k[id] }); }
  else if (t === 'n') { const p = PIN[id]; drags.set(e.pointerId, { t, id, moved: false, x: e.clientX, y: e.clientY }); }
  else { const c = g.dataset.c === '' ? undefined : +g.dataset.c, p = g.dataset.p; drags.set(e.pointerId, { t, p, c, at: performance.now() });
    if (p === 'cv') { start(); cvMove(e, c); } else if (latched[p]) { latched[p] = false; drags.delete(e.pointerId); pad(p, c, false); } else pad(p, c, true); }
});
function cvMove(e, c) { const y = pt(e)[1], v = Math.min(1, Math.max(.03, (772 - y) / 70)); send({ t: 'cv', i: c, v }); cvBar(c, v); }
function cvBar(c, v) { const b = $('cvb' + c); b.setAttribute('y', 770 - v * 66); b.setAttribute('height', v * 66); }
svg.addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId); if (!d) return;
  if (d.t === 'k') setK(d.id, d.v + (d.y - e.clientY) / (e.shiftKey ? 900 : 180));
  else if (d.t === 'n') { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true; if (d.moved) { const p = PIN[d.id]; temp = [p.x, p.y, ...pt(e)]; drawCables(); } }
  else if (d.p === 'cv') cvMove(e, d.c);
});
const up = e => {
  const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId);
  if (d.t === 'n') {
    temp = null; const p = e.type === 'pointerup' && d.moved ? near(pt(e)) : null;
    if (d.moved) { arm(null); if (p && p.id !== d.id) { connect(d.id, p.id); sel('n:' + p.id); } }
    else if (armed && armed !== d.id) { const a = armed; arm(null); connect(a, d.id); sel('n:' + d.id); } else arm(armed ? null : d.id);
    drawCables();
  } else if (d.t === 'p') {
    if (d.p === 'cv') { send({ t: 'cv', i: d.c, v: 0 }); cvBar(d.c, 0); }
    else if ('BLM'.includes(d.p) && performance.now() - d.at < 250) latched[d.p] = true;
    else pad(d.p, d.c, false);
  }
};
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
svg.addEventListener('dblclick', e => {
  const g = e.target.closest('[data-el]') || document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-el]'); const p = near(pt(e));
  if (p) { const i = st.w.findLastIndex(w => w.includes(p.id)); arm(null); if (i >= 0) { push(); st.w.splice(i, 1); wired(); } return; }
  if (g?.dataset.el.startsWith('k:')) { const id = g.dataset.el.slice(2); push(); setK(id, KN[id].d); }
});
let wheelT = 0;
svg.addEventListener('wheel', e => { const g = e.target.closest('.kn'); if (!g || g !== document.activeElement) return; e.preventDefault(); if (Date.now() - wheelT > 600) push(); wheelT = Date.now(); const id = g.dataset.el.slice(2); setK(id, st.k[id] - e.deltaY / 1500); }, { passive: false });

// ---- lyklaborð ----
const DIG = { Digit1: ['add', 0], Digit2: ['add', 1], Digit3: ['add', 2], Digit4: ['add', 3], KeyQ: ['del', 0], KeyW: ['del', 1], KeyE: ['del', 2], KeyR: ['del', 3], Digit5: ['L'], Digit6: ['M'], Digit7: ['B'] };
const PK = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma'];
let oct = 24; const down = new Set();
const typing = e => /^(TEXTAREA|SELECT|INPUT)$/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (typing(e)) return;
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const g = e.target.closest?.('[data-el]');
  if (g && /^Arrow|^Page/.test(e.key) && g.dataset.el.startsWith('k:')) { e.preventDefault(); if (!e.repeat) push(); const id = g.dataset.el.slice(2); setK(id, st.k[id] + (/Up|Right/.test(e.key) ? 1 : -1) * (/Page/.test(e.key) ? .1 : .01)); return; }
  if (e.repeat) { if (DIG[e.code] || e.code === 'Space') e.preventDefault(); return; }
  if (e.key === 'Enter' && g) { if (g.dataset.el.startsWith('s:')) { const id = g.dataset.el.slice(2), o = SW[id].opts; push(); setS(id, o[(o.indexOf(st.s[id]) + 1) % o.length]); } else if (g.dataset.p) { down.add('Enter'); enterPad = [g.dataset.p, g.dataset.c === '' ? undefined : +g.dataset.c]; pad(...enterPad, true); } return; }
  if (e.key === 'Escape') { arm(null); return; }
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('stop').click(); return; }
  if (DIG[e.code]) { down.add(e.code); pad(DIG[e.code][0], DIG[e.code][1], true); return; }
  const n = PK.indexOf(e.code); if (n >= 0) { down.add(e.code); noteOn(oct + 12 + n); }
});
let enterPad = null;
const release = code => { if (!down.delete(code)) return; if (code === 'Enter') pad(...enterPad, false); else if (DIG[code]) pad(DIG[code][0], DIG[code][1], false); else noteOff(oct + 12 + PK.indexOf(code)); };
addEventListener('keyup', e => release(e.code === 'NumpadEnter' ? 'Enter' : e.code));
addEventListener('blur', () => { [...down].forEach(release); while (notes.length) noteOff(notes[0]); });
const notes = [];
function noteOn(n, v = 1) { start(); if (st.s.rec1 === 'rec') push(); if (!notes.includes(n)) notes.push(n); send({ t: 'key', on: true, n, v }); keyEl(n)?.classList.add('dn'); }
function noteOff(n) { const i = notes.indexOf(n); if (i < 0) return; notes.splice(i, 1); keyEl(n)?.classList.remove('dn'); if (notes.length) send({ t: 'key', on: true, n: notes.at(-1), v: 1 }); else send({ t: 'key', on: false }); }
const keyEl = n => $('keys').querySelector(`[data-n="${n}"]`);
function drawKeys() {
  while (notes.length) noteOff(notes[0]); const N = 25, bl = [1, 3, 6, 8, 10], W = 15; let w = 0, h = '', b = '';
  for (let i = 0; i < N; i++) { const n = oct + 12 + i; if (bl.includes(i % 12)) b += `<div class="b" data-n="${n}" style="left:${(w / W - .02) * 100}%;width:4%"></div>`; else { h += `<div data-n="${n}">${i % 12 ? '' : 'C' + (n / 12 - 1)}</div>`; w++; } }
  $('keys').innerHTML = h + b;
}
const kp = new Map(), kAt = e => { const n = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.n; return n && +n; };
$('keys').addEventListener('pointerdown', e => { const n = kAt(e); if (n) { e.preventDefault(); $('keys').setPointerCapture(e.pointerId); kp.set(e.pointerId, n); noteOn(n); } });
$('keys').addEventListener('pointermove', e => { if (!kp.has(e.pointerId)) return; const n = kAt(e), o = kp.get(e.pointerId); if (n && n !== o) { kp.set(e.pointerId, n); noteOn(n); noteOff(o); } });
for (const t of ['pointerup', 'pointercancel']) $('keys').addEventListener(t, e => { if (kp.has(e.pointerId)) { noteOff(kp.get(e.pointerId)); kp.delete(e.pointerId); } });
$('od').onclick = () => { oct = Math.max(0, oct - 12); drawKeys(); }; $('ou').onclick = () => { oct = Math.min(72, oct + 12); drawKeys(); };
$('stop').onclick = () => { if (!node) { playing = true; start(); } else { playing = !playing; send({ t: 'play', v: playing }); } stopTxt(); };
const stopTxt = () => $('stop').textContent = playing ? 'Stöðva lúppu' : 'Ræsa lúppu';

// ---- lúppan ----
const cv = $('loop'), cx = cv.getContext('2d'); let pos = [0, 0, 0, 0], lastNote = 36;
function drawLoop() {
  const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } cx.setTransform(r, 0, 0, r, 0, 0);
  const cs = getComputedStyle(cv.parentElement), ink = cs.color, x0 = 52, cw = (w - x0) / 512, lh = h / 4; cx.clearRect(0, 0, w, h); cx.font = '700 13px "Chakra Petch",sans-serif'; cx.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) { cx.fillStyle = ink; cx.globalAlpha = i % 16 === 0 ? .5 : i % 4 === 0 ? .22 : .07; cx.fillRect(x0 + i * 8 * cw, 0, 1, h); }
  for (let c = 0; c < 4; c++) {
    cx.globalAlpha = 1; cx.fillStyle = ink; cx.fillText(['BD', 'BASS', 'SD', 'HHT'][c], 8, lh * (c + .5)); cx.globalAlpha = .3; if (c) cx.fillRect(0, lh * c, w, 1);
    for (const [s, l, v, n] of st.p[st.bank * 4 + c]) { cx.globalAlpha = .35 + .65 * v; cx.fillStyle = '#e2432a'; const y = c === 1 ? lh * c + 5 + (1 - ((n - 24) % 36) / 36) * (lh - 19) : lh * c + 6, hh = c === 1 ? 9 : lh - 12, a = Math.max(3, l * cw - 1); cx.fillRect(x0 + s * cw, y, Math.min(a, w - x0 - s * cw), hh); if (s + l > 512) cx.fillRect(x0, y, (s + l - 512) * cw, hh); }
    cx.globalAlpha = 1; cx.fillStyle = '#1c6cff'; cx.fillRect(x0 + pos[c] * cw, lh * c, 2.5, lh);
  }
  cx.globalAlpha = 1;
}
function setPat(c, v) { const i = st.bank * 4 + c; st.p[i] = v; send({ t: 'pat', b: st.bank, c, v }); save(); }
let ld = null; const lcell = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - 52) / (r.width - 52) * 512, Math.min(3, Math.max(0, (e.clientY - r.top) / r.height * 4 | 0))]; };
cv.addEventListener('pointerdown', e => { const [x, c] = lcell(e); if (x < 0 || e.button) return; ld = { x, c, sx: e.clientX, id: e.pointerId }; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointercancel', () => ld = null);
cv.addEventListener('pointerup', e => {
  if (!ld) return; const { x, c } = ld, x2 = Math.max(x, lcell(e)[0]), drag = Math.abs(e.clientX - ld.sx) > 6; ld = null; push(); const p = st.p[st.bank * 4 + c], hit = p.findIndex(([s, l]) => (x - s + 512) % 512 < Math.max(l, 7));
  if (!drag && hit >= 0) { setPat(c, p.filter((_, i) => i !== hit)); drawLoop(); return; }
  const s = Math.floor(x / 8) * 8, l = drag ? Math.max(4, Math.min(512, (Math.floor(x2 / 8) + 1) * 8) - s - 2) : 4;
  setPat(c, [...p.filter(n => n[0] < s || n[0] >= s + l).map(n => n[0] < s && n[0] + n[1] > s ? [n[0], s - n[0], n[2], n[3]] : n), [s, l, 1, lastNote]].sort((a, b) => a[0] - b[0])); drawLoop();
});

// ---- ljós og mælar ----
let scD = 24; const pinV = D.pins.map(p => ({ i: Engine.PINS.indexOf(p.id), e: $('n-' + p.id).querySelector('.v'), o: 0 })), PI = n => Engine.PINS.indexOf(n);
const led = (id, v, c) => { const e = $('led-' + id), k = Math.round(v * 8); if (e._k !== k) { e._k = k; e.style.fill = k ? `color-mix(in srgb,${c} ${k * 12.5}%,var(--soft))` : ''; } };
function status(m) { if (lat) { m.pat ??= lat.pat; m.scope ??= lat.scope; m.clip ||= lat.clip; } lat = m; }
function frame() {
  requestAnimationFrame(frame); const m = lat; if (!m) return; lat = null;
  for (const p of pinV) { const v = Math.round(Math.min(1, m.peak[p.i] * 1.3) * 10) / 10; if (v !== p.o) { p.o = v; p.e.style.opacity = v; } }
  for (let c = 0; c < 4; c++) { led('act' + c, m.env[c], '#ff3514'); led('bank' + c, m.bank === c ? (m.playing || Date.now() % 600 < 300 ? 1 : 0) : 0, '#ffb300'); }
  led('tempo', m.count === 0 || m.count === 1 ? 1 : (m.count & 7) < 2 ? .6 : 0, '#19c37d'); led('clip', m.clip, '#ff3514'); led('lfo', m.peak[PI('lfotri')], '#19c37d'); led('sh', m.peak[PI('shs3')], '#19c37d');
  pos = m.pos; lastNote = m.note; if (m.playing !== playing) { playing = m.playing; stopTxt(); }
  if (m.bank !== st.bank || m.pat) { st.bank = m.bank; if (m.pat) st.p = m.pat; save(); }
  drawLoop();
  if (m.scope) $('wave').setAttribute('d', 'M' + Array.from(m.scope, (v, i) => `${(18 + i * 174 / 299).toFixed(1)} ${Math.min(118, Math.max(34, 98 - v * 60)).toFixed(1)}`).join('L'));
}
requestAnimationFrame(frame);

// ---- MIDI, þegar vafrinn leyfir ----
let learn = false, learnT = null; const map = {}; const noteT = {};
function midiIn({ data: [s, a, b = 0] }) {
  if (s === 0xF8) { send({ t: 'mclk' }); return; } if (s === 0xFA) { send({ t: 'mstart' }); return; } if (s === 0xFC && st.s.clksrc === 'MIDI') { send({ t: 'play', v: false }); return; }
  const k = s >> 4, on = k === 9 && b > 0, off = k === 8 || (k === 9 && !b); if (!on && !off && k !== 11) return;
  const key = (k === 11 ? 'c' : 'n') + (s & 15) + ':' + a, v = b / 127;
  if (learnT && (on || k === 11)) { map[key] = learnT; learnT = null; learn = false; $('midi').textContent = 'Læra MIDI'; $('help').textContent = 'Tengt.'; return; }
  const t = map[key];
  if (t) { const [y, id] = t.split(':'); if (y === 'k') setK(id, v); else if (y === 'n') send({ t: 'midi', i: id.at(-1) - 1, v }); else { const p = D.pads.find(p => p.id + (p.c ?? '') === id); if (p.id === 'cv') { send({ t: 'cv', i: p.c, v }); cvBar(p.c, v); } else pad(p.id, p.c, k === 11 ? v > .5 : on); } }
  else if (on) noteOn(a, v); else if (off) noteOff(a);
}
$('midi').onclick = () => { learn = !learn; learnT = null; $('midi').textContent = learn ? 'Hætta við' : 'Læra MIDI'; if (learn) $('help').textContent = 'Smelltu á takka, hnapp eða MIDI CV pinna sem þú vilt stýra.'; };
try { navigator.requestMIDIAccess?.().then(a => { const h = () => a.inputs.forEach(i => i.onmidimessage = midiIn); h(); a.onstatechange = h; $('midi').hidden = false; }).catch(() => { }); } catch (e) { }

// ---- ræsing ----
drawKeys(); let saved = null; try { saved = valid(JSON.parse(localStorage.getItem('palli-pulsa1') || localStorage.getItem('lifvel1'))); } catch (e) { }
initLib(); const boot = d => { const s = d?.s ? valid(d.s) : saved; const same = s && D.presets.findIndex((_, i) => JSON.stringify(valid(D.state(i))) === JSON.stringify(s)); if (s) $('preset').value = same >= 0 ? same : ''; apply(s || st); $('help').textContent = 'Ýttu á Kveikja og veldu tilbúna tengingu. Smelltu síðan á hvaða takka eða pinna sem er til að sjá hvað hann gerir.'; };
window.claude?.hot?.snapshot?.(() => ({ s: st })); if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
new ResizeObserver(drawLoop).observe(cv);
}
