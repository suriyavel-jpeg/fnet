// Newton's laws figures. The first one is also the chapter's cover picture.
import { C, clamp, deg } from './kit.js';
const G = 9.8, f1 = x => x.toFixed(1), f2 = x => x.toFixed(2);

// A w by h box whose base runs at angle a (radians, counterclockwise) from its base corner (x, y).
const box = (g, x, y, w, h, a, fill = C.fill2) => {
  const b = [Math.cos(a), -Math.sin(a)], n = [-Math.sin(a), -Math.cos(a)];
  g.path([[x, y], [x + w * b[0], y + w * b[1]], [x + w * b[0] + h * n[0], y + w * b[1] + h * n[1]], [x + h * n[0], y + h * n[1]]], { close: true, fill, w: 1.3 });
  return { b, n };
};

// 1. A block on a rough slope with its free-body diagram. Drag the top corner to change the angle.
const MB = 2, MG = 44; // a 2 kg block; its weight is drawn 44 px long
const slope = P => {
  const th = P.th * deg, a = G * (Math.sin(th) - P.mu * Math.cos(th)), slide = a > 1e-6;
  return { th, a, slide, T: slide ? Math.min(Math.sqrt(2 * 1.6 / a), 5) : 2.5 };
};
const incline = {
  title: 'A block on a rough incline',
  w: 560, h: 320, still: 0.8,
  controls: [
    { k: 'th', label: 'Slope angle $\\theta$', min: 15, max: 60, step: 1, v: 30, unit: '°' },
    { k: 'mu', label: 'Friction coefficient $\\mu$', min: 0, max: 1, step: 0.05, v: 0.3 },
  ],
  T: P => slope(P).T,
  view(P) {
    // The slope is 4 m long whatever its angle; it is drawn as large as the box allows.
    const th = P.th * deg, L = Math.min(400 / Math.cos(th), 220 / Math.sin(th)), b = L * Math.cos(th), yB = 292, xR = 280 + b / 2;
    return { th, L, yB, xR, top: [xR - b, yB - L * Math.sin(th)] };
  },
  draw(g, P, S, t) {
    const { th, L, yB, xR, top } = this.view(P), k = slope(P), c = Math.cos(th), s = Math.sin(th);
    g.ground(16, 544, yB);
    g.path([[top[0], yB], top, [xR, yB]], { close: true, fill: C.fill, w: 1.3 });
    g.angle(xR, yB, 62, Math.PI - th, Math.PI, '\\theta', { gap: 16 });
    // slides 1.6 m (0.4 of the slope) from 0.2 of the way down; at rest it sits at 0.4
    const d = k.slide ? 0.2 * L + 0.5 * k.a * t * t * L / 4 : 0.4 * L;
    const bw = 40, bh = 26, base = [top[0] + (d - bw / 2) * c, top[1] + (d - bw / 2) * s];
    const { n } = box(g, base[0], base[1], bw, bh, -th);
    const cx = top[0] + d * c + n[0] * bh / 2, cy = top[1] + d * s + n[1] * bh / 2, kN = MG / (MB * G);
    const N = MB * G * c, f = k.slide ? P.mu * N : MB * G * s;
    g.arrow(cx, cy, cx + n[0] * N * kN, cy + n[1] * N * kN, { w: 1.4 });
    g.tex('N', cx + n[0] * (N * kN + 18), cy + n[1] * (N * kN + 18));
    g.arrow(cx, cy, cx, cy + MG, { w: 1.4 });
    g.tex('mg', cx - 13, cy + MG * 0.75, { align: 'r' });
    // friction acts on the up-slope face, pointing up the slope
    const fx = cx - (bw / 2) * c, fy = cy - (bw / 2) * s, fl = f * kN;
    if (fl > 3) {
      g.arrow(fx, fy, fx - fl * c, fy - fl * s, { c: C.red, w: 1.5 });
      g.tex('f', fx - (fl + 19) * c, fy - (fl + 19) * s, { c: C.red });
    }
    g.handle('top', top[0], top[1]);
  },
  drag(id, x, y, P) {
    const { xR, yB } = this.view(P);
    P.th = Math.round(clamp(Math.atan2(yB - y, xR - x) / deg, 15, 60));
  },
  note: P => {
    const k = slope(P), N = MB * G * Math.cos(k.th);
    return k.slide
      ? `It slides with $a = g(\\sin\\theta - \\mu\\cos\\theta) = ${f2(k.a)}$ m/s². Kinetic friction on this 2 kg block is $\\mu N = ${f1(P.mu * N)}$ N.`
      : `It stays put: static friction supplies $mg\\sin\\theta = ${f1(MB * G * Math.sin(k.th))}$ N, under its cap $\\mu N = ${f1(P.mu * N)}$ N. It would slip above $\\theta = ${f1(Math.atan(P.mu) / deg)}^\\circ$.`;
  },
};

