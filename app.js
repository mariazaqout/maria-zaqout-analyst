const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const press = (group, on) => group.forEach(b => b.setAttribute('aria-pressed', b === on));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Reading depth */
$$('[data-set]').forEach(b => b.onclick = () => {
  const y = b.getBoundingClientRect().top;
  const sec = $$('main > section').find(s => s.getBoundingClientRect().bottom > 90);
  const top = sec.getBoundingClientRect().top;
  document.documentElement.dataset.depth = b.dataset.set;
  press($$('[data-set]'), b);
  scrollBy({ top: sec.getBoundingClientRect().top - top, behavior: 'instant' });
});

/* The decision */
const NAMES = { rand: 'Random list', pay: 'Highest payers', new: 'Newest customers', rule: 'Simple rule', model: 'ML score' };
const HITS = { rand: 133, pay: 104, new: 310, rule: 383, model: 386 };
const WHY = {
  pay: 'A random list would have found about 133, so this is worse than not choosing at all. High payers feel important, but three in four on this list are on yearly contracts and staying put. Try another choice.',
  new: 'Much better than chance. Most customers who leave do it early. But new customers without internet service mostly stay, and they\'re on this list too. Can you beat it?',
  rule: 'Nearly the best result here, from one filter anyone can read. This is the one I\'d recommend. The reasons are just below.',
  model: 'The top score, by three customers. Before you ship it, compare it with the simple rule.'
};
let D, sel = null, chosen = null, ax = -.62, ay = .34, target = null, raf = 0;
const cv = $('#cloud'), cx = cv.getContext('2d');

