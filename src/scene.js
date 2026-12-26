import * as T from 'three';
import { result } from './maths.js';

const DAY = '#FFCB3D', RAY = '#17133A', MINT = '#4FE0B0', CORAL = '#FF6B57';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Every material knows two colours: what everyone sees, and what I see */
const mats = [];
const mat = (day, ray = '#352E70', glow = 0) => { const m = new T.MeshLambertMaterial(); m.userData = { d: new T.Color(day), r: new T.Color(ray), g: glow }; mats.push(m); return m; };
const M = {
  slab: mat('#FFF6DD', '#221C55'), floor: mat('#F2D9B4', '#2A2362'), wall: mat('#FFFFFF', '#3A327A'), dark: mat('#2A2358', '#4A4192'),
  red: mat('#F0503C', '#3F3780'), blue: mat('#3E4BD8', '#3F3780'), green: mat('#1E9C7C', '#3F3780'), pink: mat('#FF9FB2', '#3F3780'), wood: mat('#B8743F', '#453C8C'),
  skin: mat('#C98A5E', '#5B51A8'), skin2: mat('#8D5A3B', '#5B51A8'), skin3: mat('#F0C39A', '#5B51A8'), path: mat('#F4B51E', '#2A2362'),
  win: mat('#C5E6F5', '#544AA0'), paper: mat('#FFFFFF', '#CFC8FF', .25),
  good: mat('#3E4BD8', MINT, .75), bad: mat('#F0503C', CORAL, .75), mid: mat('#FF9FB2', '#8D86C9', .2),
};
const DAYCOATS = ['#3E4BD8', '#F0503C', '#1E9C7C', '#FF9FB2', '#FFFFFF', '#2A2358'];
const coat = (kind, i) => { const k = kind + i % 6; return coat[k] ||= mat(DAYCOATS[i % 6], { good: MINT, bad: CORAL, mid: '#8D86C9' }[kind], kind === 'mid' ? .15 : .7); };

const geo = {}, box = (w, h, d) => geo[[w, h, d]] ||= new T.BoxGeometry(w, h, d);
const cyl = (r, h, n = 20, r2 = r) => geo['c' + [r, h, n, r2]] ||= new T.CylinderGeometry(r2, r, h, n);
const bodyG = new T.CapsuleGeometry(.23, .46, 4, 12), headG = new T.SphereGeometry(.2, 16, 12);
function put(parent, g, m, x = 0, y = 0, z = 0, shade = true) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shade; o.receiveShadow = true; parent.add(o); return o; }
const B = (p, w, h, d, m, x, y, z) => put(p, box(w, h, d), m, x, y + h / 2, z);
function person(p, m, x = 0, z = 0, i = 0, sit = 0) {
  const g = new T.Group(); g.position.set(x, sit, z); p.add(g);
  g.body = put(g, bodyG, m, 0, .5, 0); put(g, headG, [M.skin, M.skin2, M.skin3][i % 3], 0, 1.12, 0); return g;
}
function words(text, { size = 90, color = '#fff', bg, font = 700, w, dir } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), f = `${font} ${size}px Gabarito, Onest, sans-serif`;
  x.font = f; c.width = w || Math.ceil(x.measureText(text).width + size * .7); c.height = Math.ceil(size * 1.4);
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, c.width, c.height, size * .35); x.fill(); }
  x.font = f; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; if (dir) x.direction = dir; x.fillText(text, c.width / 2, c.height / 2 + size * .05);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { a: c.width / c.height }; return t;
}
function sign(p, text, h, opts, x, y, z, ry = 0) { const t = words(text, opts), o = new T.Mesh(new T.PlaneGeometry(h * t.userData.a, h), new T.MeshBasicMaterial({ map: t, transparent: true })); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
const tagTex = {};
function tag(p, h = .72) { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 9; s.h = h; s.layers.set(2); p.add(s); return s; }
function setTag(s, text, good) { const t = tagTex[text] ||= words(text, { size: 72, color: '#17133A', bg: good === null ? '#CFC8FF' : good ? MINT : CORAL }); s.material.map = t; s.material.needsUpdate = true; s.scale.set(s.h * t.userData.a, s.h, 1); }
const money = v => (v < 0 ? '\u2212$' : '+$') + Math.abs(v).toFixed(2);

const scene = new T.Scene();
const STEP = 33 / Math.SQRT2, stops = [], look = [1.4, 3.6, 2.2, 1.2, 2.2, 2];
for (let i = 0; i < 6; i++) {
  const g = new T.Group(); g.position.set(i * STEP, 0, i * STEP); scene.add(g); stops.push(g);
  B(g, 10.4, .5, 10.4, M.slab, 0, -.5, 0);
  if (i < 5) for (let k = 0; k < 9; k++) { const s = B(scene, .9, .08, .5, M.path, i * STEP + 6.1 + k * .92, -.52, i * STEP + 6.1 + k * .92); s.rotation.y = -Math.PI / 4; s.castShadow = false; }
}
const tick = [];

/* Move along points; `at` is where the person stops for a moment */
function walk(points, at, hold = .22) {
  const seg = []; let len = 0; for (let i = 1; i < points.length; i++) { const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); seg.push(d); len += d; }
  const stop = seg.slice(0, at).reduce((a, b) => a + b, 0) / len;
  return u => {
    let v = u * (1 + hold), paused = false; if (v > stop) { if (v < stop + hold) { v = stop; paused = true; } else v -= hold; }
    let s = v * len, i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++];
    const f = Math.min(1, s / seg[i]), a = points[i], b = points[i + 1];
    const since = (u * (1 + hold) - stop);
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, ry: Math.atan2(b[0] - a[0], b[1] - a[1]), paused, since };
  };
}

