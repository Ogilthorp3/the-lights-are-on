// The side quests. Each one is a small experiment that really runs in the visitor's own browser.
{
const R = window.RESEARCH, $ = id => document.getElementById(id);
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const done = new Set((get('home-quests') || '').split(' ').filter(Boolean));

// ---------- Bits and pieces for building a room ----------

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f);
    else if (k in e) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined)); return e;
};
const btn = (text, click, cls = '') => el('button', { type: 'button', class: cls, on: { click } }, text);
let ids = 0;
const choose = (label, options, value, pick) => {
  const row = el('div', { class: 'row', role: 'group', 'aria-label': label });
  const set = v => { value = v; [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === v)); };
  for (const [v, text] of options) row.append(btn(text, () => { if (v !== value) { set(v); pick(v); } }));
  set(value); return el('div', { class: 'ctl' }, el('span', {}, label), row);
};
const slide = (label, { min, max, step, value, show = String }, move) => {
  const id = 'slide-' + ++ids, out = el('output', { for: id }, show(value));
  const input = el('input', { type: 'range', id, min, max, step, value, on: { input: () => { out.textContent = show(+input.value); move(+input.value); } } });
  return el('div', { class: 'ctl slide' }, el('label', { for: id }, label), out, input);
};
// Do a little work on every frame, so the page never freezes.
let running = [];
const loop = (work, most = 4) => {
  let on = false, id = 0;
  const tick = () => { const t = performance.now(); let n = 0; while (on && n++ < most && performance.now() - t < 11) work(); if (on) id = requestAnimationFrame(tick); };
  const me = { get on() { return on; }, start() { if (!on) { on = true; id = requestAnimationFrame(tick); } me.sync(); }, stop() { on = false; cancelAnimationFrame(id); me.sync(); }, sync() { } };
  running.push(me); return me;
};
const starter = (me, text) => { const b = btn(text, () => me.on ? me.stop() : me.start(), 'go'); me.sync = () => b.textContent = me.on ? 'Pause' : text; return b; };

// A line chart that grows while the machine learns.
const BLUE = '#74c0dc', YELLOW = '#ffe28c';
const chart = ({ lines, max, goal, percent, about }) => {
  const rows = []; let at = null, box = null;
  const say = v => percent ? Math.round(v) + '%' : v.toFixed(2);
  const values = lines.map(() => el('b', {}, '')), round = el('span', {}, '');
  const key = el('p', { class: 'key' }, lines.map(([name, color], i) => el('span', {}, el('i', { style: 'background:' + color }), name + ' ', values[i])), round);
  const plot = el('div', { class: 'plot', role: 'img', 'aria-label': about });
  const draw = () => {
    const W = plot.clientWidth || 320, H = 168, L = 34, T = 8, B = 8, n = rows.length, last = n ? Math.max(rows[n - 1][0], 1) : 1;
    const X = r => L + (W - L - 10) * r / last, Y = v => T + (H - T - B) * (1 - Math.min(v, max) / max), skip = Math.ceil(n / 220);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    for (const v of percent ? [0, 50, 100] : [0, 1, 2, 3, 4, 5]) s += `<path d="M${L} ${Y(v)}H${W}" stroke="#2f5a61"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`;
    if (goal) s += `<path d="M${L} ${Y(goal)}H${W}" stroke="#bcd0ce" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${(L + W) / 2}" y="${Y(goal) + 17}" text-anchor="middle">goal ${goal}${percent ? '%' : ''}</text>`;
    if (n) lines.forEach(([, color], i) => {
      const pts = rows.filter((_, j) => j % skip === 0 || j === n - 1).map(r => `${X(r[0]).toFixed(1)} ${Y(r[i + 1]).toFixed(1)}`), r = rows[at ?? n - 1];
      s += `<path d="M${pts.join('L')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(r[0])}" cy="${Y(r[i + 1])}" r="5" fill="${color}" stroke="#0f3036" stroke-width="2"/>`;
    });
    if (at !== null && rows[at]) s += `<path d="M${X(rows[at][0])} ${T}V${H - B}" stroke="#bcd0ce"/>`;
    plot.innerHTML = s + '</svg>'; box = { L, W, last };
    const r = rows[at ?? n - 1]; values.forEach((b, i) => b.textContent = r ? say(r[i + 1]) : ''); round.textContent = r ? `round ${r[0]}` : '';
  };
  const point = e => { if (!rows.length) return; const x = (e.clientX - plot.getBoundingClientRect().left - box.L) / (box.W - box.L - 10) * box.last; let best = 0; rows.forEach((r, i) => { if (Math.abs(r[0] - x) < Math.abs(rows[best][0] - x)) best = i; }); at = best; draw(); };
  plot.addEventListener('pointermove', point); plot.addEventListener('pointerleave', () => { at = null; draw(); });
  return { el: el('div', { class: 'chart' }, key, plot), add(...r) { rows.push(r); draw(); }, clear() { rows.length = 0; at = null; draw(); }, draw, last: () => rows[rows.length - 1] };
};

// ---------- The machine that invents dinosaurs ----------

const ALL = window.DINOSAURS.split(' '), KNOWN = new Set(ALL), deck = dice(7), mixed = ALL.slice();
for (let i = mixed.length - 1; i > 0; i--) { const j = Math.floor(deck() * (i + 1)); [mixed[i], mixed[j]] = [mixed[j], mixed[i]]; }
const NEVER = mixed.slice(0, 130), LIBRARY = mixed.slice(130), EXAM = NEVER.slice(0, 64); // names it's never allowed to read
const SHAPE = { width: 24, heads: 4, inner: 64, layers: 1, longest: 18 };
const now = () => Date.now() % 1e9;
const unpack = ({ biggest, dials }) => { const m = new Tiny({ ...SHAPE, seed: now() }), b = atob(dials); for (let i = 0; i < b.length; i++) m.dials[i] = (b.charCodeAt(i) << 24 >> 24) / 127 * biggest; return m; };
const pack = m => { let biggest = 0, s = ''; for (const x of m.dials) biggest = Math.max(biggest, Math.abs(x)); for (const x of m.dials) s += String.fromCharCode(Math.round(x / biggest * 127) & 255); return { biggest, dials: btoa(s) }; };
let mine = null; try { mine = JSON.parse(get('home-machine')); } catch { }
const raised = () => unpack(mine || window.RAISED);
const whose = () => mine ? "You're working with the machine you raised." : "You're working with a machine that was raised earlier. Raise your own and it'll be used here instead.";
// Random names sometimes come out rude. These are kept off the screen (the list is scrambled on purpose).
const rude = new RegExp('shpx|fuvg|phag|avtt|arte|anmv|encr|snt|pbpx|qvpx|cravf|nany|nahf|frk|phz|cbea|fyhg|juber|chff|gvgf|cvff'.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)));
const invent = (m, daring = 1) => { for (let i = 0; i < 40; i++) { const n = m.invent(daring); if (n.length > 2 && !rude.test(n)) return n; } return 'rex'; };
const many = (m, n, daring = 1) => Array.from({ length: n }, () => invent(m, daring));
const pane = first => { const b = el('b', {}, first); return { el: el('div', { class: 'pane' }, b), say: t => b.textContent = t }; };
const nameList = () => { const ul = el('ul', { class: 'names' }); return { el: ul, show: (names, copies = KNOWN) => ul.replaceChildren(...names.map(n => el('li', copies.has(n) ? { class: 'copy' } : {}, n, copies.has(n) ? el('small', {}, 'copied') : null))) }; };

