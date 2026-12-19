// Work and energy figures. The first one is also the chapter's cover picture.
import { C, clamp } from './kit.js';
const G = 9.8, f1 = x => x.toFixed(1), f2 = x => x.toFixed(2);

// 1. Loop-the-loop. Positions are in units of R; the ball slides without friction.
const KR = 60, XC = 270, YG = 300, X = x => XC + x * KR, Y = y => YG - y * KR;
const tracks = {};
// Ramp y = h (x/a)^2 (kept under the loop's lower left), the loop from the bottom counterclockwise, then the floor.
const track = hr => tracks[hr] ??= (() => {
  const a = Math.sqrt(2.6 * hr), p = [];
  for (let i = 0; i <= 80; i++) { const x = -a + a * i / 80; p.push([x, hr * (x / a) ** 2]); }
  const i0 = p.length - 1;
  for (let i = 1; i <= 180; i++) { const q = 2 * Math.PI * i / 180; p.push([Math.sin(q), 1 - Math.cos(q)]); }
  const i1 = p.length - 1;
  for (let i = 1; i <= 30; i++) p.push([3.8 * i / 30, 0]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { a, p, s, i0, i1 };
})();
const at = (T, s) => { // point, unit tangent and loop angle at arc length s
  let lo = 0, hi = T.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.s[m] <= s) lo = m; else hi = m; }
  const [x0, y0] = T.p[lo], [x1, y1] = T.p[hi], L = T.s[hi] - T.s[lo], u = clamp((s - T.s[lo]) / L, 0, 1);
  return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, tx: (x1 - x0) / L, ty: (y1 - y0) / L, loop: lo >= T.i0 && lo < T.i1, phi: s - T.s[T.i0] };
};
const start = () => ({ s: 0, v: 0, fly: null, done: 0, wait: 0, time: 0 });
const loop = {
  title: 'Loop-the-loop',
  w: 560, h: 340, still: 1.4,
  controls: [
    { k: 'h', label: 'Release height $h/R$', min: 0.8, max: 4, step: 0.1, v: 3 },
    { k: 'R', label: 'Loop radius $R$', min: 0.5, max: 2, step: 0.1, v: 1, unit: 'm' },
  ],
  init: start,
  step(S, P, dt) {
    S.time += dt;
    if (S.done || S.time > 9) { if ((S.wait += dt) > 1.2) Object.assign(S, start()); S.done = 1; return; }
    const T = track(P.h), g = G / P.R; // lengths in R, so g becomes g/R
    if (S.fly) {
      const F = S.fly; F.t += dt; F.vy -= g * dt; F.x += F.vx * dt; F.y += F.vy * dt;
      if ((F.t > 0.05 && F.x * F.x + (F.y - 1) ** 2 >= 1) || F.y <= 0) S.done = 1;
      return;
    }
    const q = at(T, S.s);
    S.v -= g * q.ty * dt; S.s = clamp(S.s + S.v * dt, 0, T.s[T.s.length - 1]);
    const r = at(T, S.s);
    if (S.s >= T.s[T.s.length - 1]) S.done = 1;
    // on the loop the track pushes with N/mg = v^2/(gR) + cos(phi); it lets go when that reaches zero
    if (r.loop && S.v * S.v / g + Math.cos(r.phi) < 0) S.fly = { x: r.x, y: r.y, vx: S.v * r.tx, vy: S.v * r.ty, x0: r.x, y0: r.y, vx0: S.v * r.tx, vy0: S.v * r.ty, t: 0, ox: -r.ty, oy: r.tx };
  },
  draw(g, P, S) {
    const T = track(P.h), a = T.a;
    g.ground(16, 544, YG);
    const ramp = T.p.slice(0, T.i0 + 1).map(([x, y]) => [X(x), Y(y)]);
    g.path([...ramp, [X(0), YG], [X(-a), YG]], { close: true, fill: C.fill, c: 'none' });
    g.path(ramp, { w: 1.4 }); g.line(X(-a), Y(P.h), X(-a), YG, { w: 1.2 });
    g.circle(X(0), Y(1), KR, { w: 1.4 });
    g.line(X(0), Y(1), X(-1), Y(1), { c: C.dim, w: 1 }); g.dot(X(0), Y(1), 1.8, C.dim);
    g.tex('R', X(-0.5), Y(1) + 17, { size: 14 });
    // the least release height that clears the top
    const xm = P.h > 2.5 ? -a * Math.sqrt(2.5 / P.h) : -a;
    g.line(X(xm), Y(2.5), X(1.6), Y(2.5), { c: C.dim, w: 1, dash: [4, 4] });
    g.tex('5R/2', X(1.62), Y(2.5), { size: 13, align: 'l', c: C.soft });
    g.dim(X(-a) - 20, Y(P.h), X(-a) - 20, YG, 'h', { dx: -1 });
    let bx, by, ox, oy;
    if (S.fly) {
      const F = S.fly; ({ ox, oy } = F);
      g.plot(u => F.y0 + F.vy0 * u - G / P.R * u * u / 2, 0, F.t, u => [X(F.x0 + F.vx0 * u), Y(F.y0 + F.vy0 * u - G / P.R * u * u / 2)], { c: C.faint, w: 1.2, dash: [3, 3] });
      g.dot(X(F.x0), Y(F.y0), 3.5, C.red);
      bx = F.x; by = F.y;
    } else {
      const q = at(T, S.s); bx = q.x; by = q.y; ox = -q.ty; oy = q.tx;
      const n = S.v * S.v * P.R / G + Math.cos(q.phi); // N / mg
      if (q.loop && Math.cos(q.phi) < 0 && n > 0.05) {
        const px = X(bx) + ox * 7, py = Y(by) - oy * 7, L = n * 6;
        g.arrow(px, py, px + ox * L, py - oy * L, { c: C.red, w: 1.5 });
        g.tex('N', px + ox * (L + 19), py - oy * (L + 19), { c: C.red, size: 14 });
      }
    }
    g.circle(X(bx) + ox * 7, Y(by) - oy * 7, 6.5, { fill: C.ink, c: 'none' });
    g.handle('h', X(-a), Y(P.h));
  },
  drag(id, x, y, P) { P.h = Math.round(clamp((YG - y) / KR, 0.8, 4) * 10) / 10; },
  note: P => {
    const R = P.R, h = P.h * R;
    if (P.h >= 2.5) return `Over the top at $v = \\sqrt{2g(h - 2R)} = ${f1(Math.sqrt(2 * G * (h - 2 * R)))}$ m/s, above the $\\sqrt{gR} = ${f1(Math.sqrt(G * R))}$ m/s it needs. There the track still pushes with $N = (2h/R - 5)\\,mg = ${f1(2 * P.h - 5)}\\,mg$.`;
    if (P.h > 1) return `Too low: going over needs $h \\ge \\tfrac52 R = ${f1(2.5 * R)}$ m. It leaves the track at height $(R + 2h)/3 = ${f2((R + 2 * h) / 3)}$ m, where $N$ reaches zero, and falls across the loop.`;
    return `It never rises above the centre of the loop, so $N$ stays positive and it slides back. Going over needs $h \\ge \\tfrac52 R = ${f1(2.5 * R)}$ m.`;
  },
};