/* 1. The café */
let plan = 'now', setPlan;
{
  const g = stops[0];
  B(g, 8.6, .12, 6.4, M.floor, -.5, 0, -1.2); B(g, 8.6, 3.4, .22, M.wall, -.5, 0, -4.4); B(g, .22, 3.4, 6.4, M.wall, -4.8, 0, -1.2);
  B(g, .1, 1.5, 2.6, M.win, -4.66, 1, -.6); sign(g, 'CAF\u00C9', 1.35, { size: 150, color: '#fff', bg: '#F0503C', font: 800 }, -.5, 4.2, -4.4);
  for (let i = 0; i < 8; i++) { const s = B(g, 1.02, .1, 1.25, i % 2 ? M.red : M.wall, -4.1 + i * 1.02, 3.1, -3.75); s.rotation.x = .28; }
  B(g, 4.6, 1.05, .8, M.blue, .7, 0, -2.3); B(g, 4.8, .1, 1, M.wood, .7, 1.05, -2.3); B(g, 1.1, .75, .55, M.dark, -.7, 1.15, -2.35); B(g, .4, .32, .4, M.red, 1.3, 1.15, -2.2);
  for (let i = 0; i < 5; i++) put(g, cyl(.09, .18, 12, .11), M.paper, 1.9 + i * .24, 1.24, -2.35);
  person(g, M.dark, .2, -3.3, 1); const extra = person(g, M.dark, 1.7, -3.3, 2);
  [[-3.4, -.9], [-3.3, 1.1], [-1.5, 1.2]].forEach(([x, z], i) => {
    put(g, cyl(.55, .08), M.wood, x, .86, z); put(g, cyl(.07, .8, 8), M.dark, x, .45, z); put(g, cyl(.09, .16, 12), M.paper, x + .15, .98, z);
    person(g, coat('good', i * 2), x - .72, z, i, .12); person(g, coat('good', i * 2 + 1), x + .72, z, i + 1, .12);
  });
  [[-4.4, 3.7], [4.5, -4.4]].forEach(([x, z]) => { put(g, cyl(.3, .6, 14, .38), M.red, x, .3, z); put(g, new T.IcosahedronGeometry(.62, 1), M.green, x, 1.05, z); });
  const pathIn = walk([[.7, 7.6], [.7, -1.35], [1.75, -1.35], [1.75, 7.6]], 1), pathOut = walk([[-.4, 7.6], [-.4, 2.9], [-1.1, 3.6], [-1.1, 7.6]], 1, .3), pathApp = walk([[3.6, 7.8], [3.6, -.9], [4.6, -.9], [4.6, 7.8]], 1);
  const inn = [], app = [], out = [];
  for (let i = 0; i < 7; i++) { const p = person(g, coat('good', i), 0, 0, i); p.tag = tag(g); inn.push(p); }
  for (let i = 0; i < 6; i++) {
    const p = new T.Group(); g.add(p); p.coats = [coat('bad', i), coat('good', i)]; p.tag = tag(g);
    p.box = B(p, .52, .5, .5, p.coats[0], 0, .72, -.5); B(p, .3, .22, 1.1, M.dark, 0, .3, 0); B(p, .12, .6, .12, M.dark, 0, .4, .5);
    for (const z of [-.5, .52]) { const w = put(p, cyl(.23, .12, 16), M.dark, 0, .23, z); w.rotation.z = Math.PI / 2; }
    p.body = put(p, bodyG, p.coats[0], 0, 1, .02); put(p, headG, M.red, 0, 1.62, .04); app.push(p);
  }
  for (let i = 0; i < 2; i++) { const p = person(g, coat('mid', i * 3), 0, 0, i + 1); p.tag = tag(g, .6); setTag(p.tag, 'Gave up', null); out.push(p); }
  const COUNT = { now: [4, 6, 2], price: [4, 5, 2], hire: [7, 6, 0], fix: [6, 3, 0] };
  setPlan = id => {
    plan = id; const e = result(id).each; extra.visible = id === 'hire';
    inn.forEach((p, i) => setTag(p.tag, money(i % 2 ? e.dine : e.take), true));
    app.forEach(p => { setTag(p.tag, money(e.app), e.app > 0); p.box.material = p.body.material = p.coats[e.app > 0 ? 1 : 0]; });
  };
  setPlan('now');
  const run = (list, n, path, t, speed, bob) => list.forEach((p, i) => {
    p.visible = i < n; p.tag.visible = false; if (!p.visible) return;
    const s = path((t * speed + i / n) % 1); p.position.set(s.x, s.paused ? 0 : Math.abs(Math.sin(t * 9 + i)) * bob, s.z); p.rotation.y = s.ry;
    if (s.since > 0 && s.since < .42) { const f = s.since / .42; p.tag.visible = true; p.tag.position.set(s.x, 2.1 + f * 1.1, s.z); p.tag.material.opacity = Math.min(1, (1 - f) * 3); }
  });
  tick.push([0, t => { const c = COUNT[plan]; run(inn, c[0], pathIn, t, .05, .07); run(app, c[1], pathApp, t, .062, 0); run(out, c[2], pathOut, t, .055, .07); }]);
}

