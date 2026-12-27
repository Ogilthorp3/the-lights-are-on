// Small machines that really learn, right in the browser tab. No libraries.
// Used by the side quests. Everything here is plain arithmetic on lists of numbers.

// A repeatable source of randomness, so a run can be started again from the same dials.
function dice(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const bell = roll => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll());

// ---------- A transformer that reads and invents names, one letter at a time ----------

const LETTERS = '.abcdefghijklmnopqrstuvwxyz'; // the dot means "a name starts or ends here"

class Tiny {
  constructor({ width = 32, heads = 4, inner = 96, layers = 1, longest = 18, seed = 1 } = {}) {
    Object.assign(this, { width, heads, inner, longest, letters: LETTERS.length });
    // Every dial lives in one long list. Each table below is just an address in it.
    let n = 0; const table = (rows, cols, scale) => { const at = n; n += rows * cols; tables.push([at, n, scale]); return at; };
    const tables = [], d = width, unit = 1 / Math.sqrt(d);
    this.meaning = table(this.letters, d, .3);
    this.place = table(longest, d, .1);
    this.layer = Array.from({ length: layers }, () => ({
      ask: table(d, d, unit), label: table(d, d, unit), message: table(d, d, unit), join: table(d, d, unit * .3),
      grow: table(inner, d, 1.4 * unit), bias: table(inner, 1, 0), shrink: table(d, inner, .3 / Math.sqrt(inner)) }));
    this.guess = table(this.letters, d, .02);
    this.dials = new Float32Array(n); this.push = new Float32Array(n);
    this.drift = new Float32Array(n); this.size = new Float32Array(n); this.rounds = 0;
    const roll = this.roll = dice(seed);
    for (const [a, b, scale] of tables) for (let i = a; i < b; i++) this.dials[i] = scale && scale * bell(roll);
    // Scratch paper
    const T = longest, page = c => new Float32Array(T * c);
    this.x = new Int32Array(T); this.y = new Int32Array(T); this.bets = page(this.letters);
    this.s = this.layer.map(() => ({ i: page(d), n1: page(d), q: page(d), k: page(d), v: page(d), att: new Float32Array(heads * T * T), z: page(d), m: page(d), n2: page(d), h: page(inner) }));
    this.top = page(d); this.nt = page(d);
    this.back = { a: page(d), b: page(d), q: page(d), k: page(d), v: page(d), z: page(d), h: new Float32Array(inner), o: new Float32Array(this.letters) };
  }

  // Keep numbers a sensible size before each stage.
  norm(from, to, t) {
    const d = this.width, o = t * d; let sum = 1e-6; for (let i = 0; i < d; i++) sum += from[o + i] * from[o + i];
    const r = Math.sqrt(d / sum); for (let i = 0; i < d; i++) to[o + i] = from[o + i] * r;
  }
  unnorm(from, to, g, t) { // the same step, run backwards, g is changed in place
    const d = this.width, o = t * d; let sum = 1e-6, dot = 0;
    for (let i = 0; i < d; i++) { sum += from[o + i] * from[o + i]; dot += g[o + i] * to[o + i]; }
    const r = Math.sqrt(d / sum); dot /= d; for (let i = 0; i < d; i++) g[o + i] = r * (g[o + i] - dot * to[o + i]);
  }
  times(table, rows, cols, x, xo, y, yo) { // y = table times x
    const w = this.dials;
    for (let r = 0; r < rows; r++) { const a = table + r * cols; let s = 0; for (let c = 0; c < cols; c++) s += w[a + c] * x[xo + c]; y[yo + r] = s; }
  }
  untimes(table, rows, cols, x, xo, gy, go, gx, gxo) { // pass the push back, and note it on the dials
    const w = this.dials, p = this.push;
    for (let r = 0; r < rows; r++) { const g = gy[go + r]; if (g === 0) continue; const a = table + r * cols; for (let c = 0; c < cols; c++) { p[a + c] += g * x[xo + c]; gx[gxo + c] += g * w[a + c]; } }
  }

