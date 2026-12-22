// Kinematics figures. The first one is also the chapter's cover picture.
import { C, clamp, deg } from './kit.js';
const G = 9.8, f1 = x => x.toFixed(1), f2 = x => x.toFixed(2);

// 1. A projectile launched from a ledge. Drag the tip of v0 to aim.
const launch = P => { const vx = P.v * Math.cos(P.th * deg), vy = P.v * Math.sin(P.th * deg), tf = (vy + Math.sqrt(vy * vy + 2 * G * P.h)) / G; return { vx, vy, tf, R: vx * tf, H: P.h + Math.max(vy, 0) ** 2 / (2 * G) }; };
const KV = 2.6; // px per m/s for velocity arrows
const projectile = {
  title: 'A projectile launched from a ledge',
  w: 560, h: 350, still: 1,
  controls: [
    { k: 'v', label: 'Launch speed $v_0$', min: 5, max: 30, step: 0.5, v: 16, unit: 'm/s' },
    { k: 'th', label: 'Angle $\\theta$', min: 5, max: 85, step: 1, v: 40, unit: '°' },
    { k: 'h', label: 'Ledge height $h$', min: 0, max: 30, step: 0.5, v: 8, unit: 'm' },
  ],
  T: P => launch(P).tf,
  view(P) {
    // Fit the whole flight in the box at any setting: same scale both ways, so the shape is true.
    const L = launch(P), gy = 272, x0 = 64, k = Math.min((560 - x0 - Math.max(40,L.vx*KV+10)) / Math.max(L.R, 1), (gy - Math.max(42,L.vy*KV+26)) / Math.max(L.H, 1));
    return { L, k, gy, x0, X: x => x0 + x * k, Y: y => gy - y * k };
  },
  draw(g, P, S, t) {
    const { L, k, gy, x0, X, Y } = this.view(P);
    g.ground(16, 548, gy);
    if (P.h > 0) g.rect(x0 - 26, Y(P.h), 26, P.h * k, { fill: C.fill });
    g.plot(u => P.h + L.vy * u - G * u * u / 2, 0, L.tf, (u, y) => [X(L.vx * u), Y(y)], { c: C.faint, w: 1.2, dash: [4, 4] });
    // equal-time ticks: horizontal spacing is even, vertical is not
    for (let i = 1; i < 6; i++) { const u = L.tf * i / 6; g.dot(X(L.vx * u), Y(P.h + L.vy * u - G * u * u / 2), 1.6, C.dim); }
    const ex = X(0) + L.vx * KV, ey = Y(P.h) - L.vy * KV;
    // Reserve the launch annotations while the projectile is near the ledge.
    const clear = L.vx*t*k > 90 || Math.abs(Y(P.h)-Y(P.h+L.vy*t-G*t*t/2))>100;
    g.angle(X(0), Y(P.h), 24, 0, P.th * deg, P.th>=40 && (t<.01||clear)?'\\theta':'', { gap: 20 });
    g.line(X(0), Y(P.h), X(0) + 34, Y(P.h), { c: C.dim, w: 1, dash: [3, 3] });
    g.arrow(X(0), Y(P.h), ex, ey, { c: C.soft, w: 1.2 });
    g.tex('v_0', X(0)-12, Y(P.h)-22, {align:'r'});
    const x = L.vx * t, y = P.h + L.vy * t - G * t * t / 2, vy = L.vy - G * t;
    const bx = X(x), by = Y(Math.max(y, 0));
    // the ball's own arrows only once it has left the launch point, so they never pile up on v0
    if (Math.hypot(bx - X(0), by - Y(P.h)) > 44) {
      const kv=Math.min(KV,(310-by)/Math.max(.1,-vy),(by-12)/Math.max(.1,vy));
      g.arrow(bx, by, bx + L.vx * kv, by - vy * kv, { w: 1.5 });
      g.arrow(bx, by, bx, by + 26, { c: C.red, w: 1.5, head: 8 });
      if(bx>ex+36 || by>Y(P.h)+16 || by<ey-43)
        g.tex('g', bx - 15, by + 17, { c: C.red, size: 14, align:'r' });
    }
    g.circle(bx, by, 5.5, { fill: C.ink, c: 'none' });
    g.dim(X(0), gy + 56, X(L.R), gy + 56, `R = ${f1(L.R)}\\text{ m}`);
    if (P.h > 0) g.dim(x0 - 40, Y(P.h), x0 - 40, gy, 'h', { dx: -10 });
    g.handle('v0', ex, ey);
  },
  drag(id, x, y, P) {
    const { X, Y } = this.view(P), dx = x - X(0), dy = Y(P.h) - y;
    P.v = Math.round(clamp(Math.hypot(dx, dy) / KV, 5, 30) * 2) / 2;
    P.th = Math.round(clamp(Math.atan2(dy, dx) / deg, 5, 85));
  },
  note: P => { const L = launch(P); return `In the air for $${f2(L.tf)}$ s, highest point $${f1(L.H)}$ m above the ground. The horizontal speed stays $${f1(L.vx)}$ m/s the whole way.`; },
};