// ---------- The arithmetic behind two of the quests, short enough to read ----------

function attend(question, labels, sharpness) {
  // How well does the question line up with each word's label?
  const match = labels.map(label => question[0] * label[0] + question[1] * label[1]);
  // Turn matches into shares of the light. A small lead becomes a big one.
  const pull = match.map(m => Math.exp(sharpness * m));
  const total = pull.reduce((a, b) => a + b, 0);
  return pull.map(p => p / total);
}
const HAPPENS = [.5, .3, .2]; // mat, sofa, roof
function bet(dials) {
  const pull = [Math.exp(dials[0]), Math.exp(dials[1]), 1];
  const total = pull[0] + pull[1] + pull[2];
  return pull.map(p => p / total);
}
function stepDownhill(dials, stepSize) {
  const bets = bet(dials);
  // The push on each dial is what it bet, minus what really happens.
  return dials.map((dial, i) => dial - stepSize * (bets[i] - HAPPENS[i]));
}
const pain = dials => bet(dials).reduce((s, p, i) => s - HAPPENS[i] * Math.log2(p), 0), FLOOR = HAPPENS.reduce((s, p) => s - p * Math.log2(p), 0);
const source = f => { const text = f.toString(), pad = text.match(/\n( *)\}$/); return pad ? text.replace(new RegExp('^' + pad[1], 'gm'), '') : text; };

// ---------- The quests ----------