  // Read places from..n-1 and bet on the letter after each one.
  read(n, from = 0) {
    const { width: d, heads, inner, letters, dials: w } = this, dh = d / heads, scale = 1 / Math.sqrt(dh);
    for (let t = from; t < n; t++) {
      let x = this.s[0].i; const me = this.meaning + this.x[t] * d, pl = this.place + t * d;
      for (let i = 0; i < d; i++) x[t * d + i] = w[me + i] + w[pl + i];
      this.layer.forEach((L, l) => {
        const s = this.s[l], o = t * d; x = s.i;
        // Attention: ask a question, compare it with every earlier label, gather the messages.
        this.norm(x, s.n1, t);
        this.times(L.ask, d, d, s.n1, o, s.q, o); this.times(L.label, d, d, s.n1, o, s.k, o); this.times(L.message, d, d, s.n1, o, s.v, o);
        for (let h = 0; h < heads; h++) {
          const row = (h * this.longest + t) * this.longest, ho = h * dh; let max = -1e9, sum = 0;
          for (let u = 0; u <= t; u++) { let m = 0; for (let i = 0; i < dh; i++) m += s.q[o + ho + i] * s.k[u * d + ho + i]; s.att[row + u] = m *= scale; if (m > max) max = m; }
          for (let u = 0; u <= t; u++) sum += s.att[row + u] = Math.exp(s.att[row + u] - max);
          for (let i = 0; i < dh; i++) s.z[o + ho + i] = 0;
          for (let u = 0; u <= t; u++) { const a = s.att[row + u] /= sum; for (let i = 0; i < dh; i++) s.z[o + ho + i] += a * s.v[u * d + ho + i]; }
        }
        this.times(L.join, d, d, s.z, o, s.m, o); for (let i = 0; i < d; i++) s.m[o + i] += x[o + i];
        // Then think it over on its own.
        this.norm(s.m, s.n2, t);
        const ho = t * inner; this.times(L.grow, inner, d, s.n2, o, s.h, ho);
        for (let i = 0; i < inner; i++) { const v = s.h[ho + i] + w[L.bias + i]; s.h[ho + i] = v > 0 ? v : 0; }
        const next = l + 1 < this.s.length ? this.s[l + 1].i : this.top; this.times(L.shrink, d, inner, s.h, ho, next, o);
        for (let i = 0; i < d; i++) next[o + i] += s.m[o + i];
      });
      // Turn scores into bets that add up to 1.
      this.norm(this.top, this.nt, t); const b = t * letters; this.times(this.guess, letters, d, this.nt, t * d, this.bets, b);
      let max = -1e9, sum = 0; for (let i = 0; i < letters; i++) max = Math.max(max, this.bets[b + i]);
      for (let i = 0; i < letters; i++) sum += this.bets[b + i] = Math.exp(this.bets[b + i] - max);
      for (let i = 0; i < letters; i++) this.bets[b + i] /= sum;
    }
  }

  // Work out, for every dial, which way to turn it. "weight" says how much this name matters.
  blame(n, weight) {
    const { width: d, heads, inner, letters, back: B, longest: T } = this, dh = d / heads, scale = 1 / Math.sqrt(dh), p = this.push;
    B.a.fill(0, 0, n * d);
    for (let t = 0; t < n; t++) { // the push on each score is simply: what it bet, minus what happened
      for (let i = 0; i < letters; i++) B.o[i] = weight * (this.bets[t * letters + i] - (i === this.y[t] ? 1 : 0));
      this.untimes(this.guess, letters, d, this.nt, t * d, B.o, 0, B.a, t * d); this.unnorm(this.top, this.nt, B.a, t);
    }
    for (let l = this.s.length - 1; l >= 0; l--) {
      const L = this.layer[l], s = this.s[l]; let g = B.a, g2 = B.b;
      g2.fill(0, 0, n * d);
      for (let t = 0; t < n; t++) {
        const o = t * d, ho = t * inner; B.h.fill(0);
        this.untimes(L.shrink, d, inner, s.h, ho, g, o, B.h, 0);
        for (let i = 0; i < inner; i++) if (s.h[ho + i] === 0) B.h[i] = 0; else p[L.bias + i] += B.h[i];
        this.untimes(L.grow, inner, d, s.n2, o, B.h, 0, g2, o); this.unnorm(s.m, s.n2, g2, t);
        for (let i = 0; i < d; i++) g[o + i] += g2[o + i];
      }
      for (const k of ['q', 'k', 'v', 'z']) B[k].fill(0, 0, n * d);
      g2.fill(0, 0, n * d);
      for (let t = 0; t < n; t++) this.untimes(L.join, d, d, s.z, t * d, g, t * d, B.z, t * d);
      for (let h = 0; h < heads; h++) for (let t = 0; t < n; t++) {
        const row = (h * T + t) * T, o = t * d + h * dh; let mean = 0;
        for (let u = 0; u <= t; u++) { const a = s.att[row + u], uo = u * d + h * dh; let dot = 0; for (let i = 0; i < dh; i++) { dot += B.z[o + i] * s.v[uo + i]; B.v[uo + i] += a * B.z[o + i]; } this.dot[u] = dot; mean += a * dot; }
        for (let u = 0; u <= t; u++) { const uo = u * d + h * dh, e = s.att[row + u] * (this.dot[u] - mean) * scale; for (let i = 0; i < dh; i++) { B.q[o + i] += e * s.k[uo + i]; B.k[uo + i] += e * s.q[o + i]; } }
      }
      for (let t = 0; t < n; t++) {
        const o = t * d;
        this.untimes(L.ask, d, d, s.n1, o, B.q, o, g2, o); this.untimes(L.label, d, d, s.n1, o, B.k, o, g2, o); this.untimes(L.message, d, d, s.n1, o, B.v, o, g2, o);
        this.unnorm(s.i, s.n1, g2, t); for (let i = 0; i < d; i++) g[o + i] += g2[o + i];
      }
    }
    for (let t = 0; t < n; t++) for (let i = 0; i < d; i++) { p[this.meaning + this.x[t] * d + i] += B.a[t * d + i]; p[this.place + t * d + i] += B.a[t * d + i]; }
  }