// 2. A potential energy curve. The body (1 kg) can only be where E >= U; the gap is its kinetic energy.
const U = x => 2 * (x * x - 1) ** 2 + 0.6 * x, dU = x => 8 * x * (x * x - 1) + 0.6;
const UX = x => 290 + x * 125, UY = u => 268 - u * 42, XR = 0.9601, XL = -1.0356, BAR = 2.023;
const turn = (E, x) => { let a = x, b = x; while (a > -2 && U(a) < E) a -= 0.002; while (b < 2 && U(b) < E) b += 0.002; return [a, b]; };
const x0 = E => (E > U(XR) + 0.02 ? XR : XL);
const well = {
  title: 'Reading a potential energy curve',
  w: 560, h: 320, still: 0.6,
  controls: [{ k: 'E', label: 'Total energy $E$', min: -0.4, max: 4.5, step: 0.05, v: 1.2, unit: 'J' }],
  init: P => { const x = x0(P.E); return { x, v: Math.sqrt(Math.max(0, 2 * (P.E - U(x)))) }; },
  step(S, P, dt) { S.v -= dU(S.x) * dt / 2; S.x += S.v * dt; S.v -= dU(S.x) * dt / 2; },
  draw(g, P, S) {
    g.axes(UX(0), UY(0), 250, 225, { left: 245, neg: 36, x: 'x', y: 'U' });
    g.plot(x => (U(x) > 5.2 ? NaN : U(x)), -1.8, 1.8, (x, u) => [UX(x), UY(u)], { n: 200 });
    const ye = UY(P.E), [a, b] = turn(P.E, S.x);
    for (const z of [a, b]) g.line(UX(z), ye, UX(z), UY(0), { c: C.dim, w: 1, dash: [3, 3] });
    g.line(UX(-1.75), ye, UX(1.75), ye, { c: C.soft, w: 1.2 });
    g.tex('E', UX(-1.75) - 6, Math.abs(ye-UY(0)) < 15 ? UY(0)+18 : ye, { align: 'r', size: 14 });
    const px = UX(S.x), pu = UY(U(S.x));
    if (ye < pu - 2) { g.line(px, pu, px, ye, { c: C.red, w: 2 }); const labelY=(pu+ye)/2;
      if(pu-ye>28 && Math.abs(labelY-UY(0))>14)g.tex('K',px+Math.sign(px-UX(0)||1)*10,labelY,{c:C.red,size:14,align:px<UX(0)?'r':'l'}); }
    const F = -dU(S.x) * 3;
    if (Math.abs(F)>6) {
      const y=Math.min(ye-20, UY(0)-20), tip=px+F;
      g.arrow(px,y,tip,y,{w:1.3});
      const right=Math.abs(tip-UX(0))<32 ? tip>=UX(0) : F>0;
      g.tex('F',tip+(right?10:-10),y-16,{size:14,align:right?'l':'r'});
    }
    g.circle(px, ye, 5, { fill: C.ink, c: 'none' });
    g.handle('E', UX(1.75), ye);
  },
  drag(id, x, y, P) { P.E = Math.round(clamp((268 - y) / 42, -0.4, 4.5) * 20) / 20; },
  note: P => {
    const x = x0(P.E), [a, b] = turn(P.E, x), lo = P.E > BAR || x === XL ? U(XL) : U(XR);
    return P.E > BAR
      ? `Above the ${f2(BAR)} J barrier, so it crosses both wells, from $x = ${f2(a)}$ to $${f2(b)}$ m. Fastest at the bottom of the deeper well: $${f2(Math.sqrt(2 * (P.E - lo)))}$ m/s for this 1 kg body.`
      : `Trapped between the turning points $x = ${f2(a)}$ and $${f2(b)}$ m, where $K = 0$ and the force $-dU/dx$ sends it back. Fastest at the bottom of the well: $${f2(Math.sqrt(2 * (P.E - lo)))}$ m/s (1 kg).`;
  },
};