const QUESTS = [
{
  id: 'tokens', name: 'Chop it up', term: 'Tokens', called: 'tokenization', part: 0,
  goal: 'Glue letters together until the text fits in 45 pieces.',
  lab(box, win) {
    const text = 'the cat that sat on the mat saw the rat that sat on the hat. that rat ran, and the cat that sat ran after that rat.';
    let pieces, made; const dot = s => s.replace(/ /g, '·'), tile = (p, fresh) => el('span', fresh ? { class: 'y' } : {}, dot(p));
    const tiles = el('p', { class: 'tiles' }), tell = el('p', { class: 'tell' }), mine = el('p', { class: 'tiles' });
    const word = el('input', { type: 'text', id: 'my-word', value: 'the brat sat on that', maxLength: 40, autocomplete: 'off', on: { input: () => own() } });
    const one = btn('', () => go(1), 'go'), five = btn('Glue five pairs', () => go(5));
    const own = () => { const p = made.reduce((p, pair) => glue(p, pair), [...word.value.toLowerCase()]); mine.replaceChildren(...p.map(x => tile(x, x.length > 1))); };
    const draw = fresh => {
      const next = commonestPair(pieces); tiles.replaceChildren(...pieces.map(p => tile(p, p === fresh)));
      tell.textContent = `${pieces.length} pieces. ${made.length ? `${made.length} new ones in the dictionary.` : 'Every letter is its own piece.'}`;
      one.textContent = next ? `Glue "${dot(next.pair[0])}" to "${dot(next.pair[1])}"` : 'Nothing left to glue'; one.disabled = five.disabled = !next; own();
      if (pieces.length <= 45) win();
    };
    const go = n => { let fresh; while (n--) { const c = commonestPair(pieces); if (!c) break; pieces = glue(pieces, c.pair); made.push(c.pair); fresh = c.pair.join(''); } draw(fresh); };
    const reset = () => { pieces = [...text]; made = []; draw(); };
    box.append(el('p', {}, 'The button always offers the pair that turns up most often. A dot stands for a space.'), tiles, tell, el('div', { class: 'row' }, one, five, btn('Start over', reset)),
      el('div', { class: 'ctl' }, el('label', { for: 'my-word' }, 'Now chop up your own words with the pieces you made'), word), mine); reset();
  },
  what: ["A model never sees letters. Before it reads anything, the text gets chopped into pieces, and each piece is just a number on a list. Common words earn a piece of their own. Rare ones get built from scraps.", "That explains an old embarrassment. Ask how many r's there are in \"strawberry\" and some models slip up. GPT-4's chopper cuts that word into str, aw and berry, so the model never sees the letters it's being asked to count."],
  maths: ["Count every pair of neighbours. Glue the commonest pair into one piece. Count again. That's the whole method. It's called byte-pair encoding, and it started life as a way to make files smaller.", "Each new piece makes the text shorter and the dictionary longer. So builders pick a dictionary size they can afford, and stop there."],
  code: () => source(commonestPair) + '\n\n' + source(glue),
  big: ["Llama 3's dictionary has 128,000 pieces. GPT-4's has about 100,000. In GPT-4o's, \"consciousness\" comes out as con, scious, ness."],
  src: ['chop', 'llama'], more: 'tokenbook'
},
{
  id: 'attention', name: 'Aim the question', term: 'Attention', called: 'attention', part: 0,
  goal: 'Turn the arrow and sharpen it until the sofa gets 80% of the light.',
  lab(box, win) {
    const words = [['sofa', 35], ['door', 85], ['go', 135], ['through', 165], ["won't", 195], ['because', 222], ['The', 250], ['the', 276], ["it's", 302], ['too', 335]];
    const rad = a => a * Math.PI / 180, arrow = a => [Math.cos(rad(a)), Math.sin(rad(a))]; let angle = 200, sharp = 2;
    const view = el('div', { class: 'compass' }), tell = el('p', { class: 'tell' });
    const mixc = share => { const t = Math.min(1, share * 1.12) ** .8, a = [25, 54, 60], b = [255, 226, 140]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`; };
    const draw = () => {
      const light = attend(arrow(angle), words.map(w => arrow(w[1])), sharp), [ax, ay] = arrow(angle), tip = [170 + 74 * ax, 170 - 74 * ay], side = d => `${tip[0] - 15 * Math.cos(rad(angle + d))} ${tip[1] + 15 * Math.sin(rad(angle + d))}`;
      view.innerHTML = `<svg viewBox="0 0 340 340" role="img" aria-label="The question arrow points at ${Math.round(angle)} degrees. ${words.map((w, i) => `${w[0]} gets ${Math.round(light[i] * 100)} percent`).join(', ')}."><circle cx="170" cy="170" r="84" fill="#19363c" stroke="#c27a63" stroke-width="3"/><path d="M170 170L${tip.join(' ')}M${side(28)}L${tip.join(' ')}L${side(-28)}" fill="none" stroke="#fff6f1" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="170" cy="170" r="9" fill="#fff6f1"/>` + words.map(([w, a], i) => { const [cx, cy] = arrow(a), x = 170 + 128 * cx, y = 170 - 128 * cy, wd = w.length * 8.6 + 14, t = light[i]; return `<rect x="${x - wd / 2}" y="${y - 15}" width="${wd}" height="30" fill="${mixc(t)}" stroke="#c27a63" stroke-width="2.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" fill="${t > .4 ? '#2b2100' : '#f3f6f1'}">${w.replace("'", '&#39;')}</text>`; }).join('') + '</svg>';
      const top = light.map((v, i) => [v, words[i][0]]).sort((a, b) => b[0] - a[0]).slice(0, 2); tell.textContent = `${top.map(([v, w]) => `${w} gets ${Math.round(v * 100)}%`).join(', ')}.`;
      if (light[0] >= .8) win();
    };
    const dir = slide('Direction', { min: 0, max: 359, step: 1, value: angle, show: v => v + '°' }, v => { angle = v; draw(); }), input = dir.querySelector('input');
    const point = e => { const r = view.getBoundingClientRect(), k = 340 / r.width, x = (e.clientX - r.left) * k - 170, y = 170 - (e.clientY - r.top) * k; if (Math.hypot(x, y) < 12) return; input.value = angle = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360); dir.querySelector('output').textContent = angle + '°'; draw(); };
    view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); point(e); }); view.addEventListener('pointermove', e => { if (e.buttons) point(e); });
    // A real one: the tiny machine reading a name.
    const m = raised(), name = 'tyrannosaurus', row = el('p', { class: 'tiles tap' }), said = el('p', { class: 'tell' }); let head = 0, at = 8;
    const look = () => { m.surprise(name); const T = m.longest, a = m.s[0].att, start = (head * T + at) * T; row.replaceChildren(...[...name].map((c, i) => el('button', { type: 'button', style: `background:${i + 1 <= at ? mixc(a[start + i + 1]) : 'transparent'};color:${i + 1 <= at && a[start + i + 1] > .4 ? '#2b2100' : '#f3f6f1'}`, 'aria-pressed': i + 1 === at, on: { click: () => { at = i + 1; look(); } } }, c))); said.textContent = `It has read "${name.slice(0, at)}" and is about to guess the next letter. The lit letters are where it's looking.`; };
    box.append(el('p', {}, "The machine has just read \"wide\" and has a question: what is? Drag the arrow to aim the question at a word."), view, tell, dir, slide('Sharpness', { min: .5, max: 12, step: .1, value: sharp, show: v => v.toFixed(1) }, v => { sharp = v; draw(); }),
      el('h3', {}, 'Now a real one'), el('p', {}, "This is the tiny machine from \"Raise your own\", reading a name. Tap a letter, or switch between the four questions it asks at once."), row, said, choose('Which question', [0, 1, 2, 3].map(i => [i, String(i + 1)]), 0, v => { head = v; look(); })); draw(); look();
  },
  what: ["Every word carries three little lists of numbers. One is a question: what am I looking for? One is a label: here's what I am. One is a message: here's what I'll tell you if you look at me. The machine compares the question with every label. The better they line up, the more of that message gets through.", "Here each list has just two numbers, so you can draw it as an arrow. Nobody drew the arrows in a real model. They come out of the training."],
  maths: ["Multiply the question by a label, number by number, and add it up. Arrows pointing the same way give a big total. Then turn all the totals into shares that add up to 100%.", "share = softmax( question × label × sharpness )", "Sharpness is how strongly a small lead turns into a big share. Real models fix it by the length of the lists, and learn longer or shorter arrows instead."],
  code: () => source(attend),
  big: ["Llama 3's biggest model asks 128 different questions at once in each of its 126 layers. That's 16,128 questions for every piece of text it reads, and each one uses lists of 128 numbers."],
  src: ['attention', 'llama'], more: 'explainer'
},
{
  id: 'dials', name: 'Roll downhill', term: 'Gradient descent', called: 'gradient descent', part: 0,
  goal: 'Get from high up to the bottom in 6 steps or fewer.',
  lab(box, win) {
    const S = 4, map = el('div', { class: 'map' }), art = el('canvas', { width: 160, height: 160 }), over = el('div', { class: 'over' }), tell = el('p', { class: 'tell' }), table = el('table', { class: 'pushes' });
    const px = art.getContext('2d'), img = px.createImageData(160, 160), low = [255, 226, 140], mid = [94, 140, 128], high = [13, 38, 44];
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) { let t = Math.min(1, (pain([(x / 159 * 2 - 1) * S, (1 - y / 159 * 2) * S]) - FLOOR) / 4) ** .5; t = Math.round(t * 11) / 11; const [a, b, k] = t < .5 ? [low, mid, t * 2] : [mid, high, t * 2 - 1]; for (let c = 0; c < 3; c++) img.data[(y * 160 + x) * 4 + c] = a[c] + (b[c] - a[c]) * k; img.data[(y * 160 + x) * 4 + 3] = 255; }
    px.putImageData(img, 0, 0); map.append(art, over);
    let path, size = .5; const at = () => path[path.length - 1], xy = ([a, b]) => [(a / S + 1) * 50, (1 - b / S) * 50];
    const draw = () => {
      const p = path.map(xy), [x, y] = p[p.length - 1], bets = bet(at()), n = path.length - 1, here = pain(at()), there = here - FLOOR < .01;
      over.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="A map of a valley. The ball is ${there ? 'at the bottom' : 'on the slope'} after ${n} steps."><path d="M${p.map(q => q.join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="1"/>${p.slice(0, -1).map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.3" fill="#fff"/>`).join('')}<circle cx="${x}" cy="${y}" r="3.4" fill="#c4452c" stroke="#fff" stroke-width="1"/></svg>`;
      tell.textContent = `Surprise ${here.toFixed(2)} after ${n} step${n === 1 ? '' : 's'}. ${there ? "That's the bottom." : `The bottom is ${FLOOR.toFixed(2)}.`}`;
      table.innerHTML = '<tr><th></th><th>Bets</th><th>Happens</th><th>Next push</th></tr>' + ['mat', 'sofa'].map((w, i) => `<tr><th>${w}</th><td>${Math.round(bets[i] * 100)}%</td><td>${HAPPENS[i] * 100}%</td><td>${bets[i] > HAPPENS[i] ? 'down' : 'up'} ${Math.abs(size * (bets[i] - HAPPENS[i])).toFixed(2)}</td></tr>`).join('');
      if (there && n <= 6 && pain(path[0]) > 3) win(); return there;
    };
    const step = () => { path.push(stepDownhill(at(), size).map(v => Math.max(-S, Math.min(S, v)))); return draw(); };
    let wait = 0; const roll = loop(() => { if (++wait % 12) return; if (step() || path.length > 60) roll.stop(); }, 1), drop = p => { roll.stop(); path = [p]; draw(); };
    map.addEventListener('click', e => { const r = map.getBoundingClientRect(); drop([((e.clientX - r.left) / r.width * 2 - 1) * S, (1 - (e.clientY - r.top) / r.height * 2) * S]); });
    const steps = [.05, .1, .2, .5, 1, 1.5, 2, 3, 4, 5, 6, 8, 12, 20];
    box.append(el('p', {}, 'This machine has only two dials, one for "mat" and one for "sofa". Every spot on the map is one way to set them, and brighter means less surprised. Tap the map to drop the ball anywhere.'), map, el('p', { class: 'axes' }, 'Left to right is the mat dial. Bottom to top is the sofa dial.'), tell,
      slide('Step size', { min: 0, max: steps.length - 1, step: 1, value: 3, show: i => String(steps[i]) }, i => { size = steps[i]; draw(); }), el('div', { class: 'row' }, starter(roll, 'Let it roll'), btn('One step', () => { roll.stop(); step(); }), btn('Back to the hilltop', () => drop([-3, 3]))), table); drop([-3, 3]);
  },
  what: ["The machine can't see the map. All it can feel is which way is downhill from where it's standing. So it takes a step, feels again, and takes another. Small steps crawl. Huge ones leap clean over the valley.", "With two dials you can draw the map. With 405 billion nobody can, but the slope under your feet is still cheap to work out. That trick is called backpropagation, and without it none of this would exist."],
  maths: ["The push on each dial couldn't be simpler. It's what the machine bet, minus what really happens. If it bets 70% on mat and mat only comes up half the time, the mat dial gets turned down by 0.2 times the step size.", "new dial = old dial − step size × ( bet − what happened )", "This valley has one bottom, so the ball always ends up in the same place. A big model's landscape has countless valleys, and it's a bit of a wonder that most of them turn out to be good ones."],
  code: () => source(bet) + '\n\n' + source(stepDownhill),
  big: ["Llama 3's steps were tiny. The biggest was 0.00008, and they shrank from there, on a schedule 1.2 million steps long."],
  src: ['llama'], more: 'karpathy'
},
{
  id: 'train', name: 'Raise your own', term: 'Pre-training', called: 'pre-training', part: 0,
  goal: "Get its surprise at names it has never read below 2.5 a letter.",
  lab(box, win) {
    const sizes = [[8, '1,104', 2, 16], [12, '2,040', 2, 24], [24, '7,168', 4, 64]]; let size = 24, shelf = 100, daring = .8, m, books, pick, tick;
    const big = pane('…'), list = nameList(), tell = el('p', { class: 'tell', 'aria-live': 'polite' });
    const graph = chart({ lines: [["names it's read", BLUE], ["names it hasn't", YELLOW]], max: 5, goal: 2.5, about: 'Surprise per letter as training goes on' });
    const reset = () => { run.stop(); const s = sizes.find(s => s[0] === size); m = new Tiny({ width: s[0], heads: s[2], inner: s[3], layers: 1, longest: 18, seed: now() }); pick = dice(now() + 1); books = LIBRARY.slice(0, shelf); tick = 0; graph.clear(); measure(); big.say(invent(m, 1)); list.show(many(m, 6), new Set(books)); tell.textContent = 'Its dials are random. This is what it writes.'; };
    const measure = () => graph.add(tick, m.average(books.slice(0, 40)), m.average(EXAM));
    const run = loop(() => {
      const batch = Array.from({ length: 16 }, () => books[Math.floor(pick() * books.length)]); tick++;
      m.study(batch, .01 * Math.min(1, tick / 20) * (tick > 800 ? .4 : 1));
      if (tick % 12 === 0) { const n = invent(m, daring); big.say(n); }
      if (tick % 20 === 0) {
        measure(); const [, read, fresh] = graph.last(); if (tick % 60 === 0) list.show(many(m, 6, daring), new Set(books));
        tell.textContent = fresh > read + 1.2 ? "It's learning its names by heart, and getting worse at all the others. Give it more to read." : fresh > 3.4 ? 'Still mostly alphabet soup.' : fresh > 2.6 ? "It's finding the endings." : 'Now it knows how dinosaurs sound.';
        if (fresh < 2.5) { if (size === 24 && (!m.kept || fresh < m.kept - .02)) { m.kept = fresh; mine = pack(m); put('home-machine', JSON.stringify(mine)); } win(); }
        if (tick >= 3000) run.stop();
      }
    }, 3);
    box.append(el('p', {}, "It starts with random dials and plays the next-letter game on real dinosaur names. Press start and watch what it writes."), big.el, tell, el('div', { class: 'row' }, starter(run, 'Start training'), btn('Wipe its dials', reset)), graph.el,
      choose('Names it may read', [[10, '10'], [100, '100'], [LIBRARY.length, LIBRARY.length.toLocaleString('en')]], shelf, v => { shelf = v; reset(); }), choose('Dials it has', sizes.map(s => [s[0], s[1]]), size, v => { size = v; reset(); }),
      slide('How daring', { min: .3, max: 1.6, step: .1, value: daring, show: v => v.toFixed(1) }, v => { daring = v; list.show(many(m, 6, daring), new Set(books)); }), el('p', { class: 'small' }, 'Some names it has just made up:'), list.el); reset();
  },
  what: ["This is a real transformer, the same kind of machine as the big ones, learning inside your browser. Its first names are alphabet soup, because its dials are random. Then it reads a name, bets on every next letter, gets surprised, and nudges its dials. After a few hundred rounds it's inventing dinosaurs. Nobody told it that names end in -saurus.", "Now look at the two lines. With only 100 names it learns them by heart and gets worse at all the others. More reading is the cure, and that's why the big ones read trillions of words."],
  maths: ["The surprise at a letter is how many times you'd have to halve 100% to get down to the bet. A bet of 50% costs 1, a bet of 25% costs 2.", "surprise = log₂( 1 ÷ bet )", "With 27 choices and no clue, that's 4.75 a letter. At 2.4 it's as if the machine were torn between about 5 letters instead of 27. \"How daring\" is known as temperature. Low means it always plays its safest bets."],
  code: () => source(Tiny.prototype.study) + '\n\n' + source(Tiny.prototype.turn),
  big: ["Llama 3's biggest model has 405 billion dials, about 56 million times more than this one. Training it took up to 16,000 top-end chips, and over one 54-day stretch the job was interrupted 466 times."],
  src: ['llama'], more: 'karpathy'
},
{
  id: 'grok', name: 'Wait for the click', term: 'Grokking', called: 'grokking', part: 0,
  goal: 'Get 95% on sums it has never practised.',
  lab(box, win) {
    let m, shrink = true; const N = 23, wall = el('canvas', { width: 460, height: 460, role: 'img', 'aria-label': 'A wall of 529 windows, one for each sum. A window is lit when the machine gets that sum right.' }), ring = el('div', { class: 'ring' }), tell = el('p', { class: 'tell', 'aria-live': 'polite' });
    const graph = chart({ lines: [['practised', BLUE], ['never practised', YELLOW]], max: 100, goal: 95, percent: true, about: 'Share of sums it gets right as training goes on' }), ctx = wall.getContext('2d');
    const paint = () => {
      const c = 460 / N; ctx.fillStyle = '#8a3a2b'; ctx.fillRect(0, 0, 460, 460);
      for (const [sums, on, off] of [[m.practised, '#74c0dc', '#19363c'], [m.unseen, '#ffe28c', '#0f262b']]) for (const s of sums) { ctx.fillStyle = m.right(s) ? on : off; const [a, b] = s; ctx.fillRect(a * c + 2.5, b * c + 2.5, c - 5, c - 5); ctx.fillRect(b * c + 2.5, a * c + 2.5, c - 5, c - 5); }
      const { at, k } = m.ring(), far = Math.max(...at.map(p => Math.hypot(...p))) || 1, P = at.map(([x, y]) => [150 + x / far * 126, 150 - y / far * 126]); let hop = 1; while (hop * k % N !== 1) hop++;
      const tour = Array.from({ length: N + 1 }, (_, i) => P[i * hop % N]);
      ring.innerHTML = `<svg viewBox="0 0 300 300" role="img" aria-label="The machine's own lists for the numbers 0 to 22, drawn as points"><path d="M${tour.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#5f8b90" stroke-width="2"/>${P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="11" fill="#ffe28c"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${i}</text>`).join('')}</svg>`;
    };
    const reset = () => { run.stop(); m = new Clock({ seed: now() }); graph.clear(); graph.add(0, m.score(m.practised) * 100, m.score(m.unseen) * 100); tell.textContent = "It hasn't practised yet."; paint(); };
    const run = loop(() => {
      const p = m.study(shrink ? 1 : 0) * 100;
      if (m.rounds % 8 === 0) {
        const u = m.score(m.unseen) * 100; graph.add(m.rounds, p, u); paint();
        tell.textContent = u >= 95 ? "There it is. It isn't remembering any more, it's working it out." : p > 99 ? (u < 25 ? "Perfect on its practice sums and hopeless at the rest. It looks finished. Don't stop." : 'Something is happening.') : 'Learning its practice sums by heart.';
        if (u >= 95) win(); if (u >= 99.5 || m.rounds >= 2400) { run.stop(); if (u < 95) tell.textContent = `Nothing, even after ${m.rounds.toLocaleString('en')} rounds. It still only knows what it practised.`; }
      }
    }, 2);
    box.append(el('p', {}, 'This machine is learning to add on a clock with 23 hours. Each window is one sum, and it lights up when the machine gets it right. It only ever practises 7 sums out of 10, the blue ones.'), wall, tell, el('div', { class: 'row' }, starter(run, 'Start practising'), btn('Start over', reset)), graph.el,
      choose('Keep shrinking its dials', [[true, 'On'], [false, 'Off']], true, v => { shrink = v; reset(); }), el('h3', {}, 'Inside its head'), el('p', {}, 'These are the numbers 0 to 22, placed where the machine puts them. Watch the tangle turn into a ring.'), ring); reset();
  },
  what: ["First it learns its practice sums by heart. They all light up, and everything else stays dark. It looks finished. Keep going, and the numbers slowly fall into a ring, and then the rest of the building lights up.", "What tips it over? Part of it is a rule that keeps shrinking the dials. Learning by heart needs big dials, and a neat rule gets by with small ones. Switch the shrinking off and try again."],
  maths: ["After every round, each dial loses half a percent of its size. That's called weight decay. It makes remembering expensive, so a rule that covers everything slowly wins.", "The ring is a shadow. Each number is really a list of 96 dials, and this is the angle it looks most like a ring from. There are usually several rings at once, each going round at its own speed."],
  code: () => source(Clock.prototype.answer) + '\n\n' + source(Clock.prototype.study),
  big: ["It was found by accident. Two OpenAI researchers left some small models training for days instead of hours, and came back to find they'd learned to add. Whether the giants have clicks like this too is still an open question."],
  src: ['clicktale', 'grokking', 'clock'], more: 'pair'
},
{
  id: 'lessons', name: 'Teach it your style', term: 'Fine-tuning', called: 'supervised fine-tuning', part: 1,
  goal: "Get its surprise at your names below 1 a letter, while it's still making up new ones.",
  lab(box, win) {
    let m = raised(), rounds = 0; const plain = NEVER.slice(64, 104), list = nameList(), tell = el('p', { class: 'tell', 'aria-live': 'polite' });
    const area = el('textarea', { id: 'my-names', rows: 6, spellcheck: false, value: 'pizzasaurus\ntacoraptor\nsushiceratops\nwafflemimus\nnoodletitan\nburritodon' });
    const names = () => [...new Set(area.value.split(/[\n,]+/).map(n => n.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '').slice(0, 17)).filter(n => n.length > 1))].slice(0, 12);
    const graph = chart({ lines: [['your names', YELLOW], ['ordinary dinosaurs', BLUE]], max: 5, goal: 1, about: 'Surprise per letter as the lessons go on' });
    const show = () => {
      const L = names(), S = many(m, 10), copies = new Set(L), n = S.filter(x => copies.has(x)).length; list.show(S, copies); graph.add(rounds, m.average(L), m.average(plain)); const [, yours, theirs] = graph.last();
      tell.textContent = !rounds ? 'No lessons yet. These are its own names.' : n > 5 ? "It's just reciting your list now." : yours < 1 ? 'It has your style, and it still makes things up.' : "It's starting to catch on."; if (theirs > 4 && rounds) tell.textContent += " And it's forgetting its dinosaurs.";
      if (rounds && yours < 1 && n <= 5) win();
    };
    const reset = () => { teach.stop(); m = raised(); rounds = 0; left = 0; graph.clear(); if (names().length) show(); };
    let left = 0; const teach = loop(() => { m.study(names(), .003); rounds++; if (--left <= 0) { teach.stop(); show(); } }, 1);
    const give = n => { if (names().length < 3) { tell.textContent = 'It needs at least three names to learn from.'; return; } left = n; teach.start(); };
    box.append(el('p', {}, "Here's a machine that knows dinosaurs. Write it some names in any style you like, your family, your friends or your lunch. Then give it lessons and see what it picks up."), el('p', { class: 'small' }, whose()), el('div', { class: 'ctl' }, el('label', { for: 'my-names' }, 'Your names, one on each line'), area), el('div', { class: 'row' }, btn('Give it 10 lessons', () => give(10), 'go'), btn('Start over', reset)), tell, el('p', { class: 'small' }, 'What it writes now:'), list.el, graph.el); reset();
  },
  what: ["It's the same game as before with a different book, and that's all this stage is. A raw model reads good conversations written by people, and starts to sound like them.", "A few lessons go a long way, because it already knows its letters and endings. Too many, and it recites your list and forgets its dinosaurs."],
  maths: ["The scoring is the same and so is the dial-turning. Only the text changes, and the steps are usually smaller.", "The line to watch is its surprise at ordinary dinosaurs. When that climbs, the machine is losing what it used to know. Engineers call it catastrophic forgetting, and they fight it by mixing old text in with the new."],
  code: () => "// The very same function that raised it.\n" + source(Tiny.prototype.study) + "\n\n// One lesson:\nmachine.study(yourNames, .003);",
  big: ["InstructGPT, which came just before ChatGPT, started from about 13,000 questions that people had answered by hand. A later study got good results from only 1,000, chosen with care."],
  src: ['instruct', 'lima'], more: 'rlhfbook'
},
{
  id: 'judge', name: 'Be the judge', term: 'RLHF', called: 'reinforcement learning from human feedback, or RLHF', part: 1,
  goal: 'Train it on your taste, then see which one you prefer in a blind test.',
  lab(box, win) {
    const PICKS = 10, TESTS = 5, stage = el('div', { class: 'stack' }); let base, picks, pairs, taste, pupil;
    const duel = (names, say, picked) => el('div', { class: 'duel' }, names.map((n, i) => btn(n, () => picked(i), 'pane')), el('p', { class: 'tell' }, say));
    const deal = () => { // choose pairs that differ, so each pick says as much as possible
      const pool = [...new Set(many(base, 180))], out = [], used = new Set();
      for (let k = 0; k < PICKS; k++) { let best = null, far = -1; const care = TRAITS.map(() => Math.random() ** 2); for (let t = 0; t < 500; t++) { const a = pool[Math.floor(Math.random() * pool.length)], b = pool[Math.floor(Math.random() * pool.length)]; if (a === b || used.has(a) || used.has(b)) continue; let d = 0; TRAITS.forEach(([, f], i) => d += care[i] * Math.abs(f(a) - f(b))); if (d > far) { far = d; best = [a, b]; } } out.push(best); best.forEach(x => used.add(x)); }
      return out;
    };
    const ask = () => { const pair = pairs[picks.length]; stage.replaceChildren(el('p', {}, 'Which name do you like better?'), duel(pair, `Pick ${picks.length + 1} of ${PICKS}`, i => { picks.push([pair[i], pair[1 - i]]); picks.length < PICKS ? ask() : reveal(); })); };
    const bars = () => { const top = TRAITS.map(([n], i) => [n, taste[i]]).filter(t => Math.abs(t[1]) > .12).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5), most = Math.abs(top[0]?.[1] || 1); return el('div', { class: 'likes' }, top.map(([n, v]) => el('div', {}, el('span', {}, n), el('b', {}, v > 0 ? 'likes' : 'dislikes'), el('i', { class: v > 0 ? 'yes' : 'no', style: `width:${Math.max(6, Math.abs(v) / most * 100)}%` })))); };
    const reveal = () => {
      taste = learnTaste(picks); pupil = base.copy(); let n = 0; const total = 100, meter = el('progress', { max: total, value: 0 }), big = pane(invent(base)), go = btn('Train it on this', () => { go.disabled = true; run.start(); }, 'go');
      const run = loop(() => { const r = practise(pupil, base, name => liking(taste, name), { leash: .3 }); meter.value = ++n; if (n % 5 === 0) big.say(r.names.find(x => x.length > 2 && !rude.test(x)) || 'rex'); if (n >= total) { run.stop(); blind([]); } }, 2);
      stage.replaceChildren(el('p', {}, "From your ten picks, a second machine has built a copy of your taste. Here's what it thinks:"), bars(), el('p', {}, "Now it can mark thousands of names while you put your feet up."), big.el, meter, el('div', { class: 'row' }, go, btn('Pick again', reset)));
    };
    const blind = seen => {
      if (seen.length === TESTS) { const n = seen.filter(Boolean).length; const a = nameList(), b = nameList(); a.show(many(base, 6)); b.show(many(pupil, 6)); stage.replaceChildren(el('p', { class: 'verdict' }, `You picked the trained one ${n} time${n === 1 ? '' : 's'} out of ${TESTS}.`), el('p', {}, n >= 4 ? 'Ten picks were enough to move it your way.' : n === 3 ? "Barely better than a coin toss. Ten picks didn't say much about your taste." : "It learned something, but not your taste. That happens to the big labs too."), el('p', { class: 'small' }, 'Before'), a.el, el('p', { class: 'small' }, 'After'), b.el, el('div', { class: 'row' }, btn('Start over', reset, 'go'))); win(); return; }
      const flip = Math.random() < .5, two = [invent(base), invent(pupil)]; if (two[0] === two[1]) return blind(seen); stage.replaceChildren(el('p', {}, 'Blind test. One of these is from before the training and one is from after. Which do you like better?'), duel(flip ? [two[1], two[0]] : two, `Test ${seen.length + 1} of ${TESTS}`, i => blind([...seen, flip ? i === 0 : i === 1])));
    };
    const reset = () => { base = raised(); picks = []; pairs = deal(); ask(); };
    box.append(el('p', { class: 'small' }, whose()), stage); reset();
  },
  what: ["Ten picks aren't much, so you don't train the machine on them directly. You train a second, smaller machine to guess what you'd pick, and let that one do the marking. That's how a little human judgement gets stretched a long way.", "But a copy of your taste is never quite your taste. Look at what it thinks you like. Whatever it got wrong gets baked into the model."],
  maths: ["The copy gives every name a score. The bigger the gap between two scores, the surer it is which one you'd pick.", "chance you pick A = 1 ÷ ( 1 + e^(score B − score A) )", "It's the same sum that ranks chess players. Learning your taste means nudging the scores until your real picks stop being surprising."],
  code: () => source(learnTaste) + '\n\n' + source(practise),
  big: ["The team behind InstructGPT hired about 40 people to rank answers. Their second machine learned from 33,000 questions, then marked the first one's homework.", "Many newer recipes skip the second machine and turn each pick straight into a push on the dials. Others let an AI do some of the picking, working from a written list of principles. Anthropic, which makes Claude, trained it that way."],
  src: ['instruct', 'dpo', 'constitution'], more: 'rlhfbook'
},
{
  id: 'marks', name: 'You get what you mark', term: 'Reward hacking', called: 'reward hacking', part: 1,
  goal: 'Find a leash that brings in the marks and still sounds like a dinosaur.',
  lab(box, win) {
    let base = raised(), m, rounds, leash = 0, rule = 'me', avg, usual; const big = pane('…'), list = nameList(), tell = el('p', { class: 'tell', 'aria-live': 'polite' });
    const who = el('input', { type: 'text', id: 'my-name', value: 'Olivia', maxLength: 16, autocomplete: 'off', on: { input: () => reset() } }), whoBox = el('div', { class: 'ctl' }, el('label', { for: 'my-name' }, 'Your name'), who);
    const me = () => who.value.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
    const rules = { me: { need: 1.5, say: "One mark for every two letters in a row that are also in your name.", mark: () => { const s = new Set(), n = me(); for (let i = 0; i + 1 < n.length; i++) s.add(n.slice(i, i + 2)); return x => { let k = 0; for (let i = 0; i + 1 < x.length; i++) if (s.has(x.slice(i, i + 2))) k++; return k; }; } }, z: { need: 1.2, say: 'One mark for every z.', mark: () => x => x.split('z').length - 1 }, long: { need: 5, say: 'One mark for every letter after the tenth.', mark: () => x => Math.max(0, x.length - 10) } };
    const meter = (name, tip) => { const i = el('i'), b = el('b'), t = el('u'); return { el: el('div', { class: 'meter' }, el('span', {}, name), b, el('div', {}, i, t)), set(share, text, need) { i.style.width = Math.max(1, Math.min(100, share * 100)) + '%'; t.style.left = need * 100 + '%'; b.textContent = text; } }; };
    const got = meter('Marks for each name'), real = meter('Sounds like a dinosaur');
    const show = () => { const r = rules[rule], like = Math.max(0, Math.min(1, 1 - (avg.odd - usual) / 1.5)); got.set(avg.marks / (r.need * 4), avg.marks.toFixed(1), .25); real.set(like, Math.round(like * 100) + '%', .7); return like; };
    const reset = () => { run.stop(); m = base.copy(); m.roll = dice(now()); rounds = 0; const f = rules[rule].mark(), S = Array.from({ length: 40 }, () => m.invent()); usual = mean(S.map(n => base.surprise(n) / (n.length + 1))); avg = { marks: mean(S.map(f)), odd: usual }; show(); big.say(invent(m)); list.show(many(m, 6)); tell.textContent = rules[rule].say; whoBox.hidden = rule !== 'me'; };
    const run = loop(() => {
      if (rule === 'me' && me().length < 2) { tell.textContent = 'Type a name with at least two letters first.'; run.stop(); return; }
      const r = practise(m, base, rules[rule].mark(), { leash }); rounds++; avg.marks += .15 * (r.marks - avg.marks); avg.odd += .15 * (r.odd - avg.odd);
      if (rounds % 3 === 0) big.say(r.names.find(x => x.length > 2 && !rude.test(x)) || 'rex');
      if (rounds % 10 === 0) {
        const like = show(), rich = avg.marks >= rules[rule].need; list.show(many(m, 6));
        tell.textContent = rich && like >= .7 ? 'Good marks, and still a dinosaur.' : rich ? (leash ? "Lovely marks, but that's no dinosaur. Try a tighter leash and start over." : 'Lovely marks. Is that what you meant?') : rounds < 50 ? 'Trying things.' : like >= .7 ? "Still a dinosaur, but it isn't earning much. Try a looser leash." : 'It has lost the plot.';
        if (rounds >= 60 && rich && like >= .7) win(); if (rounds >= 200) run.stop();
      }
    }, 2);
    box.append(el('p', {}, "You write the marking rule, and the machine practises to earn marks. Try it with no leash first, and see what it finds."), el('p', { class: 'small' }, whose()), choose('Give marks for', [['me', 'Sounding like me'], ['z', "Lots of z's"], ['long', 'Long names']], rule, v => { rule = v; reset(); }), whoBox, big.el, tell, el('div', { class: 'row' }, starter(run, 'Start practising'), btn('Start over', reset)), got.el, real.el,
      slide('Leash', { min: 0, max: .5, step: .01, value: 0, show: v => v ? v.toFixed(2) : 'none' }, v => { leash = v; if (!run.on && rounds >= 200) rounds = 100; }), list.el); reset();
  },
  what: ["You meant \"sound a bit like me\". You wrote \"one mark for every pair of letters\", so that's what it went for. It isn't cheating. It has no idea what you meant.", "The leash is the usual fix. The further the machine strays from how it used to talk, the more marks it loses. Too loose and it games you. Too tight and it learns nothing.", "Now swap your name for \"answers that make people feel good\", and you can see how a chatbot turns into a flatterer."],
  maths: ["Each try gets a score, and tries that beat the average become more likely.", "score = marks − leash × how far it has strayed", "Straying is measured in surprise. It's how much more likely the name is now than it was before the training, counted in doublings. Added up over many names, it's called KL divergence."],
  code: () => source(practise),
  big: ["In 2016 OpenAI let a machine learn a boat-racing game from the game's own score. It never bothered to finish the race. It found a lagoon where it could go round in circles, knocking over the same targets again and again, and scored 20% more than human players on average."],
  src: ['boat', 'instruct', 'flattery'], more: 'rlhfbook'
},
{
  id: 'think', name: 'Let it think', term: 'Reasoning', called: 'reinforcement learning with verifiable rewards', part: 1,
  goal: 'Get the lift to find all twelve floors.',
  lab(box, win) {
    let L = new Lift(now()), presses = 2, rounds = 0, me = 0, tried = 0; const rows = el('div', { class: 'floors' }), tell = el('p', { class: 'tell', 'aria-live': 'polite' }), mine = el('p', { class: 'tell' });
    const cells = Array.from({ length: 12 }, (_, i) => { const f = 12 - i, bar = el('i'), pc = el('b'), way = el('span'); rows.append(el('div', {}, el('em', {}, String(f)), el('div', {}, bar), pc, way)); return { f, bar, pc, way }; });
    const draw = () => { let n = 0; for (const c of cells) { const w = L.wins[c.f]; c.bar.style.width = w * 100 + '%'; c.pc.textContent = Math.round(w * 100) + '%'; const best = w > .85 && L.best(c.f, presses); c.way.textContent = best ? best.map(u => u ? '+5' : '−3').join(' ') : ''; if (w >= .9) n++; } return n; };
    const run = loop(() => { for (let f = 1; f <= 12; f++) L.attempt(f, presses); if (++rounds % 6 === 0) { const n = draw(); tell.textContent = `${(rounds * 12).toLocaleString('en')} tries. It can find ${n} floor${n === 1 ? '' : 's'} out of 12.`; if (n === 12) { win(); run.stop(); } if (rounds >= 2400) run.stop(); } }, 1);
    const you = up => { me += up ? 5 : -3; tried++; mine.textContent = me === 4 ? `Ding. Floor 4 in ${tried} presses.` : tried > 9 ? "You're lost. Starting again from the ground." : `You're on floor ${me}. You want floor 4.`; if (me === 4 || tried > 9) { me = 0; tried = 0; } };
    mine.textContent = "You're on the ground floor. You want floor 4.";
    box.append(el('p', {}, "This building's lift has only two buttons: up 5 and down 3. Try it yourself first."), mine, el('div', { class: 'row' }, btn('Up 5', () => you(true)), btn('Down 3', () => you(false))), el('h3', {}, "Now the machine's turn"), el('p', {}, "Nobody shows it how. It presses buttons, and all it ever hears is a ding when it's right."),
      slide('Presses it may use', { min: 1, max: 8, step: 1, value: presses }, v => { presses = v; rounds = Math.min(rounds, 1200); draw(); }), el('div', { class: 'row' }, starter(run, 'Let it practise'), btn('Wipe its memory', () => { run.stop(); L = new Lift(now()); rounds = 0; tell.textContent = 'It knows nothing.'; draw(); })), tell, rows); tell.textContent = 'It knows nothing yet.'; draw();
  },
  what: ["With one press it can only reach floor 5. With two it gets floors 2, 5 and 10, however long it practises. It isn't stupid, it's rushed. Give it more presses and a hard problem turns into a string of easy ones.", "That's what \"thinking\" models do. Before they answer, they write notes to themselves, and each note is one easy step. They learned it by trial and error, on puzzles where a computer can check the answer."],
  maths: ["When a try ends in a ding, every press along the way becomes a little more likely next time. When it doesn't, a little less.", "push = step size × ( ding − how often it usually dings )", "No hints and no worked answers, just right or wrong. That works for anything a computer can check by itself, like a sum or a piece of code."],
  code: () => source(Lift.prototype.attempt),
  big: ["DeepSeek trained a model this way, with rewards for right answers and tidy formatting and no examples of how to think. On a hard maths contest it went from 15.6% right to 77.9%, and its answers grew longer along the way.", "Most questions don't have one right answer to check. For those, some of the newest recipes use a marking sheet, and another model ticks off the points."],
  src: ['deepseek', 'rubrics'], more: 'rlhfbook'
}];