  set(name) { // ".rex" to read, "rex." to predict
    const n = Math.min(name.length + 1, this.longest);
    for (let t = 0; t < n; t++) { this.x[t] = t ? LETTERS.indexOf(name[t - 1]) : 0; this.y[t] = t < name.length ? LETTERS.indexOf(name[t]) : 0; }
    return n;
  }
  // Total surprise at a name, in halvings. Divide by its length plus one for "per letter".
  surprise(name) { const n = this.set(name); this.read(n); let s = 0; for (let t = 0; t < n; t++) s -= Math.log2(this.bets[t * this.letters + this.y[t]] + 1e-12); return s; }
  average(names) { let s = 0, n = 0; for (const x of names) { s += this.surprise(x); n += x.length + 1; } return s / n; }

  // One round of training: read some names, find the blame, turn every dial a hair.
  study(names, step, { weights, keep = 0 } = {}) {
    let s = 0, n = 0; for (const x of names) n += x.length + 1;
    names.forEach((x, i) => { s += this.surprise(x); this.blame(x.length + 1, (weights ? weights[i] : 1) / (weights ? names.length : n)); });
    this.turn(step, keep); return s / n;
  }
  turn(step, keep = 0) { // the "Adam" recipe: remember the recent pushes and how big they usually are
    const { dials: w, push: p, drift: m, size: v } = this, t = ++this.rounds, a = 1 - Math.pow(.9, t), b = 1 - Math.pow(.99, t);
    for (let i = 0; i < w.length; i++) { const g = p[i]; m[i] += .1 * (g - m[i]); v[i] += .01 * (g * g - v[i]); w[i] -= step * (m[i] / a / (Math.sqrt(v[i] / b) + 1e-7) + keep * w[i]); p[i] = 0; }
  }

  // Invent a name: bet, roll the dice, write the letter down, repeat.
  invent(daring = 1, roll = this.roll) {
    let name = ''; this.x[0] = 0;
    for (let t = 0; t < this.longest; t++) {
      this.read(t + 1, t); const b = t * this.letters; let sum = 0;
      for (let i = 0; i < this.letters; i++) sum += this.dot[i] = i === 0 && t < 2 ? 0 : Math.pow(this.bets[b + i], 1 / daring);
      let r = roll() * sum, c = 0; while (c < this.letters - 1 && (r -= this.dot[c]) > 0) c++;
      if (c === 0 || t === this.longest - 1) break; name += LETTERS[c]; this.x[t + 1] = c;
    }
    return name;
  }
  copy() { const t = Object.assign(Object.create(Tiny.prototype), this); t.dials = this.dials.slice(); t.push = new Float32Array(t.dials.length); t.drift = new Float32Array(t.dials.length); t.size = new Float32Array(t.dials.length); t.rounds = 0; return t; }
}
Tiny.prototype.dot = new Float64Array(64);

// ---------- Post-training ----------

const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

// Reinforcement learning: let it try, mark each try, lean toward the tries that beat the average.
// The leash takes marks away for straying from how the original machine would talk.
function practise(pupil, original, mark, { tries = 24, leash = 0, step = .004 } = {}) {
  const names = Array.from({ length: tries }, () => pupil.invent());
  const marks = names.map(mark);
  const strayed = names.map(name => original.surprise(name) - pupil.surprise(name));
  const score = marks.map((m, i) => m - leash * strayed[i]);
  const middle = mean(score), spread = Math.sqrt(mean(score.map(s => (s - middle) ** 2))) + .001;
  pupil.study(names, step, { weights: score.map(s => (s - middle) / spread) });
  return { names, marks: mean(marks), odd: mean(names.map(name => original.surprise(name) / (name.length + 1))) };
}

