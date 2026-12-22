// Rotational dynamics figures. The first one is also the chapter's cover picture.
import { C, clamp, deg } from './kit.js';
const G = 9.8, f1 = x => x.toFixed(1), f2 = x => x.toFixed(2);

// A round body with four thin spokes at angle ph (clockwise on screen), so the spin shows.
// hole cuts a tube or hoop; core draws a dense middle for bodies with k below 1/2.
function body(g, x, y, R, ph, hole = 0, core = 0) {
  g.circle(x, y, R, { fill: core ? C.fill : C.fill2, w: 1.3 });
  if (core) g.circle(x, y, core, { fill: C.fill2, c: C.soft, w: 1 });
  if (hole) g.circle(x, y, hole, { fill: C.bg, w: 1 });
  for (let i = 0; i < 4; i++) { const a = ph + i * Math.PI / 2; g.line(x, y, x + R * Math.cos(a), y + R * Math.sin(a), { c: C.soft, w: 1 }); }
  g.dot(x, y, 2);
}

// 1. Rolling down a slope: a = g sinθ/(1+k). The slope's pull Mg sinθ is shared between friction and the acceleration.
const roll = P => { const s = Math.sin(P.th * deg), k = P.k; return { a: G * s / (1 + k), f: k / (1 + k) * s, mu: k / (1 + k) * Math.tan(P.th * deg) }; };
const RUN = 2; // metres rolled per run
const slope = {
  title: 'A round body rolling down a slope',
  w: 560, h: 300, still: 0.7,
  controls: [
    { k: 'th', label: 'Slope angle $\\theta$', min: 5, max: 40, step: 1, v: 25, unit: '°' },
    { k: 'k', label: 'Shape number $k$ in $I = kMR^2$', min: 0.4, max: 1, step: 0.05, v: 0.5 },
  ],
  T: P => Math.sqrt(2 * RUN / roll(P).a),
  draw(g, P, S, t) {
    const th = P.th * deg, c = Math.cos(th), s = Math.sin(th), gy = 274, xr = 514, r = roll(P);
    const base = Math.min(470, 226 / Math.tan(th)), H = base * Math.tan(th), xl = xr - base, Lp = base / c;
    g.ground(16, 548, gy);
    g.path([[xl, gy], [xr, gy], [xl, gy - H]], { close: true, fill: C.fill, w: 1.3 });
    // a long arc on a shallow slope, so θ fits inside the wedge
    const ra = clamp(30 / Math.tan(th), 36, 200), rl = ra + 12;
    g.angle(xr, gy, ra, Math.PI - th, Math.PI);
    if (th > 10 * deg) g.tex('\\theta', xr - rl * Math.cos(th / 2), gy - rl * Math.sin(th / 2), { size: 14 });
    const R = 26, s0 = R + 10, s1 = Lp - R - 8, sp = s0 + (s1 - s0) * Math.min(1, r.a * t * t / 2 / RUN);
    const px = xl + sp * c, py = gy - H + sp * s, cx = px + R * s, cy = py - R * c;
    body(g, cx, cy, R, sp / R, P.k > 0.5 ? Math.min(R * Math.sqrt(2 * P.k - 1), R - 3) : 0, P.k < 0.5 ? R * (1 - 5 * (0.5 - P.k)) : 0);
    // 60 px stands for Mg sinθ: the acceleration gets 1/(1+k) of it, friction k/(1+k)
    const la = 60 / (1 + P.k), lf = 60 - la;
    g.arrow(cx, cy, cx + la * c, cy + la * s, { w: 1.5 });
    g.tex('a', cx + (la + 10) * c + 12 * s, cy + (la + 10) * s - 12 * c, { size: 14 });
    g.arrow(px, py, px - lf * c, py - lf * s, { c: C.red, w: 1.6 });
    g.tex('f', px - (lf + 22) * c + 13 * s, py - (lf + 22) * s - 13 * c, { c: C.red, size: 14 });
  },
  note: P => {
    const r = roll(P), nm = { 0.4: ' (a solid sphere)', 0.5: ' (a solid cylinder)', 1: ' (a hoop)' }[P.k] ?? '';
    return `With $k = ${f2(P.k)}$${nm}, $a = \\dfrac{g\\sin\\theta}{1+k} = ${f2(r.a)}$ m/s², ${Math.round(100 / (1 + P.k))}% of a frictionless block's. Static friction up the slope is $${f2(r.f)}\\,Mg$, so rolling needs $\\mu_s \\ge ${f2(r.mu)}$.`;
  },
};