/* 2. The phone company: one window per call */
let setCalls;
{
  const g = stops[1], W = 5, H = 9.6, HIT = { pay: 104, new: 310, rule: 383, model: 386 };
  B(g, W, H, W, M.blue, 0, 0, 0); B(g, W + .5, .35, W + .5, M.wall, 0, H, 0); put(g, cyl(.08, 2.2, 8), M.wall, 0, H + 1.4, 0); put(g, new T.SphereGeometry(.26), M.red, 0, H + 2.6, 0);
  B(g, 1.5, 1.6, .5, M.wall, 0, 0, W / 2 + .1); B(g, 2.2, .16, 1.2, M.red, 0, 1.6, W / 2 + .4);
  for (const [x, z] of [[-3.9, 3.9], [3.9, -3.9], [4, 1]]) { put(g, cyl(.1, .8, 8), M.wood, x, .4, z); put(g, new T.IcosahedronGeometry(.75, 1), M.green, x, 1.35, z); }
  const n = 500, make = l => { const q = new T.InstancedMesh(new T.BoxGeometry(.34, .22, .34), l === 1 ? mat('#FFE9A8', '#544AA0', .2) : new T.MeshBasicMaterial(), n); q.layers.set(l); g.add(q); return q; }, d = make(1), r = make(2), m4 = new T.Matrix4();
  for (let i = 0; i < n; i++) { const f = i % 2, c = (i >> 1) % 10, row = Math.floor((i >> 1) / 10), a = -W / 2 + .4 + c * (W - .8) / 9, y = 2.1 + row * .295; m4.makeTranslation(f ? W / 2 - .13 : a, y, f ? a : W / 2 - .13); d.setMatrixAt(i, m4); r.setMatrixAt(i, m4); }
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, order = [...Array(n).keys()].map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  const good = new T.Color(MINT), bad = new T.Color(CORAL).multiplyScalar(.8);
  setCalls = k => { order.forEach((i, j) => r.setColorAt(i, j < HIT[k] ? good : bad)); r.instanceColor.needsUpdate = true; };
  setCalls('pay'); [[-3, 4.2], [1.9, 4.4], [4.2, 3.2]].forEach(([x, z], i) => person(g, coat('mid', i), x, z, i));
}