// What a judge might notice about a name.
const clip = x => Math.max(-1.2, Math.min(1.2, x));
const TRAITS = [
  ['Long names', n => clip((n.length - 10) / 4)],
  ['Spiky letters (k, q, x, z)', n => n.replace(/[^kqxz]/g, '').length * .8],
  ['Soft letters (l, m, n, w)', n => n.replace(/[^lmnw]/g, '').length * .5 - 1],
  ['Lots of vowels', n => clip((n.replace(/[^aeiouy]/g, '').length / n.length - .45) * 8)],
  ['Double letters', n => /(.)\1/.test(n) ? 1 : 0],
  ['Ends in -saurus', n => n.endsWith('saurus') ? 1 : 0],
  ['Ends in -raptor or -rex', n => /(raptor|rex)$/.test(n) ? 1.5 : 0],
  ['Ends in -ops', n => n.endsWith('ops') ? 1.5 : 0],
  ['Ends in -titan or -don', n => /(titan|don)$/.test(n) ? 1.5 : 0]
];
const notice = name => TRAITS.map(([, f]) => f(name));
const liking = (taste, name) => notice(name).reduce((s, x, i) => s + x * taste[i], 0);

// Build a small copy of someone's taste from their picks: [[picked, passed over], ...]
function learnTaste(picks) {
  const taste = TRAITS.map(() => 0), gaps = picks.map(([a, b]) => notice(a).map((x, i) => x - notice(b)[i]));
  for (let round = 0; round < 400; round++) {
    const push = taste.map(() => 0);
    for (const gap of gaps) {
      const lead = gap.reduce((s, x, i) => s + x * taste[i], 0), doubt = 1 / (1 + Math.exp(lead)); // how unsure it was of your pick
      gap.forEach((x, i) => push[i] += doubt * x);
    }
    taste.forEach((t, i) => taste[i] += .05 * (push[i] - .2 * t));
  }
  return taste;
}

// ---------- A machine that adds on a clock ----------

