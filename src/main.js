import { start } from './scene.js';
import { result } from './maths.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const canvas = $('#world'), secs = $$('.stop'), sw = $$('[data-view]').filter(b => b.tagName === 'BUTTON'); let world, stop = 0;

const usd = v => '$' + Math.abs(v);
const PLAN = {
  now: ['Nothing changes', 'Every app order loses 70 cents, and those orders keep the barista too busy for the customers who do make money.'],
  price: ['Raise all prices 10%', 'Better, but some regulars leave and app orders still lose money. The profitable customers are paying for the unprofitable ones.'],
  hire: ['Hire a barista', 'The queue is gone and the café is busier than ever. The new wage eats almost all of the gain.'],
  fix: ['Charge app customers the real cost', 'At $11 with no discount, half the app orders disappear and that\u2019s the point. The barista has time again, people stop giving up in the queue, and the café makes money with 20 fewer orders a day.']
};
const CALLS = { pay: [104, 'A random list would reach about 133. The best payers are mostly on yearly contracts and happy to stay.'], new: [310, 'People who leave tend to leave early, so this is a big step up. It still includes new customers who are likely to stay.'], rule: [383, 'Monthly contract, fiber internet, no tech support. One filter that anyone in the call centre can read. I\u2019d choose this one.'], model: [386, 'Three better than the simple rule. For that, someone has to run, monitor and explain a model. I wouldn\u2019t.'] };
const head = (i, t) => $('h2.mine', secs[i]).textContent = t;
const act = {
  plan(k) { const r = result(k); head(0, k === 'fix' ? 'Fewer orders, and it finally makes money' : 'Its busiest orders are the ones losing money'); $('#cash').textContent = (r.total < 0 ? 'Loses ' : 'Makes ') + usd(r.total) + ' a day'; $('#cash').dataset.good = r.total > 0; $('#orders').textContent = r.orders + ' orders a day'; $('#planwhy').textContent = PLAN[k][1]; world?.plan(k); },
  calls(k) { head(1, k === 'pay' ? 'Most of those calls go to people who were staying' : 'Same 500 calls, a much better list'); $('#hit').textContent = CALLS[k][0] + ' of 500 were leaving'; $('#hit').dataset.good = CALLS[k][0] > 300; $('#hitwhy').textContent = CALLS[k][1]; world?.calls(k); },
  memory(k) { head(3, k === 'on' ? 'They can leave. The reasons stay.' : 'They\u2019re taking the reasons with them'); $('#memwhy').textContent = k === 'on' ? 'Admyrix links each decision to its owner, its date and its source. The person can leave. The answer to "why did we do it this way?" can\u2019t.' : 'Every line is a decision that only this person can explain. Watch what happens when they go.'; world?.memory(k === 'on'); },
  review(k) { head(4, k === 'on' ? 'Same people, a lighter load' : 'The work was the problem, not the people'); $('#revwhy').textContent = k === 'on' ? 'I mapped how the process really ran, then redesigned it. One shared standard for requirements got new team members started sooner.' : 'One stack of manual reviews, and two weeks before a new team member is useful.'; world?.review(k === 'on'); }
};
$$('[data-act]').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); act[g.dataset.act](b.value); }));
Object.entries({ plan: 'now', calls: 'pay', memory: 'off', review: 'off' }).forEach(([k, v]) => act[k](v));

function setView(v, x, y) {
  world?.view(v === 'mine' ? 1 : 0, x, y); sw.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v)); world?.lens(0, 0, false);
  const flip = () => { root.dataset.view = v; $('meta[name=theme-color]').content = v === 'mine' ? '#17133A' : '#FFCB3D'; }; world ? setTimeout(flip, 170) : flip();
}
sw.forEach(b => b.onclick = () => setView(b.dataset.view));

/* Scrolling walks the camera down the street */
function follow() {
  const mid = innerWidth > 860 ? innerHeight * .5 : innerHeight * .72; let p = 0;
  secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= mid) { const f = (mid - r.top) / r.height, t = Math.max(0, Math.min(1, (f - .8) / .2)), b = Math.max(0, Math.min(1, f / .2)); const e = x => x * x * (3 - 2 * x); p = i - .5 + .5 * e(b) + .5 * e(t); if (i === 0) p = Math.max(0, .5 * e(t)); if (i === secs.length - 1) p = i - .5 + .5 * e(b); } });
  world?.goto(p); const c = canvas.getBoundingClientRect(); world?.run(c.bottom > 0 && !document.hidden);
}
addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow); document.addEventListener('visibilitychange', follow);

const go = () => {
  try { world = start(canvas, { onStop: i => stop = i }); } catch (e) { root.classList.add('flat'); return; }
  window.__world = world; follow();
  if (matchMedia('(hover: hover) and (min-width: 861px)').matches) {
    addEventListener('pointermove', e => { const over = e.clientX > innerWidth * .43 && !e.target.closest('.panel > *, .switch, header, #proof, footer'); const c = canvas.getBoundingClientRect(); world.lens(e.clientX - c.left, e.clientY - c.top, over && e.clientY < c.bottom); });
    document.addEventListener('pointerleave', () => world.lens(0, 0, false));
  }
  $('.street').addEventListener('click', e => { if (e.target.closest('button,a,details,.panel > *')) return; const c = canvas.getBoundingClientRect(); if (innerWidth > 860 ? e.clientX > innerWidth * .43 : e.target === canvas) setView(root.dataset.view === 'mine' ? 'all' : 'mine', e.clientX - c.left, e.clientY - c.top); });
};
Promise.race([document.fonts.load('700 40px Gabarito'), new Promise(r => setTimeout(r, 1500))]).then(go, go);