/* 3. Two AI models with the same score and different mistakes */
{
  const g = stops[2];
  const bot = (x, z, col, score, errs, name) => {
    const b = new T.Group(); b.position.set(x, 0, z); g.add(b); put(b, cyl(1.35, .5, 32), M.wall, 0, .25, 0); B(b, 1.5, 1.35, 1.1, col, 0, .55, 0); B(b, .5, .25, .5, M.dark, 0, 1.9, 0);
    const h = new T.Group(); h.position.y = 2.1; b.add(h); B(h, 1.9, 1.35, 1.35, col, 0, 0, 0); B(h, 1.5, .8, .08, M.dark, 0, .28, .68);
    for (const e of [-.36, .36]) put(h, cyl(.15, .1, 16), M.paper, e, .7, .74).rotation.x = Math.PI / 2; B(h, .55, .09, .06, M.paper, 0, .42, .73);
    put(h, cyl(.05, .5, 8), M.dark, 0, 1.6, 0); put(h, new T.SphereGeometry(.15), M.red, 0, 1.9, 0); for (const e of [-1.03, 1.03]) B(h, .2, .55, .5, M.dark, e, .4, 0);
    const s = new T.Sprite(new T.SpriteMaterial({ map: words(score, { size: 110, color: '#fff', bg: '#2A2358' }), depthTest: false })); s.scale.set(1.15 * s.material.map.userData.a, 1.15, 1); s.position.set(x, 5.4, z); s.layers.set(1); s.renderOrder = 8; g.add(s);
    for (let i = 0; i < errs; i++) { const q = B(g, .78, .3, .78, M.bad, x + 2, .02 + i * .33, z - 1.5); q.rotation.y = Math.sin(i * 7) * .13; q.layers.set(2); }
    const c = tag(g, .85); setTag(c, errs + ' points lost', false); c.position.set(x + 2, errs * .33 + .75, z - 1.5);
    tick.push([2, t => { h.rotation.y = Math.sin(t * .9 + x) * .28 + .35; h.position.y = 2.1 + Math.sin(t * 1.7 + z) * .05; }]);
  };
  bot(-3, 1.7, M.pink, '4.9 / 5', 11); bot(1.5, -2.6, M.green, '4.8 / 5', 22);
  [[-.6, 3.7], [.6, 3.1], [3.1, .6], [3.9, -.2], [2.2, 2.5]].forEach(([x, z], i) => { person(g, coat('mid', i), x, z, i).rotation.y = Math.PI; });
}