// 3. Frictionless ramps either side of a rough strip: each crossing turns mu m g L into heat.
const TH = 50 * Math.PI / 180, HR = 2.2, LS = 2, CS = Math.cos(TH), SN = Math.sin(TH), RL = HR / SN, RC = HR / Math.tan(TH);
const KP = 66, XQ = x => 50 + (x + RC) * KP, YQ = y => 290 - y * KP, KE = 150 / (G * 2); // px per m, px per J
const pos = s => (s < RL ? [-RC + s * CS, HR - s * SN, -1] : s < RL + LS ? [s - RL, 0, 0] : [LS + (s - RL - LS) * CS, (s - RL - LS) * SN, 1]);
const fresh = P => ({ s: (HR - P.h) / SN, v: 0, done: 0, wait: 0, time: 0 });
const box = (g, cx, cy, w, a) => { // square of side w resting on a surface at angle a, centre of its base at (cx, cy)
  const b = [Math.cos(a), -Math.sin(a)], n = [-Math.sin(a), -Math.cos(a)], x = cx - b[0] * w / 2, y = cy - b[1] * w / 2;
  g.path([[x, y], [x + w * b[0], y + w * b[1]], [x + w * (b[0] + n[0]), y + w * (b[1] + n[1])], [x + w * n[0], y + w * n[1]]], { close: true, fill: C.fill2, w: 1.3 });
};
const strip = {
  title: 'Friction turns energy into heat',
  w: 560, h: 330, still: 1.2,
  controls: [
    { k: 'h', label: 'Release height $h$', min: 0.4, max: 2, step: 0.05, v: 1.5, unit: 'm' },
    { k: 'mu', label: 'Friction on the strip $\\mu$', min: 0.1, max: 0.6, step: 0.01, v: 0.2 },
  ],
  init: fresh,
  step(S, P, dt) {
    S.time += dt;
    if (S.done || S.time > 30) { if ((S.wait += dt) > 1.5) Object.assign(S, fresh(P)); S.done = 1; return; }
    const seg = pos(S.s)[2];
    if (seg === 0) {
      const a = -P.mu * G * Math.sign(S.v);
      if (S.v * (S.v + a * dt) <= 0) { S.v = 0; S.done = 1; return; } // stops, and static friction holds it
      S.s += S.v * dt + a * dt * dt / 2; S.v += a * dt;
    } else { const a = -seg * G * SN; S.s += S.v * dt + a * dt * dt / 2; S.v += a * dt; }
  },
  draw(g, P, S) {
    g.ground(16, 432, YQ(0));
    g.path([[XQ(-RC), YQ(HR)], [XQ(0), YQ(0)], [XQ(-RC), YQ(0)]], { close: true, fill: C.fill, w: 1.3 });
    g.path([[XQ(LS + RC), YQ(HR)], [XQ(LS), YQ(0)], [XQ(LS + RC), YQ(0)]], { close: true, fill: C.fill, w: 1.3 });
    g.line(XQ(0), YQ(0), XQ(LS), YQ(0), { w: 3.2 });
    g.tex('\\mu', XQ(LS / 2), YQ(0) - 36, { size: 14 });
    g.dim(XQ(0), YQ(0) + 22, XQ(LS), YQ(0) + 22, 'L');
    g.line(XQ(-P.h / Math.tan(TH)), YQ(P.h), XQ(LS + P.h / Math.tan(TH)), YQ(P.h), { c: C.faint, w: 1, dash: [4, 4] });
    g.dim(XQ(-RC) - 18, YQ(P.h), XQ(-RC) - 18, YQ(0), 'h', { dx: -1 });
    const [x, y, seg] = pos(S.s);
    box(g, XQ(x), YQ(y), 16, -seg * TH);
    // energy bars, same scale for every setting: K, U and the heat Q
    const E = G * P.h, U0 = G * y, K = S.v * S.v / 2, Q = Math.max(0, E - U0 - K), yb = 290;
    g.line(446, yb, 544, yb, { c: C.soft, w: 1 });
    [['K', K, C.ink], ['U', U0, C.ink], ['Q', Q, C.red]].forEach(([l, v, c], i) => {
      const x0 = 452 + i * 32;
      if (v * KE > 0.5) g.rect(x0, yb - v * KE, 22, v * KE, { fill: C.fill2, c, w: 1.3 });
      g.tex(l, x0 + 11, yb + 14, { size: 14, c: i === 2 ? C.red : C.ink });
    });
    g.line(446, yb - E * KE, 544, yb - E * KE, { c: C.dim, w: 1, dash: [4, 3] });
    g.tex('E', 440, yb - E * KE, { size: 14, align: 'r' });
    g.handle('h', XQ(-P.h / Math.tan(TH)), YQ(P.h));
  },
  drag(id, x, y, P) { P.h = Math.round(clamp((290 - y) / KP, 0.4, 2) * 20) / 20; },
  note: P => {
    const d = P.h / P.mu, n = Math.floor(d / LS + 1e-9), r = d - n * LS, xs = n % 2 ? LS - r : r;
    return `Each crossing of the 2 m strip turns $\\mu mgL = ${f1(P.mu * G * LS)}$ J into heat (1 kg block). It stops after $h/\\mu = ${f2(d)}$ m of strip in all, ${f2(xs)} m from the strip's left end.`;
  },
};

export default [loop, well, strip];