// 2. A rod hinged to a wall, released from θ0 below the horizontal, with a ball resting at its tip.
// α = τ/I = Mg(L/2)cosθ / (ML²/3); the tip starts at (3g/2)cosθ0, so the ball is left behind.
const rodStep = (S, P, dt) => {
  if (S.th >= Math.PI / 2) { S.th = Math.PI / 2; return; }
  const al = th => 1.5 * G / P.L * Math.cos(th);
  S.w += al(S.th) * dt / 2; S.th += S.w * dt; S.w += al(S.th) * dt / 2;
};
const swingMemo = new Map();
const swingT = P => {
  const key = `${P.th}|${P.L}`;
  if (!swingMemo.has(key)) { const S = { th: P.th * deg, w: 0 }; let t = 0; while (S.th < Math.PI / 2 && t < 5) { rodStep(S, P, 1 / 240); t += 1 / 240; } swingMemo.set(key, t); }
  return swingMemo.get(key);
};
const PX = 100, PY = 46; // hinge
const hinged = {
  title: 'A hinged rod falls faster than a dropped ball',
  w: 560, h: 320, still: 0.2,
  controls: [
    { k: 'th', label: 'Release angle $\\theta_0$ below horizontal', min: 0, max: 45, step: 1, v: 0, unit: '°' },
    { k: 'L', label: 'Rod length $L$', min: 0.5, max: 2, step: 0.1, v: 1, unit: 'm' },
  ],
  init: P => ({ th: P.th * deg, w: 0 }),
  step: rodStep,
  T: swingT,
  // rod length in px: the ball's whole drop must fit below the hinge
  view: P => { const T = swingT(P); return Math.min(400, (320 - PY - 22) / (Math.sin(P.th * deg) + G * T * T / (2 * P.L))); },
  draw(g, P, S, t) {
    const Lp = this.view(P), k = Lp / P.L, th0 = P.th * deg, e = [Math.cos(S.th), Math.sin(S.th)], n = [e[1], -e[0]];
    g.wall(PX - 10, 16, 306);
    g.line(PX - 10, PY, PX, PY, { w: 1.3 });
    // the tip swings on a circle; the ball drops straight down
    const arc = []; for (let q = th0; q < Math.PI / 2; q += 0.02) arc.push([PX + Lp * Math.cos(q), PY + Lp * Math.sin(q)]);
    arc.push([PX, PY + Lp]); g.path(arc, { c: C.faint, w: 1, dash: [3, 4] });
    const bx = PX + (Lp - 8) * Math.cos(th0) + 10 * Math.sin(th0), by0 = PY + (Lp - 8) * Math.sin(th0) - 10 * Math.cos(th0), T = swingT(P);
    g.line(bx, by0, bx, by0 + G * T * T / 2 * k, { c: C.faint, w: 1, dash: [3, 4] });
    g.line(PX, PY, PX + 70, PY, { c: C.dim, w: 1, dash: [3, 3] });
    g.angle(PX, PY, 34, -S.th, 0, S.th > 0.3 ? '\\theta' : '');
    // the lever arm of the weight about the hinge
    const mx = PX + e[0] * Lp / 2, my = PY + e[1] * Lp / 2;
    if (mx - PX > 22) {
      g.line(mx, my, mx, PY - 18, { c: C.dim, w: 1, dash: [3, 3] });
      g.dim(PX, PY - 18, mx, PY - 18, 'r_⊥', { c: C.red });
    }
    const end = Lp, ends = [[-6, 4], [end, 4], [end, -4], [-6, -4]].map(([l, o]) => [PX + e[0] * l + n[0] * o, PY + e[1] * l + n[1] * o]);
    g.path(ends, { close: true, fill: C.fill2, w: 1.3 });
    g.circle(PX, PY, 3.5, { fill: C.bg, w: 1.3 });
    g.arrow(mx, my, mx, my + 40, { w: 1.4 });
    g.tex('Mg', mx - 14, my + 34, { size: 14, align: 'r' });
    g.circle(bx, by0 + G * t * t / 2 * k, 6, { fill: C.ink, c: 'none' });
    g.handle('tip', PX + e[0] * Lp, PY + e[1] * Lp);
  },
  drag(id, x, y, P) { P.th = Math.round(clamp(Math.atan2(y - PY, x - PX) / deg, 0, 45)); },
  note: P => { const c = Math.cos(P.th * deg); return `At release $\\alpha = \\dfrac{\\tau}{I} = \\dfrac{3g\\cos\\theta_0}{2L} = ${f1(1.5 * G * c / P.L)}$ rad/s², so the tip starts at $${f1(1.5 * G * c)}$ m/s², faster than the ball's $9.8$ m/s². The rod reaches the wall after $${f2(swingT(P))}$ s.`; },
};