/* 4. The office that forgets */
let withMemory = false, setMemory;
{
  const g = stops[3], desks = [[-3.3, -3.2], [0, -3.7], [3.2, -3], [-3.6, .4], [3.4, .8], [-2.4, 3.6]];
  B(g, 9.6, .1, 9.6, M.floor, 0, 0, 0); B(g, 9.6, 2.4, .2, M.wall, 0, 0, -4.8); B(g, .2, 2.4, 9.6, M.wall, -4.8, 0, 0); for (let i = 0; i < 3; i++) B(g, 1.9, 1.1, .08, M.win, -3 + i * 3, .8, -4.68);
  desks.forEach(([x, z], i) => { B(g, 1.5, .09, .8, M.wood, x, .75, z); for (const e of [-.65, .65]) B(g, .08, .75, .7, M.dark, x + e, 0, z); B(g, .7, .45, .06, M.dark, x, .92, z - .1); person(g, coat('mid', i), x, z - .75, i); });
  const who = person(g, coat('good', 1), 0, 0, 2), pack = B(who, .6, .42, .45, M.wood, 0, .5, .42);
  const line = (m) => { const o = put(g, box(.09, .09, 1), m, 0, 0, 0, false); o.layers.set(2); return o; }, a = desks.map(() => line(M.bad)), b = desks.map(() => line(M.good));
  const core = put(g, new T.IcosahedronGeometry(.75, 0), M.good, 0, 3.4, 0); core.layers.set(2);
  const link = (o, p, q, s = 1) => { const v = new T.Vector3().subVectors(q, p); o.position.copy(p).addScaledVector(v, .5); o.lookAt(g.localToWorld(q.clone())); o.scale.set(s, s, v.length()); };
  setMemory = v => { withMemory = v; core.visible = v; b.forEach(o => o.visible = v); }; setMemory(false);
  const P = new T.Vector3(), Q = new T.Vector3(), C = new T.Vector3(0, 3.4, 0), lost = tag(g, .8); setTag(lost, 'Took the reasons with them', false); const kept = tag(g, .8); setTag(kept, 'The reasons stay', true); kept.position.set(0, 4.8, 0);
  tick.push([3, t => {
    const u = (t * .085) % 1, f = Math.max(0, Math.min(1, (u - .3) / .5)); who.position.set(f * 5.6, u > .3 && f < 1 ? Math.abs(Math.sin(t * 9)) * .07 : 0, f * 5.6); who.rotation.y = Math.PI / 4; who.visible = u < .93; pack.visible = u > .22;
    P.set(who.position.x, 1.2, who.position.z);
    a.forEach((o, i) => { const reach = .12 + i * .1; o.visible = !withMemory && f < reach && who.visible; if (o.visible) { Q.set(desks[i][0], 1.1, desks[i][1]); link(o, P, Q, 1 - f / reach * .6); } });
    if (withMemory) b.forEach((o, i) => { Q.set(desks[i][0], 1.1, desks[i][1]); link(o, C, Q); }); core.rotation.y = t * .6;
    lost.visible = !withMemory && f > .55 && who.visible; lost.position.set(1.4, 3.3, 1.4); kept.visible = withMemory;
  }]);
}

/* 5. The review office */
let setReview, after = false;
{
  const g = stops[4]; B(g, 7.4, .5, 4.4, M.wall, -.8, 0, -2.6); B(g, 6.4, 3.1, 3.2, M.pink, -.8, .5, -2.9); B(g, 7.2, .4, 4.2, M.wall, -.8, 3.6, -2.6); for (let i = 0; i < 5; i++) put(g, cyl(.2, 3.1, 16), M.wall, -3.9 + i * 1.55, 2.05, -.85);
  const tri = new T.Shape([new T.Vector2(-3.6, 0), new T.Vector2(3.6, 0), new T.Vector2(0, 1.5)]); put(g, new T.ExtrudeGeometry(tri, { depth: 4.1, bevelEnabled: false }), M.red, -.8, 4, -4.65);
  const sheets = []; for (let i = 0; i < 100; i++) { const s = B(g, 1.25, .035, .9, M.paper, 3.5, i * .05, 1.6); s.position.x += ((Math.sin(i * 78.2) * 1375.5) % 1) * .07; s.rotation.y = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * .22; if (i >= 60) { const x = B(g, 1.25, .035, .9, M.bad, 3.5, i * .05, 1.6); x.rotation.y = s.rotation.y; x.layers.set(2); s.layers.set(1); sheets.push(x, s); } }
  const dG = mat('#FF9FB2', MINT, .75), dB = mat('#FF9FB2', CORAL, .75), days = []; for (let i = 0; i < 14; i++) { const s = B(g, .72, .22, .72, i < 3 ? dG : dB, -4.1 + (i % 7) * .92, .02, 2.5 + Math.floor(i / 7) * .95); days.push(s); }
  const t1 = tag(g, .75), t2 = tag(g, .75); person(g, M.dark, 3.5, 2.9, 1); person(g, coat('mid', 0), 1.7, .9, 2); let k = 0;
  setReview = v => { after = v; setTag(t1, v ? '40% less review time' : 'Review time', v ? true : null); setTag(t2, v ? '3 days to get started' : '2 weeks to get started', v); };
  setReview(false); t2.position.set(-1.3, 1.25, 3);
  tick.push([4, () => { k += ((after ? 1 : 0) - k) * (calm ? 1 : .07); sheets.forEach((s, i) => { s.scale.setScalar(Math.max(.001, 1 - k)); }); days.forEach((d, i) => { if (i > 2) d.scale.setScalar(Math.max(.001, Math.min(1, (1 - k) * 2.4 - (i - 3) * .12))); }); t1.position.set(3.5, 5.7 - k * 2, 1.6); }]);
}