// 2. Thrown straight up: y(t), v(t), a(t) side by side, with the ball moving on the left.
const graphs = {
  title: 'Height, velocity and acceleration of a ball thrown up',
  w: 560, h: 360, still: 0.9,
  controls: [{ k: 'v', label: 'Launch speed $v_0$', min: 4, max: 25, step: 0.5, v: 14, unit: 'm/s' }],
  T: P => 2 * P.v / G,
  draw(g, P, S, t) {
    const tf = 2 * P.v / G, H = P.v * P.v / (2 * G), top = P.v / G;
    // the ball on its vertical track
    const ty = 330, th = 290, by = ty - (P.v * t - G * t * t / 2) / H * (th - 30);
    g.ground(26, 86, ty);
    g.line(56, ty, 56, ty - th + 30, { c: C.faint, w: 1, dash: [2, 4] });
    g.arrow(56 + 16, by, 56 + 16, by - (P.v - G * t) / P.v * 40, { w: 1.4 });
    g.circle(56, by, 6, { fill: C.ink, c: 'none' });
    // three stacked graphs sharing the time axis
    const ox = 150, W = 380, X = u => ox + u / tf * W, rows = [
      { y: 'y', mid: 92, f: u => P.v * u - G * u * u / 2, s: 70 / H, lo: 0 },
      { y: 'v', mid: 196, f: u => P.v - G * u, s: 40 / P.v, lo: 1 },
      { y: 'a', mid: 300, f: () => -G, s: 30 / G, lo: 1 },
    ];
    rows.forEach((r, i) => {
      const oy = r.lo ? r.mid : r.mid + 34;
      g.axes(ox, oy, W + 14, r.lo ? 50 : 84, { neg: r.lo ? 50 : 0, y: r.y, x: i === 2 ? 't' : '' });
      g.plot(r.f, 0, tf, (u, v) => [X(u), oy - v * r.s], { w: 1.6 });
      const v = r.f(t);
      g.dot(X(t), oy - v * r.s, 3.5, C.ink);
      if (i === 1) { g.dot(X(top), oy, 4, C.red); g.tex('v = 0', X(top) + 6, oy - 14, { c: C.red, size: 13, align: 'l' }); }
      if (i === 2) g.tex('-g', ox - 10, oy + G * r.s, { align: 'r', size: 13 });
    });
    g.line(X(top), 40, X(top), 340, { c: C.red, w: 1, dash: [3, 4] });
    g.line(X(t), 40, X(t), 340, { c: C.dim, w: 1 });
  },
  note: P => `The top comes at $t = \\dfrac{v_0}{g} = ${f2(P.v / G)}$ s, at height $\\dfrac{v_0^2}{2g} = ${f1(P.v * P.v / 2 / G)}$ m. Velocity is zero there; the acceleration is still $-g$.`,
};