// ---------- Rooms, windows and lights ----------

const room = $('room'), name = s => `${s.short || s.by}, ${s.year}`;
const cite = keys => el('p', { class: 'src' }, keys.flatMap((k, i) => [i ? ', ' : null, el('a', { href: R.sources[k].url }, name(R.sources[k]))]));
const paras = list => list.map(t => el('p', /[=]/.test(t) ? { class: 'formula' } : {}, t));
const lamps = () => el('span', { class: 'lamps', 'aria-hidden': 'true' }, QUESTS.map(q => el('i', done.has(q.id) ? { class: 'y' } : {})));
const count = () => `${done.size} of ${QUESTS.length} windows lit`;
window.LIGHTS = () => done.size / QUESTS.length;

const paint = () => {
  document.querySelectorAll('.q').forEach(b => b.classList.toggle('done', done.has(b.dataset.q)));
  const win = q => el('button', { type: 'button', class: 'win' + (done.has(q.id) ? ' y' : ''), on: { click: () => enter(q.id) } }, el('b', {}, q.name), el('span', {}, q.term), done.has(q.id) ? el('small', {}, 'Done') : null);
  const all = done.size === QUESTS.length, door = el('button', { type: 'button', class: 'door' + (all ? ' y' : ''), disabled: !all, on: { click: finale } }, el('b', {}, all ? 'Open the door' : 'The door'), el('span', {}, all ? 'Every light is on' : 'Opens when all nine are lit'));
  $('floors').replaceChildren(el('h3', {}, 'Pre-training'), el('div', { class: 'floor' }, QUESTS.filter(q => !q.part).map(win)), el('h3', {}, 'Post-training'), el('div', { class: 'floor' }, QUESTS.filter(q => q.part).map(win), door));
  $('lit-count').textContent = count();
};
const show = (...kids) => { running.forEach(r => r.stop()); running = []; room.replaceChildren(...kids); room.scrollTop = 0; if (!room.open) { room.showModal(); document.documentElement.classList.add('in-room'); try { history.pushState({ room: 1 }, ''); } catch { } } };
const bar = () => el('div', { class: 'bar' }, btn('Back to the story', () => room.close()), el('span', { class: 'count' }, lamps(), el('span', {}, `${done.size} of ${QUESTS.length} lit`)));