/* 6. The empty plot */
{
  const g = stops[5]; for (const x of [-1.6, 1.6]) B(g, .2, 2.6, .2, M.wood, x, 0, 2.4); B(g, 4.6, 1.7, .16, M.dark, 0, 1.9, 2.4); sign(g, 'Your company', .85, { size: 130, color: '#FFCB3D', font: 800 }, 0, 2.75, 2.5);
  for (let i = 0; i < 9; i++) put(g, new T.IcosahedronGeometry(.16 + i % 3 * .07, 0), i % 2 ? M.green : M.path, Math.sin(i * 5) * 4, .1, Math.cos(i * 3.3) * 3 - .8);
  const l = new T.LineBasicMaterial({ color: MINT }), w = (a, b, c, x, y, z) => { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(a, b, c)), l); e.position.set(x, y + b / 2, z); e.layers.set(2); g.add(e); return e; };
  const up = [w(6, 3, 4, 0, 0, -1.6), w(6, 2.4, 4, 0, 3, -1.6), w(3.4, 1.6, 2.6, 0, 5.4, -1.6), w(1.2, 2, .1, 0, 0, .4)]; for (let i = 0; i < 8; i++) { const b = B(g, .8, .9, .08, M.good, -2.3 + (i % 4) * 1.53, i < 4 ? 1.6 : 3.7, .42); b.layers.set(2); if (i === 1 || i === 2) b.position.y = 2.6; }
  tick.push([5, t => up.forEach((o, i) => o.material.opacity = 1)]);
}

/* Light */
const sun = new T.DirectionalLight('#fff', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -11, near: 1, far: 60 }); sun.shadow.normalBias = .04; sun.shadow.radius = 4;
const sky = new T.HemisphereLight('#fff', '#F2C76B', 1.7); scene.add(sun, sun.target, sky);
const bgD = new T.Color(DAY), bgR = new T.Color(RAY), skyG = new T.Color('#F2C76B');
function dress(ray) {
  for (const m of mats) { m.color.copy(ray ? m.userData.r : m.userData.d); m.emissive.copy(m.color).multiplyScalar(ray ? m.userData.g : 0); }
  scene.background = ray ? bgR : bgD; sun.intensity = ray ? 1.5 : 2.5; sky.intensity = ray ? 1.5 : 1.7; sky.groundColor.copy(ray ? bgR : skyG);
  cam.layers.set(0); cam.layers.enable(ray ? 2 : 1);
}