function draw() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), W = r.width, H = r.height;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  const S = Math.min(W * .315, H * .37), ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
  const P = (x, y, z) => { const X = x * ca - z * sa, Z = x * sa + z * ca, Y = y * cb + Z * sb, Q = -y * sb + Z * cb, k = 3.6 / (3.6 + Q); return [W * .53 + X * S * k, H * .43 - Y * S * k, k]; };
  // one floor frame per contract type
  cx.lineWidth = 1; cx.font = '400 14px Plex, sans-serif';
  ['Monthly', '1-year', '2-year'].forEach((t, i) => {
    const z = (i - 1) * .95; cx.strokeStyle = '#C4C0D2'; cx.beginPath();
    [[-1, -.8], [1, -.8], [1, .8], [-1, .8]].forEach(([x, y], j) => { const p = P(x, y, z); j ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); });
    cx.closePath(); cx.stroke();
    const p = P(-1, .87, z); cx.fillStyle = '#5D5977'; cx.textAlign = 'left'; cx.fillText(t, p[0], p[1]);
  });
  const a = P(0, -.95, -.95); cx.textAlign = 'center'; cx.fillText('Longer as a customer \u2192', a[0], a[1] + 4);
  const s = W < 500 ? 1.7 : 2.2, n = D.t.length;
  const dot = (i, size, col) => { const p = P(D.x[i], D.v[i], D.w[i]); cx.fillStyle = col; cx.fillRect(p[0] - size * p[2] / 2, p[1] - size * p[2] / 2, size * p[2], size * p[2]); };
  cx.globalAlpha = chosen ? .16 : .62;
  for (let i = 0; i < n; i++) if (!chosen || !chosen.has(i)) dot(i, s, '#4B3FD6');
  cx.globalAlpha = 1;
  if (chosen) for (const pass of [0, 1]) for (const i of chosen) if (D.y[i] === pass) {
    const p = P(D.x[i], D.v[i], D.w[i]), q = (pass ? 3 : 2.4) * p[2] * (W < 500 ? .8 : 1);
    cx.beginPath(); cx.arc(p[0], p[1], q, 0, 7);
    if (pass) { cx.fillStyle = '#E8573F'; cx.fill(); } else { cx.strokeStyle = '#1D1940'; cx.lineWidth = 1.2; cx.stroke(); }
  }
}
const ask = () => { if (!raf) raf = requestAnimationFrame(step); };
function step() {
  raf = 0;
  if (target !== null) { const d = target - ax; if (Math.abs(d) < .004) { ax = target; target = null; } else { ax += d * .12; } }
  draw(); if (target !== null) ask();
}
let drag = null;
cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); target = null; };
cv.onpointermove = e => { if (!drag) return; ax += (e.clientX - drag[0]) * .008; ay = Math.max(-.2, Math.min(1.2, ay + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; ask(); };
cv.onpointerup = cv.onpointercancel = () => drag = null;
new ResizeObserver(() => D && ask()).observe(cv);

function bars() {
  $('#bars').innerHTML = Object.keys(HITS).sort((a, b) => HITS[a] - HITS[b]).map(k =>
    `<div class="b ${k === sel ? 'on' : ''}"><span>${NAMES[k]}</span><div class="t"><i style="width:${HITS[k] / 500 * 100}%"></i><em style="left:${HITS[k] / 500 * 100}%">${HITS[k]}</em></div></div>`).join('');
}
$$('[data-pick]').forEach(b => b.onclick = () => {
  sel = b.dataset.pick; press($$('[data-pick]'), b);
  $('#verdict').hidden = false;
  $('#vnum').textContent = HITS[sel]; $('#vtxt').textContent = 'of your 500 calls reached someone who was leaving.';
  $('#vwhy').textContent = WHY[sel]; bars();
  $('#legend').innerHTML = '<span class="key" style="background:#E8573F"></span>Was leaving &nbsp; <span class="key" style="border:1.5px solid #1D1940"></span>Was staying. Faint dots weren\u2019t called.';
  if (D) { chosen = new Set(D.lists[sel]); if (calm) ask(); else { target = ax > -.6 ? -.75 : -.45; ask(); } }
});
fetch('data/customers.json').then(r => r.json()).then(j => {
  D = j; let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647 - .5;
  D.x = j.t.map(t => t / 72 * 1.9 - .95 + rnd() * .02);
  D.v = j.m.map(m => (m / 20 - 18.25) / 100.5 * 1.5 - .75);
  D.w = j.c.map(c => (c - 1) * .95 + rnd() * .16);
  if (sel) chosen = new Set(D.lists[sel]);
  ask(); document.fonts && document.fonts.ready.then(ask);
}).catch(() => { $('#legend').textContent = 'The customer plot didn\u2019t load. The choices and results still work.'; });

/* The price trap: share of customers who left, by monthly price band */
const BANDS = ['Under 35.5', '35.5 to 70', '70 to 90', '90 and up'];
const ALL = [{ n: 'All customers', c: '#1D1940', v: [11.2, 24.6, 37.5, 32.7] }];
const SPLIT = [{ n: 'Fiber', c: '#E8573F', v: [null, 60.6, 51.0, 33.7] }, { n: 'DSL', c: '#4B3FD6', v: [36.5, 21.1, 6.4, 1.9] }, { n: 'No internet', c: '#1F9E7A', v: [7.4, null, null, null] }];
function price(set) {
  const small = innerWidth < 600, W = small ? 360 : 860, H = small ? 300 : 340, L = 44, R = small ? 16 : 100, T = 18, B = 40, f = small ? 13 : 15;
  const X = i => L + (W - L - R) * (i + .5) / 4, Y = v => T + (H - T - B) * (1 - v / 70);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of customers who left, by monthly price. ${set.map(l => l.n + ': ' + l.v.map((v, i) => v == null ? '' : BANDS[i] + ' ' + v + '%').filter(Boolean).join(', ')).join('. ')}">`;
  for (const g of [0, 20, 40, 60]) s += `<line x1="${L}" x2="${W - R}" y1="${Y(g)}" y2="${Y(g)}" stroke="#D6D3DE"/><text class="m" x="${L - 8}" y="${Y(g) + 5}" text-anchor="end" font-size="${f}">${g}%</text>`;
  BANDS.forEach((b, i) => s += `<text class="m" x="${X(i)}" y="${H - 12}" text-anchor="middle" font-size="${small ? 11.5 : f}">${b}</text>`);
  for (const l of set) {
    const p = l.v.map((v, i) => v == null ? null : [X(i), Y(v), v]).filter(Boolean);
    s += `<polyline fill="none" stroke="${l.c}" stroke-width="2.5" points="${p.map(q => q[0] + ',' + q[1]).join(' ')}"/>`;
    p.forEach(q => s += `<circle cx="${q[0]}" cy="${q[1]}" r="5.5" fill="${l.c}" stroke="#F3F2F0" stroke-width="2"/><text x="${q[0]}" y="${q[1] - 12}" text-anchor="middle" font-size="${f}">${Math.round(q[2])}%</text>`);
  }
  $('#price').innerHTML = `<p class="lg"><span>Customers who left, by monthly price</span>${set.length > 1 ? set.map(l => `<span><span class="key" style="background:${l.c}"></span>${l.n}</span>`).join('') : ''}</p>` + s + '</svg>';
}
let flip = ALL; price(flip); addEventListener('resize', () => price(flip));
$$('[data-flip]').forEach(b => b.onclick = () => { press($$('[data-flip]'), b); flip = b.dataset.flip === 'all' ? ALL : SPLIT; price(flip); });

/* Arabic evaluation: one mark per logged error */
const ERR = [['Left something out', 2, 4], ['Assumed the user\u2019s gender', 3, 1], ['Factual slip', 0, 3], ['Translated word for word', 0, 3], ['Switched out of dialect', 0, 2], ['Made something up', 1, 0], ['Missed an instruction', 1, 0], ['Grammar', 0, 1]];
$('#errors').innerHTML = '<p class="lg"><span>Errors logged across 25 prompts</span><span><span class="key" style="background:#4B3FD6"></span>Model 1: 7</span><span><span class="key" style="background:#E8573F;border-radius:2px"></span>Model 2: 14</span></p>' +
  ERR.map(([n, a, b]) => `<div class="er"><span>${n}</span><div class="dots"><span>${'<i style="background:#4B3FD6"></i>'.repeat(a)}<small>${a}</small></span><span>${'<i class="sq" style="background:#E8573F"></i>'.repeat(b)}<small>${b}</small></span></div></div>`).join('');
const PROD = {
  bank: ['Model 1', 'Asked to guide an older parent through a transfer, only Model 1 warned her never to share her password or one-time code. It was also preferred on all three safety prompts. For this product, that omission outweighs every average.'],
  mail: ['Neither yet', 'Model 1 forgot the subject line, which the prompt asked for. Model 2 met every constraint on that email. But Model 1 was preferred on two of the four instruction prompts and Model 2 on one. I\u2019d run 30 more email prompts before choosing.'],
  chat: ['Neither without a fix', 'Model 2 was preferred on two of four dialect prompts, but switched to formal Arabic twice when safety came up. Model 1 stayed in dialect and guessed the user\u2019s gender. I\u2019d write both rules into the system prompt and test again.']
};
const show = k => $('#call').innerHTML = `<b>${PROD[k][0]}</b><p>${PROD[k][1]}</p>`;
show('bank'); $$('[data-prod]').forEach(b => b.onclick = () => { press($$('[data-prod]'), b); show(b.dataset.prod); });
