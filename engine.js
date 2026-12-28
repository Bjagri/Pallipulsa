// Hljóðvél: allt tækið reiknað eitt sýni í einu, svo hægt er að tengja hvaða pinna sem er við hvaða pinna sem er.
// Spenna: 1.0 = 10 V. Leiðni: 1 = 1 mS (1 kΩ útgangur), 0.01 = 100 kΩ inngangur.
function makeEngine() {
  const OUTS = ('d16 d8 d4 d2 d1 d05 d025 noise v10 gnd shd1 shd2 shs1 shs3 att1o att2o att3o att4o p1o p2o ' +
    'midi1 midi2 midi3 midi4 env0 env1 env2 env3 out0 out1 out2 out3 vca1o vca2o inv1o inv2o dlyo revo lfosq lfotri cv1 cv2').split(' ');
  const INS = ('clkmod lrst mixin cvin bdmod bsmod shmod wpmod lpfmod sdmod bpfmod hhmod hpfmod ext0 ext1 ext2 ext3 ' +
    'clk0 clk1 clk2 clk3 att1i att2i att3i att4i p1i p2i shsh shclk shdata shfm vca1i vca1c vca2i vca2c inv1i inv2i inv2c ' +
    'sw1c sw2c timemod mad ckmod tunemod fbmod dlyi revi lfomod lfosync scope').split(' ');
  const BOTH = 'clk trig0 trig1 trig2 trig3 wtf omg'.split(' ');
  const PASS = 'dioA dioK c1a c1b c2a c2b sw1i sw1o sw2i sw2o'.split(' ');
  const PINS = [...OUTS, ...INS, ...BOTH, ...PASS], NP = PINS.length;
  const P = Object.fromEntries(PINS.map((n, i) => [n, i]));
  const CELLS = 512, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const DIV = [P.d16, P.d8, P.d4, P.d2, P.d1, P.d05, P.d025];

  class Engine {
    constructor(sr) {
      this.sr = sr;
      this.src = new Float64Array(NP); this.g = new Float64Array(NP).fill(.01);
      this.V = new Float64Array(NP); this.peak = new Float32Array(NP);
      this.net = new Int32Array(NP); this.num = new Float64Array(NP); this.den = new Float64Array(NP);
      this.ext = new Uint8Array(NP);
      for (const n of OUTS) this.g[P[n]] = 1;
      for (const n of PASS) this.g[P[n]] = 1e-4;
      this.g[P.gnd] = 100; this.src[P.v10] = 1; this.g[P.wtf] = this.g[P.omg] = .05;
      this.k = {}; this.kt = {}; this.s = {};
      this.elems = []; this.capV = [0, 0]; this.gd = 0;
      this.setCables([]);
      // klukka og lúppa
      this.mph = 0; this.count = 0; this.hi = {}; this.playing = true; this.bank = 0;
      this.vel = []; this.st = []; this.note = [];
      for (let i = 0; i < 16; i++) { this.vel.push(new Float32Array(CELLS)); this.st.push(new Uint8Array(CELLS)); this.note.push(new Uint8Array(CELLS)); }
      this.tick = [0, 0, 0, 0]; this.sub = [0, 0, 0, 0]; this.since = [0, 0, 0, 0]; this.per = [3000, 3000, 3000, 3000];
      this.gap = [0, 0, 0, 0]; this.add = [0, 0, 0, 0]; this.del = [0, 0, 0, 0]; this.key = 0; this.keyVel = 1; this.lastNote = 36; this.curNote = 36;
      this.B = 0; this.L = 0; this.M = 0; this.dirty = true; this.midiTick = 0;
      // raddir
      this.env = [0, 0, 0, 0]; this.trigHi = [0, 0, 0, 0];
      this.bdPh = 0; this.bdP = 0; this.bsPh = 0; this.bsP = 0; this.clapT = 9;
      this.f = Array.from({ length: 5 }, () => [0, 0]);
      this.pk = new Float64Array(7); this.nz = [0, 0, 0]; this.sdPh = 0; this.sdV = 0; this.hhPh = new Float64Array(6); this.hhc = 0; this.hhn = 0;
      this.seed = 22222; this.smp = [null, null, null, null]; this.smR = [1, 1, 1, 1]; this.smP = [1e9, 1e9, 1e9, 1e9];
      this.pulse = [0, 0];
      this.shPh = 0; this.reg = 1; this.shB = 0; this.sh3 = 0; this.lfoPh = 0;
      this.cvS = [0, 0]; this.cvT = [0, 0]; this.midi = [0, 0, 0, 0];
      this.out = [0, 0]; this.dc = [0, 0, 0, 0]; this.clip = 0; this.started = 0; this.n = 0;
      this.fxInit();
      this.scope = new Float32Array(300); this.scI = 0; this.scC = 0; this.scDiv = 24; this.scReady = null; this.scPrev = 0; this.scW = 0;
    }

    // ---- skilaboð frá viðmóti ----
    msg(m) {
      switch (m.t) {
        case 'k': this.kt[m.id] = m.v; if (!(m.id in this.k)) this.k[m.id] = m.v; break;
        case 's': if (m.id === 'shlen' && m.v === '217') this.reg = 1; this.s[m.id] = m.v; break;
        case 'w': this.setCables(m.v); break;
        case 'smp': this.smp[m.c] = m.d || null; this.smR[m.c] = (m.sr || this.sr) / this.sr; this.smP[m.c] = 1e9; break;
        case 'cv': this.cvT[m.i] = m.v; break;
        case 'midi': this.midi[m.i] = m.v; break;
        case 'sens': this.sensor(m.id, m.c, m.v); break;
        case 'key': if (m.on) { this.lastNote = this.curNote = m.n; this.key = 1; this.keyVel = m.v || 1; this.press(1); } else this.key = 0; break;
        case 'rst': this.reset(); break;
        case 'play': this.playing = m.v; this.dirty = true; break;
        case 'bank': this.bank = m.v; this.dirty = true; break;
        case 'pat': this.setPat(m.b, m.c, m.v); break;
        case 'mclk': if (++this.midiTick % 3 === 0) this.pendMidi = 1; break;
        case 'mstart': this.midiTick = 2; this.reset(); this.playing = true; break;
        case 'scdiv': this.scDiv = m.v; break;
      }
    }
    setPat(b, c, notes) {
      const i = b * 4 + c; this.vel[i].fill(0); this.st[i].fill(0);
      for (const [s, l, v, n] of notes) for (let q = 0; q < l; q++) {
        const p = (s + q) % CELLS; this.vel[i][p] = v; this.st[i][p] = q ? 0 : 1; this.note[i][p] = n || 36;
      }
      this.dirty = true;
    }
    getPat(i) {
      const r = [], v = this.vel[i], s = this.st[i], n = this.note[i];
      for (let c = 0; c < CELLS; c++) if (v[c] > 0 && (s[c] || (c === 0 ? !v[CELLS - 1] : !v[c - 1]))) {
        let l = 1; while (l < CELLS && v[(c + l) % CELLS] > 0 && !s[(c + l) % CELLS]) l++;
        r.push([c, l, +v[c].toFixed(2), n[c]]);
      }
      return r;
    }
    sensor(id, c, v) {
      if (id !== 'add' && id !== 'del') { this[id] = v; if (this.B && this.L && !this.M && id === 'L' && v) this.wantStop = 1;
        if (this.B && this.M && v) this.wantStop = 0;
        if (!v && this.wantStop) { this.playing = false; this.wantStop = 0; this.dirty = true; } return; }
      const other = id === 'add' ? this.del : this.add;
      this[id][c] = v;
      if (!v) return;
      if (this.B) {
        if (this.L && this.M) { this.wantStop = 0; this.quantize(c); this[id][c] = 0; return; }
        if (this.M) { const part = c * 2 + (id === 'del' ? 1 : 0); this.jump(part * 16); this.playing = true; this.dirty = true; this[id][c] = 0; return; }
        if (other[c]) { if (this.preBank !== undefined) this.copyFrom = this.preBank; }
        else { this.preBank = this.bank; this.copyFrom = undefined; }
        this.bank = c; this.dirty = true; return;
      }
      if (id === 'add') this.press(c);
      else if (this.playing && this.mode(c) === 'rec') this.wipe(c, this.cell(c));
    }
    mode(c) { return this.s['rec' + c] || 'play'; }
    cell(c) { return this.tick[c] * 4 + this.sub[c]; }
    held(c) { return !this.B && (this.add[c] || (c === 1 && this.key)); }
    liveVel(c) {
      if (this.L && this.M) return 1; if (this.L) return .35; if (this.M) return .65;
      return c === 1 && this.key ? this.keyVel : 1;
    }
    press(c) {
      this.gap[c] = 48;
      if (this.playing && this.mode(c) === 'rec') this.write(c, this.cell(c), 1);
    }
    write(c, p, start) { const i = this.bank * 4 + c; this.vel[i][p] = this.liveVel(c); this.st[i][p] = start; this.note[i][p] = this.lastNote; this.dirty = true; }
    wipe(c, p) { const i = this.bank * 4 + c; if (this.vel[i][p]) this.dirty = true; this.vel[i][p] = 0; this.st[i][p] = 0; }
    quantize(c) {
      const n = this.getPat(this.bank * 4 + c).map(([s, l, v, k]) => [Math.round(s / 8) * 8 % CELLS, l, v, k]);
      this.setPat(this.bank, c, n); this.playing = false; this.dirty = true;
    }
    jump(t) { for (let c = 0; c < 4; c++) { this.tick[c] = t; this.sub[c] = 0; this.since[c] = 0; this.enter(c, t * 4); } }
    reset() { this.count = 0; this.mph = 0; this.jump(0); }
    enter(c, p) {
      const rec = this.mode(c) === 'rec';
      if (rec && this.copyFrom !== undefined && this.B) {
        const a = this.copyFrom * 4 + c, b = this.bank * 4 + c;
        if (a !== b) { this.vel[b][p] = this.vel[a][p]; this.st[b][p] = this.st[a][p]; this.note[b][p] = this.note[a][p]; this.dirty = true; }
      }
      if (rec && this.held(c)) this.write(c, p, 0);
      else if (rec && this.del[c] && !this.B) this.wipe(c, p);
      const i = this.bank * 4 + c;
      if (this.vel[i][p] > 0 && this.st[i][p]) { if (!this.held(c)) this.gap[c] = 48; }
      if (c === 1 && this.vel[i][p] > 0 && !this.key) this.curNote = this.note[i][p];
    }

    // ---- snúrur: tengdir pinnar mynda hnút ----
    setCables(list) {
      const par = Array.from({ length: NP }, (_, i) => i), find = x => { while (par[x] !== x) x = par[x]; return x; };
      const used = new Uint8Array(NP);
      for (const [a, b] of list) { const x = P[a], y = P[b]; if (x === undefined || y === undefined) continue; used[x] = used[y] = 1; par[find(x)] = find(y); }
      for (let i = 0; i < NP; i++) this.net[i] = find(i);
      const inp = new Set(INS.map(n => P[n]));
      for (let i = 0; i < NP; i++) {
        this.ext[i] = 0;
        if (used[i]) for (let j = 0; j < NP; j++) if (j !== i && this.net[j] === this.net[i] && !inp.has(j)) { this.ext[i] = 1; break; }
      }
      const E = (a, b, kind, i) => used[P[a]] && used[P[b]] && this.net[P[a]] !== this.net[P[b]] ? [{ a: this.net[P[a]], b: this.net[P[b]], kind, i }] : [];
      this.elems = [...E('dioA', 'dioK', 'd', 0), ...E('c1a', 'c1b', 'c', 0), ...E('c2a', 'c2b', 'c', 1), ...E('sw1i', 'sw1o', 's', P.sw1c), ...E('sw2i', 'sw2o', 's', P.sw2c)];
      const nodes = [...new Set(this.elems.flatMap(e => [e.a, e.b]))];
      for (const e of this.elems) { e.x = nodes.indexOf(e.a); e.y = nodes.indexOf(e.b); }
      this.nodes = nodes; this.A = nodes.map(() => new Float64Array(nodes.length + 1));
    }
    solve() {
      const { src, g, V, net, num, den } = this;
      num.fill(0); den.fill(0);
      for (let i = 0; i < NP; i++) { const n = net[i]; num[n] += g[i] * src[i]; den[n] += g[i]; }
      const N = this.nodes.length;
      if (N) {
        const A = this.A, nd = this.nodes;
        for (let i = 0; i < N; i++) { A[i].fill(0); A[i][i] = den[nd[i]]; A[i][N] = num[nd[i]]; }
        for (const e of this.elems) {
          let G, U = 0; // straumur a->b = G*(Va - Vb - U)
          if (e.kind === 'c') { G = (e.i ? 1e-2 : 1e-4) * this.sr; U = this.capV[e.i]; }
          else if (e.kind === 'd') { this.gd += (clamp((V[e.a] - V[e.b] - .03) * 100, 0, 10) - this.gd) * .3; G = this.gd + 1e-6; U = .04; if (this.gd < 1e-3) U = 0; }
          else G = V[e.i] > .5 ? 10 : 1e-7;
          A[e.x][e.x] += G; A[e.y][e.y] += G; A[e.x][e.y] -= G; A[e.y][e.x] -= G; A[e.x][N] += G * U; A[e.y][N] -= G * U;
        }
        for (let i = 0; i < N; i++) for (let r = i + 1; r < N; r++) { const m = A[r][i] / A[i][i]; if (m) for (let c = i; c <= N; c++) A[r][c] -= m * A[i][c]; }
        for (let i = N - 1; i >= 0; i--) { let s = A[i][N]; for (let c = i + 1; c < N; c++) s -= A[i][c] * num[nd[c]]; num[nd[i]] = s / A[i][i]; den[nd[i]] = 1; }
        for (const e of this.elems) if (e.kind === 'c') this.capV[e.i] = num[e.a] - num[e.b];
      }
      for (let i = 0; i < NP; i++) { const n = net[i], v = num[n] / den[n]; V[i] = v > 4 ? 4 : v < -4 ? -4 : v; }
    }
    rise(id, v, th = .2) { const h = this.hi[id]; if (v > th) { this.hi[id] = 1; return !h; } if (v < th * .7) this.hi[id] = 0; return false; }
    // hljóðsýni: spilar frá byrjun við hverja kveikju, oct = tónfærsla í áttundum
    play(c, oct) {
      const d = this.smp[c], p = this.smP[c]; if (p >= d.length - 1) return 0;
      const a = p | 0; this.smP[c] = p + this.smR[c] * Math.pow(2, oct < -5 ? -5 : oct > 5 ? 5 : oct); return d[a] + (d[a + 1] - d[a]) * (p - a);
    }
    useS(c) { return this.smp[c] !== null && this.s['src' + c] === 'SMP'; }
    rnd() { let x = this.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.seed = x; return x / 2147483648; }
    svf(i, x, fc, q) { // skilar [lp, bp, hp] gegnum this.lp/bp/hp
      const s = this.f[i], g = Math.tan(Math.PI * clamp(fc, 10, this.sr * .45) / this.sr), r = 2 - 1.97 * q;
      const h = (x - (r + g) * s[0] - s[1]) / (1 + g * (r + g)), b = g * h + s[0], l = g * b + s[1];
      s[0] = Math.tanh((g * h + b) * .5) * 2 + 1e-20; s[1] = g * b + l; if (!(Math.abs(s[1]) < 50)) s[0] = s[1] = 0;
      this.lp = l; this.bp = b; this.hp = h;
    }

    // ---- effektar: allt DSP-ið gengur á eigin klukku ----
    fxInit() {
      this.fr = 32000; this.fxAcc = 0; this.fxIn = [0, 0]; this.fxO = [0, 0, 0, 0]; this.fxP = [0, 0, 0, 0];
      this.db = new Float32Array(65536); this.dw = 0; this.dt = 8000; this.dt2 = 5000; this.dfb = 0; this.dlp = 0;
      this.sb = [new Float32Array(4096), new Float32Array(4096)]; this.sw = [0, 0]; this.sp = [0, 0];
      this.rl = [1103, 1327, 1559, 1811, 2039, 2281, 2539, 2801]; this.rb = this.rl.map(n => new Float32Array(n)); this.ri = this.rl.map(() => 0);
      this.rf = new Float64Array(8); this.rx = new Float64Array(8); this.ap = [new Float32Array(211), new Float32Array(337)]; this.ai = [0, 0]; this.madN = 0;
    }
    shift(i, x, ratio) {
      const b = this.sb[i], W = 2000, w = this.sw[i]; b[w] = x; this.sw[i] = (w + 1) & 4095;
      let p = this.sp[i] + (1 - ratio) / W; p -= Math.floor(p); this.sp[i] = p;
      const rd = q => { const d = q * W + 1, a = Math.floor(d), fr = d - a; return b[(w - a) & 4095] * (1 - fr) + b[(w - a - 1) & 4095] * fr; };
      const p2 = (p + .5) % 1, g = .5 - .5 * Math.cos(TAU * p); return rd(p) * g + rd(p2) * (1 - g);
    }
    fxStep(inD, inR) {
      const K = this.k, V = this.V, mode = this.s.fxmode || 'BPF', mad = clamp(V[P.mad]);
      const tune = clamp(K.fxtune + V[P.tunemod]), fb = clamp(K.fxfb + V[P.fbmod]);
      const b = this.db, tt = 200 * Math.pow(240, clamp(K.time + V[P.timemod]));
      this.dt += (tt - this.dt) * .0008; this.dt2 += (this.dt * (.05 + .9 * tune) - this.dt2) * .0008;
      let d = this.dt; const crazy = mode !== 'DBL' && mad > .02;
      if (crazy) { this.madN += (this.dfb - this.madN) * .02; d = Math.abs(d * (1 + mad * 3 * this.madN)) + ((this.dw * (1 + (mad * 6 | 0))) & (4095 * mad)); }
      const rd = x => { x = clamp(x, 1, 65000); const a = x | 0, f = x - a; return b[(this.dw - a) & 65535] * (1 - f) + b[(this.dw - a - 1) & 65535] * f; };
      const t1 = rd(d); let L = t1, R = t1, back = t1;
      if (mode === 'BPF') {
        const s = this.f[4], g = Math.tan(Math.PI * (120 * Math.pow(60, tune)) / this.fr), r = .7;
        const h = (t1 - (r + g) * s[0] - s[1]) / (1 + g * (r + g)), bp = g * h + s[0], lp = g * bp + s[1]; s[0] = g * h + bp + 1e-20; s[1] = g * bp + lp; back = L = R = bp * r * 1.25;
      } else if (mode === 'DBL') { const t2 = rd(this.dt2); if (mad > .3) { L = t1; R = t2; } else L = R = (t1 + t2) * .7; back = t1 * .6 + t2 * .4; }
      else { back = L = R = this.shift(0, t1, Math.pow(2, Math.round((tune * 2 - 1) * 12) / 12)); }
      this.dlp += (back - this.dlp) * .6; this.dfb = Math.tanh((inD + this.dlp * fb * 1.08) * 1.2) / 1.2;
      b[this.dw] = this.dfb; this.dw = (this.dw + 1) & 65535;
      // endurómur
      let x = inR; for (let i = 0; i < 2; i++) { const a = this.ap[i], q = this.ai[i], y = a[q]; const z = x + y * .6; a[q] = z; x = y - z * .6; this.ai[i] = (q + 1) % a.length; }
      let sum = 0; const rx = this.rx;
      for (let i = 0; i < 8; i++) { rx[i] = this.rb[i][this.ri[i]]; sum += rx[i]; }
      const rg = .55 + .445 * fb, sh = mode === 'PCH' ? this.shift(1, sum * .3, Math.pow(2, Math.round((tune * 2 - 1) * 12) / 12)) : 0, damp = mode === 'DBL' ? .3 : .5;
      for (let i = 0; i < 8; i++) {
        let y = (rx[i] - sum * .25) * (mode === 'PCH' ? .8 : 1) + sh * (i & 1 ? .5 : -.5);
        if (crazy) y = Math.sin(y * (1 + mad * 5));
        this.rf[i] += (y - this.rf[i]) * damp; const q = this.ri[i]; this.rb[i][q] = Math.tanh(x * .5 + this.rf[i] * rg) + 1e-20; this.ri[i] = (q + 1) % this.rl[i];
      }
      const rL = (rx[0] - rx[2] + rx[4] - rx[6]) * .5, rR = (rx[1] - rx[3] + rx[5] - rx[7]) * .5;
      return [L, R, rL, rR];
    }

    // ---- eitt sýni ----
    step() {
      const { V, src, g, k: K, s: S, sr, env } = this;
      // klukka
      const ck = S.clksrc || 'INT'; let mt = false;
      if (ck === 'INT') {
        this.mph += Math.pow(200, clamp(K.temp + V[P.clkmod] * K.tempamt, 0, 1.2)) / sr;
        if (this.mph >= 1) { this.mph -= Math.floor(this.mph); mt = true; }
        src[P.clk] = this.mph < .5 ? 1 : 0; g[P.clk] = 1;
      } else if (ck === 'EXT') { g[P.clk] = .01; src[P.clk] = 0; mt = this.rise('clk', V[P.clk], .3); }
      else { g[P.clk] = 1; if (this.pendMidi) { mt = true; this.pendMidi = 0; this.mph = 0; } this.mph += 40 / sr; src[P.clk] = this.mph < 1 ? 1 : 0; }
      if (mt) this.count = (this.count + 1) & 127;
      for (let i = 0; i < 7; i++) src[DIV[i]] = (this.count >> i) & 1 ? 0 : 1;
      if (this.rise('lrst', V[P.lrst])) for (let c = 0; c < 4; c++) if (this.playing && this.tick[c] !== 0) { this.tick[c] = 0; this.sub[c] = 0; this.since[c] = 0; this.enter(c, 0); }

      // lúppa
      for (let c = 0; c < 4; c++) {
        const t = this.ext[P.clk0 + c] ? this.rise('c' + c, V[P.clk0 + c]) : mt;
        if (this.playing) {
          this.since[c]++;
          if (t) {
            const from = this.cell(c); this.per[c] = clamp(this.since[c], 8, 96000); this.since[c] = 0;
            if (this.sub[c] < 3) for (let q = from + 1; q < this.tick[c] * 4 + 4; q++) this.enter(c, q);
            this.tick[c] = (this.tick[c] + 1) & 127; this.sub[c] = 0; this.enter(c, this.tick[c] * 4);
          } else { const ns = Math.min(3, this.since[c] / this.per[c] * 4 | 0); if (ns > this.sub[c]) { this.sub[c]++; this.enter(c, this.cell(c)); } }
        }
        let v = 0; const m = this.mode(c);
        if (this.held(c)) v = this.liveVel(c);
        else if (this.playing && m !== 'mute' && !(this.del[c] && !this.B)) { v = this.vel[this.bank * 4 + c][this.cell(c)]; if (v && m === 'play' && !this.B && (this.L || this.M)) v = this.liveVel(-1); }
        if (this.gap[c] > 0) { this.gap[c]--; v = 0; }
        src[P.trig0 + c] = v; g[P.trig0 + c] = v ? 1 : .05;
        // umslag
        const tv = V[P.trig0 + c], hi = tv > .12;
        if (hi && !this.trigHi[c]) { this.smP[c] = 0; if (c === 0) { this.bdP = 1; if (env[0] < .02) this.bdPh = .25; } if (c === 1) { this.bsP = 1; } if (c === 2) this.clapT = 0; }
        this.trigHi[c] = hi; const kc = 'a' + c, tgt = Math.min(tv, 1);
        if (hi && env[c] < tgt) env[c] += (tgt * 1.05 - env[c]) * this.co[kc];
        else if (!hi || env[c] > tgt) { env[c] -= env[c] * this.co['r' + c]; if (env[c] < 1e-6) env[c] = 0; }
        src[P.env0 + c] = env[c];
      }

      // suð
      const w = this.rnd(), p = this.pk;
      p[0] = .99886 * p[0] + w * .0555179; p[1] = .99332 * p[1] + w * .0750759; p[2] = .969 * p[2] + w * .153852; p[3] = .8665 * p[3] + w * .3104856; p[4] = .55 * p[4] + w * .5329522; p[5] = -.7616 * p[5] - w * .016898;
      const pink = (p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + w * .5362) * .11; p[6] = w * .115926; src[P.noise] = pink * 1.6;

      // bassatromma
      this.bdP -= this.bdP * this.co.bdp; src[P.wtf] = this.bdP; const wt = V[P.wtf];
      this.bdPh += clamp(22 * Math.pow(2, K.bdtune * 5) + V[P.bdmod] * K.bdamt * 900 + wt * wt * (60 + 900 * K.bdpitch), 0, 9000) / sr; this.bdPh -= Math.floor(this.bdPh);
      const s0 = this.useS(0), tri = s0 ? this.play(0, (K.bdtune - .22) * 4 + V[P.bdmod] * K.bdamt * 4 + wt * wt * K.bdpitch * 2) : 1 - 4 * Math.abs(this.bdPh - .5); src[P.omg] = .5 + .5 * tri;
      let x = (V[P.omg] - .5) * 2 + V[P.ext0] * 2; const dr = K.bddrive;
      const sn = Math.sin(1.5708 * clamp(x, -1, 1)); if (s0) x = dr < .5 ? x : x + (Math.tanh(x * (1 + (dr - .5) * 24)) - x) * (dr * 2 - 1); else x = dr < .5 ? x + (sn - x) * dr * 2 : Math.tanh(sn * (1 + (dr - .5) * 24)) / Math.tanh(1 + (dr - .5) * 24);
      const o0 = x * env[0] * .5;

      // bassi
      const bm = S.bsmode || 'MIDI', pm = V[P.bsmod] * K.bsamt; let bf;
      this.bsP -= this.bsP * 40 / sr * 1.0;
      if (bm === 'MIDI') bf = 440 * Math.pow(2, (this.curNote - 69 + (K.bstune * 2 - 1) * .5) / 12);
      else bf = 24 * Math.pow(2, K.bstune * 5 + V[P.cvin] * 10 + (bm === 'PRC' ? this.bsP * 2.5 : 0));
      this.bsPh += clamp(bf, 0, 12000) / sr; this.bsPh -= Math.floor(this.bsPh);
      let ph = this.bsPh + (bm === 'PRC' ? 0 : pm * 2); ph -= Math.floor(ph);
      const sh = clamp(K.shape + V[P.shmod]), kn = .5 - .485 * sh; ph = ph < kn ? ph * .5 / kn : .5 + (ph - kn) * .5 / (1 - kn);
      const wp = clamp(K.warp + V[P.wpmod]); let bx = -Math.cos(TAU * ph); if (wp > 0) bx = bx * (1 - wp) + Math.sin(bx * (1 + wp * 7) + wp * .7) * wp;
      if (this.useS(1)) { const y = this.play(1, bm === 'MIDI' ? (this.curNote - 36 + (K.bstune * 2 - 1) * .5) / 12 : K.bstune * 5 - 2.5 + V[P.cvin] * 10 + (bm === 'PRC' ? this.bsP * 1.5 : pm * 2)), a = 1 + sh * 6; bx = sh > 0 ? Math.tanh(y * a) / Math.tanh(a) : y; if (wp > 0) bx = bx * (1 - wp) + Math.sin(bx * (1 + wp * 7)) * wp; bx *= 1.25; }
      this.svf(0, bx * .8 + V[P.ext1] * 2, 25 * Math.pow(2, clamp(K.lpf + V[P.lpfmod]) * 9.4), K.lpq);
      const o1 = Math.tanh(this.lp) * env[1] * .5 * (bm === 'PRC' ? 1 - clamp(pm) : 1);

      // snerill
      this.sdPh += 150 * Math.pow(2, clamp(K.sdtune + V[P.sdmod] * K.sdamt) * 7.5) / sr; if (this.sdPh >= 1) { this.sdPh -= Math.floor(this.sdPh); this.sdV = this.rnd() > 0 ? 1 : -1; }
      let cl = 1; if (this.clapT < 1) { this.clapT += 1 / sr; const t = this.clapT; if (t < .036) { const q = (t % .012) / .012; cl = 1 - K.clap + K.clap * Math.exp(-q * 5); } }
      const s2 = this.useS(2), y2 = s2 ? this.play(2, (K.sdtune - .6) * 4 + V[P.sdmod] * K.sdamt * 4) : 0;
      this.svf(1, (s2 ? y2 : pink * 1.9 * (1 - K.sdmix) + this.sdV * .5 * K.sdmix) + V[P.ext2] * 2, 80 * Math.pow(2, clamp(K.bpf + V[P.bpfmod]) * 7), K.bpq);
      const b2 = this.bp * (1.6 - .9 * K.bpq), o2 = Math.tanh(s2 ? y2 * (1 - K.sdmix) + b2 * (K.sdmix + (V[P.ext2] ? 1 - K.sdmix : 0)) : b2) * env[2] * cl * .62;

      // hi-hat
      const hf = 90 * Math.pow(2, clamp(K.hhtune + V[P.hhmod]) * 6), R = [1, 1.342, 1.529, 1.847, 2.137, 2.733]; let hx = 0;
      for (let i = 0; i < 6; i++) { let q = this.hhPh[i] + hf * R[i] / sr; q -= Math.floor(q); this.hhPh[i] = q; hx += q < .5 ? 1 : -1; }
      this.hhc += hf * 14 / sr; if (this.hhc >= 1) { this.hhc -= Math.floor(this.hhc); this.hhn = this.rnd(); }
      const s3 = this.useS(3); hx = (s3 ? this.play(3, (K.hhtune - .6) * 4 + V[P.hhmod] * 2) * 1.25 : hx / 6 * .7 + this.hhn * .6) + V[P.ext3] * 2; if (K.hhwarp > 0) hx = hx * (1 - K.hhwarp) + Math.sin(hx * (1 + K.hhwarp * 11)) * K.hhwarp;
      const h3 = clamp(K.hpf + V[P.hpfmod]); this.svf(2, hx, s3 ? 20 * Math.pow(2, h3 * 9.3) : 200 * Math.pow(2, h3 * 6), K.hpq);
      const o3 = Math.tanh(this.hp * .8) * env[3] * .5;
      src[P.out0] = o0; src[P.out1] = o1; src[P.out2] = o2; src[P.out3] = o3;

      // SHAOS
      this.shPh += .2 * Math.pow(2, clamp(K.shfreq + V[P.shfm]) * 15.5) / sr; let it = false; if (this.shPh >= 1) { this.shPh -= Math.floor(this.shPh); it = true; }
      const sc = this.ext[P.shclk] ? this.rise('shc', V[P.shclk]) : it;
      if (sc) {
        const r = this.reg, m = S.shlen || '63', da = V[P.shdata] > .3 ? 1 : 0; let nb;
        if (m === '16') nb = (~r >> 7) & 1; else { nb = m === '63' ? ((r >> 5) ^ (r >> 4)) & 1 : ((r >> 7) ^ (r >> 4)) & 1; if (!(r & (m === '63' ? 63 : 255))) nb = 1; }
        this.reg = ((r << 1) | (nb ^ da)) & 255;
      }
      const rg = this.reg; src[P.shd1] = rg & 1; src[P.shd2] = ((rg & 1) * 2 + ((rg >> 2) & 1)) / 3;
      if (this.ext[P.shsh] ? this.rise('shs', V[P.shsh]) : sc) { this.shB = (rg >> 1) & 1; this.sh3 = ((rg & 1) * 4 + ((rg >> 2) & 1) * 2 + ((rg >> 4) & 1)) / 7; }
      src[P.shs1] = this.shB; src[P.shs3] = this.sh3;

      // LFO
      const [lo, sp] = { LOW: [.03, 7], MID: [1, 7.5], HI: [30, 7.5] }[S.lforange || 'LOW'];
      this.lfoPh += lo * Math.pow(2, clamp(K.lfofreq + V[P.lfomod] * K.lfoamt, 0, 1.2) * sp) / sr; this.lfoPh -= Math.floor(this.lfoPh);
      if (this.rise('lfo', V[P.lfosync])) this.lfoPh = 0;
      const lp = this.lfoPh, sk = .01 + .98 * K.lfoshape; src[P.lfosq] = lp < .5 ? 1 : 0; src[P.lfotri] = lp < sk ? lp / sk : (1 - lp) / (1 - sk);

      // smáeiningar
      for (let i = 0; i < 4; i++) { const a = K['att' + (i + 1)]; src[P.att1o + i] = V[P.att1i + i] * a * a; src[P.midi1 + i] = this.midi[i]; }
      if (!this.midiCC1) src[P.midi1] = clamp((this.curNote - 24) / 60);
      for (let i = 0; i < 2; i++) { if (this.rise('p' + i, V[P.p1i + i])) this.pulse[i] = 1; this.pulse[i] *= this.co.pul; if (this.pulse[i] < 1e-4) this.pulse[i] = 0; src[P.p1o + i] = this.pulse[i]; this.cvS[i] += (this.cvT[i] - this.cvS[i]) * 60 / sr; src[P.cv1 + i] = this.cvS[i]; }
      src[P.vca1o] = V[P.vca1i] * clamp(V[P.vca1c]); src[P.vca2o] = V[P.vca2i] * clamp(V[P.vca2c]);
      src[P.inv1o] = 1 - V[P.inv1i]; src[P.inv2o] = (V[P.inv2i] > .3) !== (V[P.inv2c] > .5) ? 1 : 0;

      // effektasending og blöndun (sent á undan VOL)
      const send = o0 * K.fx0 + o1 * K.fx1 + o2 * K.fx2 + o3 * K.fx3, dly = (S.fxto || 'DLY') === 'DLY';
      const iD = (dly ? send : 0) + V[P.dlyi], iR = (dly ? 0 : send) + V[P.revi]; if (Math.abs(iD) > .85 || Math.abs(iR) > .85) this.clip = 1;
      this.fxIn[0] += (iD - this.fxIn[0]) * .7; this.fxIn[1] += (iR - this.fxIn[1]) * .7;
      this.fxAcc += this.fr / sr * Math.pow(2, -5 * K.clkamt * clamp(V[P.ckmod], -.2, 1));
      let gd = 0; while (this.fxAcc >= 1 && gd++ < 3) { this.fxAcc -= 1; this.fxP = this.fxO; this.fxO = this.fxStep(clamp(this.fxIn[0], -1, 1), clamp(this.fxIn[1], -1, 1)); }
      const fa = clamp(this.fxAcc), F = this.fxO, Q = this.fxP, z = i => Q[i] + (F[i] - Q[i]) * fa;
      const dL = z(0), dR = z(1), rL = z(2), rR = z(3); src[P.dlyo] = (dL + dR) * .5; src[P.revo] = (rL + rR) * .5;
      const dry = o0 * K.vol0 + o1 * K.vol1 + o2 * K.vol2 + o3 * K.vol3 + V[P.mixin];
      const vol = K.volume * K.volume * 1.8, dg = 1 + K.drive * K.drive * 60, dm = K.distmix;
      for (let i = 0; i < 2; i++) {
        let y = dry + (i ? dR : dL) * K.dlyout + (i ? rR : rL) * K.revout;
        y = y * (1 - dm) + Math.tanh(y * dg) * .55 * dm;
        const d = y - this.dc[i] + .9985 * this.dc[i + 2]; this.dc[i] = y; this.dc[i + 2] = Math.abs(d) < 1e-9 ? 0 : d;
        this.out[i] = Math.tanh(d * vol);
      }
      this.solve();

      // sveiflusjá
      if (++this.scC >= this.scDiv) {
        this.scC = 0; const v = V[P.scope];
        if (this.scI === 0 && !(this.scPrev < .02 && v >= .02) && ++this.scW < 400) { } else { this.scope[this.scI++] = v; this.scW = 0; if (this.scI >= 300) { this.scI = 0; this.scReady = 1; this.scCopy = this.scope.slice(); } }
        this.scPrev = v;
      }
    }

    // ---- hljóðblokk ----
    render(L, R) {
      const K = this.k, T = this.kt, n = L.length;
      for (let i = 0; i < n; i++) {
        if ((i & 15) === 0) {
          for (const id in T) { const d = T[id] - K[id]; if (d) K[id] = Math.abs(d) < 1e-5 ? T[id] : K[id] + d * .03; }
          const sr = this.sr, co = this.co = this.co || {};
          for (let c = 0; c < 4; c++) {
            co['a' + c] = 1 - Math.exp(-3 / (sr * .0004 * Math.pow(9000, K['att_' + c])));
            co['r' + c] = 1 - Math.exp(-3 / (sr * .012 * Math.pow(1500, K['rel_' + c])));
          }
          co.bdp = 1 - Math.exp(-1 / (sr * (.008 + .22 * K.bdpitch * K.bdpitch))); co.pul = Math.exp(-1 / (sr * .006));
          for (let q = 0; q < NP; q++) { const a = Math.abs(this.V[q]); this.peak[q] = a > this.peak[q] ? a : this.peak[q] * .994; }
        }
        this.step(); L[i] = this.out[0]; if (R) R[i] = this.out[1];
      }
    }
    status() {
      const m = { peak: this.peak.slice(), env: this.env.slice(), bank: this.bank, playing: this.playing, pos: [0, 1, 2, 3].map(c => this.cell(c)), count: this.count, clip: this.clip, scope: this.scReady ? this.scCopy : null, note: this.curNote };
      this.clip = 0; this.scReady = null;
      if (this.dirty) { this.dirty = false; m.pat = this.vel.map((_, i) => this.getPat(i)); }
      return m;
    }
  }
  Engine.PINS = PINS; Engine.OUTS = OUTS; Engine.INS = INS; Engine.BOTH = BOTH; Engine.PASS = PASS;
  return Engine;
}
function engineWorklet() {
  const Engine = makeEngine();
  registerProcessor('palli-pulsa', class extends AudioWorkletProcessor {
    constructor(o) { super(); this.e = new Engine(sampleRate); this.c = 0; for (const m of o.processorOptions.init) this.e.msg(m); this.port.onmessage = x => { for (const m of x.data) this.e.msg(m); }; }
    process(_, [o]) { this.e.render(o[0], o[1]); if (++this.c >= 12) { this.c = 0; this.port.postMessage(this.e.status()); } return true; }
  });
}
if (typeof registerProcessor === 'function') engineWorklet();
if (typeof module === 'object') module.exports = { makeEngine };