class Clock {
  constructor({ hours = 23, inner = 96, share = .7, seed = 1 } = {}) {
    Object.assign(this, { hours, inner }); const roll = dice(seed), half = hours * inner, n = 2 * half;
    this.dials = new Float32Array(n); this.push = new Float32Array(n); this.drift = new Float32Array(n); this.size = new Float32Array(n); this.rounds = 0;
    for (let i = 0; i < n; i++) this.dials[i] = (i < half ? 1.2 : .1) * bell(roll);
    const sums = []; for (let a = 0; a < hours; a++) for (let b = a; b < hours; b++) sums.push([a, b]);
    for (let i = sums.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [sums[i], sums[j]] = [sums[j], sums[i]]; }
    const cut = Math.round(sums.length * share); this.practised = sums.slice(0, cut); this.unseen = sums.slice(cut);
    this.mix = new Float32Array(inner); this.lit = new Float32Array(inner); this.blame = new Float32Array(inner); this.bets = new Float32Array(hours);
  }
  // Each number is a list of dials. Add two lists, square them, and score every possible answer.
  answer(a, b) {
    const { hours, inner, dials: w, mix, lit, bets } = this, A = a * inner, B = b * inner, out = hours * inner; let max = -1e9, best = 0, sum = 0;
    for (let i = 0; i < inner; i++) { const s = mix[i] = w[A + i] + w[B + i]; lit[i] = s * s; }
    for (let c = 0; c < hours; c++) { let s = 0; const row = out + c * inner; for (let i = 0; i < inner; i++) s += w[row + i] * lit[i]; bets[c] = s; if (s > max) { max = s; best = c; } }
    for (let c = 0; c < hours; c++) sum += bets[c] = Math.exp(bets[c] - max);
    for (let c = 0; c < hours; c++) bets[c] /= sum;
    return best;
  }
  right([a, b]) { return this.answer(a, b) === (a + b) % this.hours; }
  score(sums) { return sums.filter(s => this.right(s)).length / sums.length; }
  // One round over every practice sum. "shrink" pulls all the dials toward zero a little each time.
  study(shrink = 1, step = .005) {
    const { hours, inner, dials: w, push: g, mix, lit, blame, bets, practised } = this, out = hours * inner, n = practised.length; let hits = 0;
    for (const [a, b] of practised) {
      const truth = (a + b) % hours, A = a * inner, B = b * inner; if (this.answer(a, b) === truth) hits++; blame.fill(0);
      for (let c = 0; c < hours; c++) { const e = (bets[c] - (c === truth ? 1 : 0)) / n, row = out + c * inner; for (let i = 0; i < inner; i++) { g[row + i] += e * lit[i]; blame[i] += e * w[row + i]; } }
      for (let i = 0; i < inner; i++) { const e = 2 * mix[i] * blame[i]; g[A + i] += e; g[B + i] += e; }
    }
    const t = ++this.rounds, x = 1 - Math.pow(.9, t), y = 1 - Math.pow(.98, t), m = this.drift, v = this.size;
    for (let i = 0; i < w.length; i++) { const k = g[i]; m[i] += .1 * (k - m[i]); v[i] += .02 * (k * k - v[i]); w[i] -= step * (m[i] / x / (Math.sqrt(v[i] / y) + 1e-8) + shrink * w[i]); g[i] = 0; }
    return hits / n;
  }
  // Look at the lists for 0, 1, 2... from the angle where they look most like a ring.
  ring() {
    const { hours: p, inner, dials: w } = this, turn = 2 * Math.PI / p; let best = { power: 0 };
    for (let k = 1; k <= (p - 1) / 2; k++) {
      const c = new Float64Array(inner), s = new Float64Array(inner);
      for (let n = 0; n < p; n++) for (let i = 0; i < inner; i++) { c[i] += w[n * inner + i] * Math.cos(turn * k * n); s[i] += w[n * inner + i] * Math.sin(turn * k * n); }
      const power = c.reduce((a, x) => a + x * x, 0) + s.reduce((a, x) => a + x * x, 0); if (power > best.power) best = { power, k, c, s };
    }
    const { c, s, k } = best, size = a => Math.sqrt(a.reduce((t, x) => t + x * x, 0)), nc = size(c); let lean = 0;
    c.forEach((x, i) => { c[i] = x / nc; lean += c[i] * s[i]; }); s.forEach((x, i) => s[i] = x - lean * c[i]); const ns = size(s); s.forEach((x, i) => s[i] = x / ns);
    const at = Array.from({ length: p }, (_, n) => { let x = 0, y = 0; for (let i = 0; i < inner; i++) { x += w[n * inner + i] * c[i]; y += w[n * inner + i] * s[i]; } return [x, y]; });
    return { at, k };
  }
}

// ---------- A lift with two buttons, learned by trial and error ----------

class Lift {
  constructor(seed = 1) { this.urge = new Float32Array(13 * 80); this.usual = new Float32Array(13); this.wins = new Float32Array(13); this.roll = dice(seed); }
  // One try at reaching a floor. All it ever hears is a ding, or nothing.
  attempt(floor, presses, step = .25) {
    let at = 0; const path = [];
    while (path.length < presses && at !== floor) { const i = floor * 80 + at + 30, up = 1 / (1 + Math.exp(-this.urge[i])), go = this.roll() < up; path.push([i, go, up]); at += go ? 5 : -3; }
    const ding = at === floor, better = (ding ? 1 : 0) - this.usual[floor];
    for (const [i, go, up] of path) this.urge[i] += step * better * ((go ? 1 : 0) - up); // more of what worked, less of what didn't
    this.usual[floor] += .05 * better; this.wins[floor] += .03 * ((ding ? 1 : 0) - this.wins[floor]);
    return ding;
  }
  best(floor, presses) { let at = 0; const path = []; while (path.length < presses && at !== floor) { const go = this.urge[floor * 80 + at + 30] >= 0; path.push(go); at += go ? 5 : -3; } return at === floor ? path : null; }
}

// ---------- Chopping text into pieces ----------

function commonestPair(pieces) {
  const seen = new Map(); let best = null, most = 1;
  for (let i = 0; i + 1 < pieces.length; i++) { const pair = pieces[i] + '\n' + pieces[i + 1], n = (seen.get(pair) || 0) + 1; seen.set(pair, n); }
  for (const [pair, n] of seen) if (n > most) { most = n; best = pair.split('\n'); }
  return best && { pair: best, times: most };
}
function glue(pieces, [a, b]) {
  const out = [];
  for (let i = 0; i < pieces.length; i++) if (pieces[i] === a && pieces[i + 1] === b) { out.push(a + b); i++; } else out.push(pieces[i]);
  return out;
}

if (typeof module !== 'undefined') module.exports = { Tiny, dice, bell, LETTERS, practise, TRAITS, learnTaste, liking, Clock, Lift, commonestPair, glue };