// 2. Atwood machine: tension sits between the two weights.
const atw = P => {
  const M = P.m1 + P.m2, a = (P.m1 - P.m2) * G / M;
  return { a, T: 2 * P.m1 * P.m2 * G / M, dur: Math.abs(a) > 0.02 ? Math.min(Math.sqrt(2 * 1.2 / Math.abs(a)), 4) : 2.5 };
};
const atwood = {
  title: 'The Atwood machine',
  w: 560, h: 340, still: 0.5,
  controls: [
    { k: 'm1', label: 'Left mass $m_1$', min: 0.5, max: 5, step: 0.1, v: 3, unit: 'kg' },
    { k: 'm2', label: 'Right mass $m_2$', min: 0.5, max: 5, step: 0.1, v: 2, unit: 'kg' },
  ],
  T: P => atw(P).dur,
  draw(g, P, S, t) {
    const A = atw(P), px = 70 / 1.2, d = clamp(0.5 * A.a * t * t, -1.2, 1.2) * px, kF = 56 / (Math.max(P.m1, P.m2) * G);
    g.ground(225, 335, 18, { up: true });
    g.line(280, 18, 280, 60, { w: 1.3 });
    [[P.m1, 248, 190 + d, -1, 'm_1'], [P.m2, 312, 190 - d, 1, 'm_2']].forEach(([m, x, y, side, lab]) => {
      const s = 24 + 9 * Math.sqrt(m), ax = x + side * (s / 2 + 12), al = side < 0 ? 'r' : 'l';
      g.line(x, 60, x, y - s / 2, { w: 1.2 });
      g.block(x, y, s, s, lab, { size: 14 });
      g.arrow(ax, y, ax, y - A.T * kF, { c: C.red, w: 1.5 });
      g.tex('T', ax + side * 10, y - A.T * kF - 6, { c: C.red, align: al });
      g.arrow(ax, y, ax, y + m * G * kF, { w: 1.4 });
      g.tex(`${lab}g`, ax + side * 10, y + m * G * kF + 6, { align: al });
    });
    g.pulley(280, 60, 32);
  },
  note: P => {
    const A = atw(P), lo = Math.min(P.m1, P.m2) * G, hi = Math.max(P.m1, P.m2) * G;
    return Math.abs(A.a) < 1e-9 ? `Balanced: no acceleration, and $T = mg = ${f1(A.T)}$ N on each side.`
      : `$a = \\dfrac{m_1 - m_2}{m_1 + m_2}\\,g = ${f2(A.a)}$ m/s². Positive is downward for $m_1$. The tension $T = ${f1(A.T)}$ N lies between the weights ${f1(lo)} N and ${f1(hi)} N: the falling mass is not held up by its full weight.`;
  },
};