// 3. A skater seen from above pulls two dumbbells in from r_out to r and back. L = Iω stays fixed.
const I0 = 1.0, RO = 0.8, LOOP = 8; // body kg·m², arms-out radius m, loop s
const ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const armR = (P, t) => RO + (P.r - RO) * (ease((t - 1.5) / 1.5) - ease((t - 5) / 1.5));
const spin = (P, t) => { const I = r => I0 + 2 * P.m * r * r, L = I(RO) * P.w; return { L, I1: I(RO), I2: I(P.r), w: L / I(armR(P, t)) }; };
const skater = {
  title: 'A spinning skater pulls in her arms',
  w: 560, h: 320, still: 3.6,
  controls: [
    { k: 'm', label: 'Dumbbell mass $m$, each', min: 0.5, max: 5, step: 0.5, v: 3, unit: 'kg' },
    { k: 'r', label: 'Arms-in radius $r$', min: 0.25, max: 0.6, step: 0.05, v: 0.25, unit: 'm' },
    { k: 'w', label: 'Arms-out spin $\\omega_1$', min: 0.5, max: 3, step: 0.1, v: 1.5, unit: 'rad/s' },
  ],
  T: () => LOOP,
  init: () => ({ ph: 0, t: 0 }),
  step(S, P, dt) { S.t += dt; S.ph += spin(P, S.t).w * dt; },
  draw(g, P, S, t) {
    const cx = 150, cy = 166, k = 128 / RO, r = armR(P, t) * k, sp = spin(P, t), ph = -S.ph; // anticlockwise seen from above
    g.circle(cx, cy, RO * k, { c: C.faint, w: 1, dash: [3, 4] });
    g.circle(cx, cy, P.r * k, { c: C.faint, w: 1, dash: [3, 4] });
    for (const q of [ph, ph + Math.PI]) {
      const ux = Math.cos(q), uy = Math.sin(q);
      g.line(cx + 18 * ux, cy + 18 * uy, cx + (r - 7) * ux, cy + (r - 7) * uy, { w: 1.6 });
      g.circle(cx + r * ux, cy + r * uy, 7, { fill: C.fill2, w: 1.3 });
    }
    g.circle(cx, cy, 22, { fill: C.fill2, w: 1.3 });
    const q = ph - Math.PI / 2, at = (a, rr) => [cx + rr * Math.cos(q + a), cy + rr * Math.sin(q + a)];
    g.path([at(-0.28, 22), at(0, 30), at(0.28, 22)], { w: 1.3 }); // her nose: which way she faces
    // ω against time: it rises as I falls
    const ox = 330, oy = 278, W = 196, ys = 168 / (sp.L / sp.I2);
    g.axes(ox, oy, W + 16, 206, { x: 't', y: '\\omega' });
    g.plot(u => spin(P, u).w, 0, LOOP, (u, v) => [ox + u / LOOP * W, oy - v * ys], { c: C.red, n: 160 });
    g.dot(ox + t / LOOP * W, oy - sp.w * ys, 3.5, C.red);
    g.tex('\\omega_1', ox - 12, oy - P.w * ys, { align: 'r', size: 13 });
    g.tex('\\omega_2', ox - 12, oy - sp.L / sp.I2 * ys, { align: 'r', size: 13 });
  },
  note: P => {
    const s = spin(P, 0), w2 = s.L / s.I2;
    return `Arms in, $I$ drops from $${f2(s.I1)}$ to $${f2(s.I2)}$ kg·m² (body $1.0$), so $\\omega$ rises from $${f1(P.w)}$ to $${f1(w2)}$ rad/s. $L = I\\omega = ${f1(s.L)}$ kg·m²/s throughout, but $K = \\tfrac12 L\\omega$ climbs from $${f1(s.L * P.w / 2)}$ to $${f1(s.L * w2 / 2)}$ J: her arms do that work.`;
  },
};

export default [slope, hinged, skater];