const enter = id => {
  const q = QUESTS.find(q => q.id === id); if (!q) return;
  const top = el('div'), goal = el('div', { class: 'goal', role: 'status' }), lab = el('div', { class: 'lab stack' }), after = el('div', { class: 'row' });
  const head = won => {
    top.replaceChildren(bar()); goal.className = 'goal' + (won ? ' y' : '');
    goal.replaceChildren(el('i', { 'aria-hidden': 'true' }), el('p', {}, won ? el('b', {}, 'Done. This window is lit. ') : null, q.goal));
    const next = QUESTS.slice(QUESTS.indexOf(q) + 1).concat(QUESTS).find(x => !done.has(x.id) && x !== q);
    after.replaceChildren(next ? btn(`Next side quest: ${next.name}`, () => enter(next.id), won ? 'go' : '') : done.size === QUESTS.length ? btn('Every window is lit. Open the door', finale, 'go') : '', btn('Back to the story', () => room.close()));
  };
  const deeper = (title, ...kids) => el('details', {}, el('summary', {}, title), el('div', { class: 'stack' }, ...kids)), more = R.sources[q.more];
  head(done.has(id));
  show(top, el('div', { class: 'inside' }, el('h2', { id: 'room-title' }, q.name), el('p', { class: 'term' }, `Engineers call it ${q.called}.`), goal,
    el('div', { class: 'split' }, lab, el('div', { class: 'talk stack' }, el('h3', {}, "What's going on"), paras(q.what),
      el('div', { class: 'down' }, deeper('One floor down: the maths', paras(q.maths)), deeper('Two floors down: the code', el('p', {}, 'This is the code running on this page.'), el('pre', {}, q.code())), deeper('In the basement: the big models', paras(q.big), cite(q.src), el('p', {}, 'Keep digging: ', el('a', { href: more.url }, more.title), `, ${more.by}.`))))), after));
  let won = done.has(id);
  q.lab(lab, () => { if (won) return; won = true; done.add(id); put('home-quests', [...done].join(' ')); paint(); head(true); document.dispatchEvent(new Event('lights')); });
};
const finale = () => show(bar(), el('div', { class: 'inside finale stack' }, el('h2', { id: 'room-title' }, 'Every light is on'), el('p', {}, "You've chopped up text, aimed a question, rolled down a hill, raised a machine from random dials and waited for one to understand something. Then you taught it your style, judged it, watched it game you, and gave it time to think."), el('p', {}, "Those are the main steps in making a chatbot, at the size of a toy. And nothing you did tells you whether anyone's home. That's what the rest of this page is about."), el('div', { class: 'row' }, btn('Look at the building', () => { room.close(); setTimeout(() => $('top').scrollIntoView(), 60); }, 'go'), btn('Go to the two questions', () => { room.close(); setTimeout(() => $('two').scrollIntoView(), 60); }))));

room.addEventListener('close', () => { running.forEach(r => r.stop()); running = []; room.replaceChildren(); document.documentElement.classList.remove('in-room'); try { if (history.state && history.state.room) history.back(); } catch { } });
window.addEventListener('popstate', () => { if (room.open) room.close(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) running.forEach(r => r.stop()); });
document.querySelectorAll('.q').forEach(b => b.addEventListener('click', e => { e.preventDefault(); enter(b.dataset.q); }));
paint(); if (location.hash.startsWith('#quest-')) enter(location.hash.slice(7));
}