// 3. Monkey and hunter: aimed straight at the monkey, the dart hits it at any speed (if it gets there before the ground).
const K3 = 9.6, GX = 46, GY = 292;
const hunt = P => {
  const a = Math.atan2(P.H, P.d), th = P.d / (P.v * Math.cos(a)), tg = Math.sqrt(2 * P.H / G);
  return { a, th, tg, hit: th < tg, end: Math.min(th, tg) };
};
const monkey = {
  title: 'Aim at the monkey: both fall the same distance',
  w: 560, h: 320, still: 0.7,
  controls: [
    { k: 'v', label: 'Dart speed $v$', min: 8, max: 40, step: 0.5, v: 22, unit: 'm/s' },
    { k: 'd', label: 'Distance $d$', min: 12, max: 46, step: 0.5, v: 36, unit: 'm' },
    { k: 'H', label: 'Branch height $H$', min: 6, max: 24, step: 0.5, v: 18, unit: 'm' },
  ],
  T: P => hunt(P).end,
  draw(g, P, S, t) {
    const h = hunt(P), X = x => GX + x * K3, Y = y => GY - y * K3, drop = G * t * t / 2;
    g.ground(16, 548, GY);
    g.line(X(0), Y(0), X(P.d), Y(P.H), { c: C.faint, w: 1, dash: [5, 5] });
    g.ground(X(P.d) - 22, X(P.d) + 22, Y(P.H) - 12, { up: true });
    g.line(X(P.d), Y(P.H) - 12, X(P.d), Y(P.H) - 6, { c: C.dim, w: 1 });
    const dx = P.v * Math.cos(h.a) * t, dyLine = P.v * Math.sin(h.a) * t;
    // where each would be with no gravity, and how far gravity has pulled it down
    const ghost = [X(dx), Y(dyLine)], dart = [X(dx), Y(dyLine - drop)], mk = [X(P.d), Y(P.H - drop)];
    if (drop * K3 > 6) {
      g.circle(ghost[0], ghost[1], 3, { c: C.dim, w: 1 });
      g.line(ghost[0], ghost[1], dart[0], dart[1], { c: C.red, w: 1.2 });
      g.line(X(P.d), Y(P.H), mk[0], mk[1], { c: C.red, w: 1.2 });
      if(drop*K3>32)g.tex('gt^2/2', X(P.d) + 13, (Y(P.H) + mk[1]) / 2, { c: C.red, size: 13, align: 'l' });
    }
    g.block(mk[0], mk[1] + 8, 16, 16, '', { fill: C.fill2 });
    g.tex('M', mk[0] + 18, mk[1] + 8, { size: 13, align: 'l' });
    g.circle(dart[0], dart[1], 4, { fill: C.ink, c: 'none' });
    g.block(X(0) - 6, Y(0) - 8, 14, 16, '', { fill: C.fill2 });
    g.angle(X(0), Y(0), 26, 0, h.a, '\\alpha');
    g.handle('M', X(P.d), Y(P.H) - 12);
  },
  drag(id, x, y, P) {
    P.d = Math.round(clamp((x - GX) / K3, 12, 46) * 2) / 2;
    P.H = Math.round(clamp((GY - y - 12) / K3, 6, 24) * 2) / 2;
  },
  note: P => { const h = hunt(P); return h.hit ? `Hit after $${f2(h.th)}$ s. Both have fallen $\\tfrac12 g t^2 = ${f1(G * h.th * h.th / 2)}$ m below where they would be without gravity.` : `The monkey reaches the ground after $${f2(h.tg)}$ s, before the dart arrives. Throw faster: any speed above $${f1(P.d / Math.cos(h.a) / h.tg)}$ m/s hits.`; },
};

export default [projectile, graphs, monkey];