// 3. Tip or slip: a board tilts slowly under a box; whichever angle comes first wins.
const RATE = 12 * deg, HB = 80, PPM = 200, LP = 330, OX = 70, OY = 292; // tilt rate, box height px (0.4 m), px per m, board length, hinge
const ts = P => { const a = Math.atan(P.mu), b = Math.atan(P.r); return { a, b, slip: a < b, te: Math.min(a, b) }; };
const tipslip = {
  title: 'Tip or slip on a tilting board',
  w: 560, h: 320, still: 2.6,
  controls: [
    { k: 'mu', label: 'Static friction $\\mu_s$', min: 0.2, max: 1.2, step: 0.05, v: 0.8 },
    { k: 'r', label: 'Width over height $w/h$', min: 0.3, max: 1.2, step: 0.05, v: 0.5 },
  ],
  T: P => ts(P).te / RATE + 1.8,
  init: () => ({ t: 0, th: 0, s: 170, v: 0, phi: 0, om: 0, mode: 0 }),
  step(S, P, dt) {
    const k = ts(P), w = P.r * HB / PPM, h = HB / PPM;
    S.t += dt;
    if (!S.mode) { S.th = Math.min(RATE * S.t, k.te); if (RATE * S.t >= k.te) { S.mode = k.slip ? 1 : 2; S.om = 0.15; } return; }
    if (S.mode === 1) {
      // still tilting; sliding with mu_k = mu_s, so it speeds up as the board steepens (a sliding box cannot tip here)
      S.th = Math.min(RATE * S.t, k.a + 10 * deg);
      S.v += G * (Math.sin(S.th) - P.mu * Math.cos(S.th)) * dt; S.s = Math.max(S.s - S.v * PPM * dt, 16);
      return;
    }
    // tipping about the lower corner: I = m(w^2 + h^2)/3, torque from the weight's lever arm past the corner
    const al = S.th + S.phi, dx = (w / 2) * Math.cos(al) - (h / 2) * Math.sin(al);
    S.om += -3 * G * dx / (w * w + h * h) * dt; S.phi += S.om * dt;
    if (S.phi >= Math.PI / 2) { S.phi = Math.PI / 2; S.om = 0; }
  },
  draw(g, P, S) {
    const th = S.th, c = Math.cos(th), s = Math.sin(th), w = P.r * HB;
    g.ground(16, 544, 300);
    g.path([[OX - 8, 300], [OX, OY], [OX + 8, 300]], { close: true, fill: C.fill, w: 1.2 });
    const end = [OX + LP * c, OY - LP * s];
    g.line(end[0] + 3 * s, end[1] + 3 * c + 3, end[0] + 3 * s, 300, { c: C.dim, w: 1.2 });
    g.path([[OX, OY], end, [end[0] + 6 * s, end[1] + 6 * c], [OX + 6 * s, OY + 6 * c]], { close: true, fill: C.fill2, w: 1.2 });
    g.dot(OX, OY, 2.5);
    g.line(OX, OY, OX + 80, OY, { c: C.dim, w: 1, dash: [3, 3] });
    if (th > 2 * deg) g.angle(OX, OY, 54, 0, th, '\\theta', { gap: 12 });
    const K = [OX + S.s * c, OY - S.s * s], al = th + S.phi;
    const { b, n } = box(g, K[0], K[1], w, HB, al);
    const cm = [K[0] + b[0] * w / 2 + n[0] * HB / 2, K[1] + b[1] * w / 2 + n[1] * HB / 2];
    g.tex('h', K[0] + b[0] * (w + 11) + n[0] * HB / 2, K[1] + b[1] * (w + 11) + n[1] * HB / 2, { size: 14 });
    g.tex('w', K[0] + b[0] * w / 2 + n[0] * (HB + 11), K[1] + b[1] * w / 2 + n[1] * (HB + 11), { size: 14 });
    // the weight's line of action, down to the board: once it passes the lower corner, the box goes over
    const yb = OY - (cm[0] - OX) * Math.tan(th);
    g.line(cm[0], cm[1], cm[0], yb, { c: C.red, w: 1.3, dash: [4, 3] });
    g.dot(cm[0], yb, 3, C.red);
    g.dot(cm[0], cm[1], 2.5);
    g.circle(K[0], K[1], 3.5, { w: 1.2 });
  },
  note: P => {
    const k = ts(P);
    return `It slips at $\\arctan\\mu_s = ${f1(k.a / deg)}^\\circ$ and tips at $\\arctan(w/h) = ${f1(k.b / deg)}^\\circ$, so it ${k.slip ? 'slips' : 'tips'} first.`;
  },
};

export default [incline, atwood, tipslip];