const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200), DIR = new T.Vector3(1, .92, 1).normalize();
const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new T.Scene();
const mix = new T.ShaderMaterial({
  uniforms: { a: { value: null }, b: { value: null }, c: { value: new T.Vector2() }, r: { value: 0 }, res: { value: new T.Vector2() }, ring: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D a,b;uniform vec2 c,res;uniform float r,ring;varying vec2 v;
  void main(){float d=distance(v*res,c),e=1.2;vec4 o=mix(texture2D(b,v),texture2D(a,v),smoothstep(r-e,r+e,d));
  float k=ring*(1.-smoothstep(1.5,3.,abs(d-r-2.)));o.rgb=mix(o.rgb,vec3(1.),k);gl_FragColor=vec4(o.rgb,1.);
  #include <colorspace_fragment>
  }`, depthTest: false, depthWrite: false });
quadScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mix));

export function start(canvas, { onStop }) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  let W = 1, H = 1, wide = true, dpr = 1, rtA, rtB, pos = 0, goal = 0, view = 0, wipe = null, lens = 0, lensGoal = 0, ptr = new T.Vector2(), at = new T.Vector2(), stopNow = -1, time = 3, last = 0, on = true;
  function size() {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; wide = innerWidth > 860; dpr = Math.min(devicePixelRatio || 1, wide ? 1.6 : 2);
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); rtA?.dispose(); rtB?.dispose();
    const o = { samples: 4, type: T.HalfFloatType }; rtA = new T.WebGLRenderTarget(W * dpr, H * dpr, o); rtB = new T.WebGLRenderTarget(W * dpr, H * dpr, o);
    const asp = W / H, cx = wide ? .71 : .5, h = Math.max(wide ? 16.8 : 15, 7.6 / ((1 - cx) * asp)); 
    cam.left = -h * asp * cx; cam.right = h * asp * (1 - cx); cam.top = h * .5; cam.bottom = -h * .5; cam.updateProjectionMatrix();
    mix.uniforms.res.value.set(W, H);
  }
  function frame(now) {
    if (on) requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!calm) time += dt;
    pos += (goal - pos) * (calm ? 1 : Math.min(1, dt * 9)); if (Math.abs(goal - pos) < .0005) pos = goal; draw(dt);
  }
  function draw(dt = .016) {
    const i = Math.round(pos), y = T.MathUtils.lerp(look[Math.floor(pos)], look[Math.min(5, Math.floor(pos) + 1)], pos % 1), p = pos * STEP, lift = wide ? 0 : .7;
    if (i !== stopNow) { stopNow = i; onStop?.(i); }
    stops.forEach((s, k) => s.visible = Math.abs(k - pos) < 1.35); tick.forEach(([k, f]) => stops[k].visible && f(time));
    sun.target.position.set(p, 0, p); sun.position.set(p + 9, 20, p + 1); cam.position.set(p, y + lift, p).addScaledVector(DIR, 60); cam.lookAt(p, y + lift, p);
    lens += (lensGoal - lens) * Math.min(1, dt * 12); at.lerp(ptr, Math.min(1, dt * 18));
    let r = lens * Math.min(W, H) * .17, ring = lens, inv = view, c = at;
    if (wipe) { wipe.t += dt / .75; const e = 1 - (1 - Math.min(1, wipe.t)) ** 3; r = e * Math.hypot(W, H) * 1.02; ring = 1; inv = wipe.from; c = wipe.c; if (wipe.t >= 1) wipe = null; if (!wipe) { r = 0; inv = view; } }
    if (r < 2) { dress(inv === 1); gl.setRenderTarget(null); gl.render(scene, cam); return; }
    dress(inv === 1); gl.setRenderTarget(rtA); gl.render(scene, cam); dress(inv === 0); gl.setRenderTarget(rtB); gl.render(scene, cam); gl.setRenderTarget(null);
    const u = mix.uniforms; u.a.value = rtA.texture; u.b.value = rtB.texture; u.c.value.set(c.x, H - c.y); u.r.value = r; u.ring.value = Math.min(1, ring); gl.render(quadScene, quadCam);
  }
  size(); addEventListener('resize', size);
  const api = {
    goto: v => goal = v, jump: v => { goal = pos = v; },
    view(v, x, y) { if (v === view) return; if (!calm) wipe = { t: 0, from: view, c: new T.Vector2(x ?? W * (wide ? .71 : .5), y ?? H * .5) }; view = v; },
    lens(x, y, show) { if (show && lens < .05) at.set(x, y); ptr.set(x, y); lensGoal = show ? 1 : 0; },
    run(v) { if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } on = v; },
    still(t, d = 1) { time = t; pos = goal; wipe = null; lens = lensGoal; at.copy(ptr); draw(d); }, plan: setPlan, calls: setCalls, memory: setMemory, review: setReview
  };
  requestAnimationFrame(frame); return api;
}
