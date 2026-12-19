// Gravitation figures. The first one is also the chapter's cover picture.
import { C, clamp } from './kit.js';
const TAU = 2 * Math.PI, f1 = x => x.toFixed(1), f2 = x => x.toFixed(2);

// 1. Kepler's second law. The semi-minor axis stays B1 px; the orbit stretches as e grows. Drag the near end.
const NW = 12, TK = 6, B1 = 110, CX = 280, CY = 142;
const semi = e => B1 / Math.sqrt(1 - e * e);
const anomaly = (M, e) => { let E = M + e * Math.sin(M); for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
const kepler = {
  title: 'Equal areas in equal times',
  w: 560, h: 330, still: 4.2,
  controls: [{ k: 'e', label: 'Eccentricity $e$', min: 0, max: 0.8, step: 0.01, v: 0.6, unit: '' }],
  T: () => TK,
  draw(g, P, S, t) {
    const e = P.e, a = semi(e), fx = CX + a * e;
    const at = u => { const E = anomaly(TAU * u / TK, e); return [CX + a * Math.cos(E), CY - B1 * Math.sin(E), E]; };
    // the wedges swept so far, each in one twelfth of a period
    for (let k = 0, dt = TK / NW; k * dt < t; k++) {
      const u1 = Math.min((k + 1) * dt, t), pts = [[fx, CY]];
      for (let j = 0; j <= 14; j++) pts.push(at(k * dt + (u1 - k * dt) * j / 14).slice(0, 2));
      g.path(pts, { close: true, fill: k % 2 ? C.fill : C.fill2, c: C.faint, w: 0.8 });
    }
    const ring = []; for (let j = 0; j <= 120; j++) ring.push([CX + a * Math.cos(TAU * j / 120), CY - B1 * Math.sin(TAU * j / 120)]);
    g.path(ring, { w: 1.4 });
    // r_p and r_a along the major axis, below the orbit
    const yd = CY + B1 + 54;
    for (const x of [CX - a, fx, CX + a]) g.line(x, x === fx ? CY + 10 : CY, x, yd + 5, { c: C.faint, w: 1, dash: [2, 3] });
    g.dim(fx, yd, CX + a, yd, 'r_p'); g.dim(CX - a, yd, fx, yd, 'r_a');
    g.circle(fx, CY, 7, { fill: C.fill2, w: 1.3 });
    const [x, y, E] = at(t), w = TAU / TK / (1 - e * Math.cos(E)), s = 44 * (1 - e) / (B1 * TAU / TK);
    g.line(fx, CY, x, y, { c: C.red, w: 1.5 });
    const vx = -a * Math.sin(E) * w * s, vy = -B1 * Math.cos(E) * w * s;
    g.arrow(x, y, x + vx, y + vy, { w: 1.3 });
    const nx = Math.cos(E) / a, ny = -Math.sin(E) / B1, nl = Math.hypot(nx, ny);
    g.tex('v', x + vx + 18 * nx / nl, y + vy + 18 * ny / nl, { size: 14 });
    g.circle(x, y, 4.5, { fill: C.ink, c: 'none' });
    g.handle('p', CX + a, CY);
  },
  drag(id, x, y, P) { const a = clamp(x - CX, B1, B1 / 0.6); P.e = Math.round(clamp(Math.sqrt(1 - (B1 / a) ** 2), 0, 0.8) * 100) / 100; },
  note: P => P.e < 0.005 ? 'On a circle the speed never changes, so the twelve equal-time wedges are equal slices. For a one-year orbit each wedge is one month.'
    : `Each wedge is swept in the same time (one month, if the orbit takes a year), and all have the same area. At $e = ${f2(P.e)}$ the planet is $${f1((1 + P.e) / (1 - P.e))}$ times faster at the near point than at the far point, since $r_pv_p = r_av_a$.`,
};

// 2. Circular orbits around the Earth, in true proportion: a low reference orbit and one you choose.
const VR = 7.91, TM = 84.4, OX = 148, OY = 162, KR = 20, RLO = 1.2, WLO = TAU / 2.5, KV = 5;
const GX = 330, GY = 274, GW = 30, GV = 23, RA = 40 * Math.PI / 180;
const circ = {
  title: 'Circular orbits: farther out is slower',
  w: 560, h: 320, still: 1.3,
  controls: [{ k: 'r', label: 'Orbit radius $r$ (Earth radii)', min: 1.2, max: 6.6, step: 0.1, v: 3, unit: '' }],
  draw(g, P, S, t) {
    g.circle(OX, OY, RLO * KR, { c: C.dim, w: 1, dash: [2, 3] });
    g.circle(OX, OY, P.r * KR, { c: C.soft, w: 1 });
    g.circle(OX, OY, KR, { fill: C.fill2, w: 1.3 });
    const ex = OX + P.r * KR * Math.cos(RA), ey = OY + P.r * KR * Math.sin(RA);
    g.line(OX, OY, ex, ey, { c: C.dim, w: 1 });
    // Keep the radius label outside both satellites' swept velocity vectors.
    const labelR=Math.max(P.r * KR + 19, 60);
    g.tex('r',OX+labelR*Math.cos(RA),OY+labelR*Math.sin(RA),{size:14});
    // each satellite laps at its true rate relative to the other: omega goes as r^(-3/2)
    const sat = (r, c, w) => {
      const ph = WLO * (RLO / r) ** 1.5 * t + (r === RLO ? 0 : 2), x = OX + r * KR * Math.cos(ph), y = OY - r * KR * Math.sin(ph), L = KV * VR / Math.sqrt(r);
      g.arrow(x, y, x - L * Math.sin(ph), y - L * Math.cos(ph), { c, w });
      g.circle(x, y, 3.5, { fill: C.ink, c: 'none' });
    };
    sat(RLO, C.soft, 1); sat(P.r, C.red, 1.5);
    g.handle('r', ex, ey);
    // speed against radius
    const X = r => GX + r * GW, Y = v => GY - v * GV;
    g.axes(GX, GY, 222, 214, { x: 'r/R', xdy:30, y: 'v\\text{ (km/s)}' });
    for (let r = 1; r <= 6; r++) { g.line(X(r), GY, X(r), GY + 4, { c: C.soft, w: 1 }); g.text(String(r), X(r), GY + 13, { size: 11, c: C.dim }); }
    for (let v = 2; v <= 8; v += 2) { g.line(GX - 4, Y(v), GX, Y(v), { c: C.soft, w: 1 }); g.text(String(v), GX - 8, Y(v), { size: 11, c: C.dim, align: 'r' }); }
    g.plot(r => VR / Math.sqrt(r), 1, 7, (r, v) => [X(r), Y(v)]);
    const v = VR / Math.sqrt(P.r);
    g.line(X(P.r), Y(v), X(P.r), GY, { c: C.faint, w: 1, dash: [3, 3] }); g.line(GX, Y(v), X(P.r), Y(v), { c: C.faint, w: 1, dash: [3, 3] });
    g.dot(X(P.r), Y(v), 4, C.red);
  },
  drag(id, x, y, P) { P.r = Math.round(clamp(Math.hypot(x - OX, y - OY) / KR, 1.2, 6.6) * 10) / 10; },
  note: P => `At $r = ${f1(P.r)}R$ the orbit speed is $${f2(VR / Math.sqrt(P.r))}$ km/s and one lap takes $${f1(TM * P.r ** 1.5 / 60)}$ h.`
    + (P.r > 6.55 ? ' That is the geostationary orbit: one lap a day.' : ' Speed falls as $1/\\sqrt r$ and the period grows as $r^{3/2}$.'),
};

// 3. Launched sideways from r0 = 2R: too slow lands, v_c circles, faster stretches the ellipse, sqrt(2) v_c escapes.
const PX = 205, PY = 160, RP = 36, R0 = 2 * RP, TC = 5, GM = (TAU / TC) ** 2 * R0 ** 3, VC = Math.sqrt(GM / R0), KA = 52;
const start = P => ({ x: -R0, y: 0, vx: 0, vy: P.f * VC, done: 0 });
const escape = {
  title: 'The launch speed decides the orbit',
  w: 560, h: 320, still: 2.2,
  controls: [{ k: 'f', label: 'Launch speed $v_0/v_c$', min: 0.6, max: 1.6, step: 0.01, v: 1.2, unit: '' }],
  init: start,
  step(S, P, dt) {
    if (S.done) { if ((S.done += dt) > 1.4) Object.assign(S, start(P)); return; }
    const kick = h => { const r3 = Math.hypot(S.x, S.y) ** 3; S.vx -= GM * S.x / r3 * h; S.vy -= GM * S.y / r3 * h; };
    kick(dt / 2); S.x += S.vx * dt; S.y += S.vy * dt; kick(dt / 2);
    const r = Math.hypot(S.x, S.y);
    if (r < RP) { S.x *= RP / r; S.y *= RP / r; S.done = 1e-6; }
    else if (PX + S.x < -20 || PX + S.x > 580 || PY - S.y < -20 || PY - S.y > 340) S.done = 1e-6;
  },
  draw(g, P, S) {
    // the whole conic: r = p / (1 + eps cos phi), phi measured from the launch point
    const q = P.f * P.f, eps = q - 1, p = R0 * q, pts = [];
    for (let k = 0; k <= 400; k++) {
      const ph = TAU * k / 400, den = 1 + eps * Math.cos(ph); if (den < 0.03) break;
      const r = Math.min(p / den, 1500), th = Math.PI - ph;
      pts.push([PX + Math.max(r, RP) * Math.cos(th), PY - Math.max(r, RP) * Math.sin(th)]);
      if (r < RP || r >= 1500) break;
    }
    g.circle(PX, PY, R0, { c: C.faint, w: 1, dash: [3, 4] });
    g.path(pts, { w: 1.4 });
    g.circle(PX, PY, RP, { fill: C.fill2, w: 1.3 });
    g.line(PX, PY, PX - R0, PY, { c: C.dim, w: 1 }); g.dot(PX, PY, 2);
    g.tex('r_0', PX - R0 / 2 - 14, PY - 12, { size: 14 });
    const tip = PY - KA * P.f;
    g.arrow(PX - R0, PY, PX - R0, tip, { c: C.red, w: 1.5 });
    g.tex('v_0', PX - R0 - 9, tip + 6, { c: C.red, size: 14, align: 'r' });
    g.circle(PX + S.x, PY - S.y, 4.5, { fill: C.ink, c: 'none' });
    g.handle('v', PX - R0, tip);
  },
  drag(id, x, y, P) { P.f = Math.round(clamp((PY - y) / KA, 0.6, 1.6) * 100) / 100; },
  note: P => {
    const f = P.f, q = f * f, far = 2 * q / (2 - q), s = `Launched at $${f2(f * 5.59)}$ km/s from $r_0 = 2R$ above the Earth, where $v_c = 5.59$ km/s. `;
    if (q >= 2) return s + 'That is at least $\\sqrt2\\,v_c = 7.91$ km/s, so the energy is not negative: it escapes.';
    if (q < 2 / 3) return s + 'Too slow: the ellipse passes inside the planet, so it lands.';
    if (Math.abs(f - 1) < 0.005) return s + 'Exactly $v_c$: a circle.';
    return s + (f < 1 ? `The launch point is the far end; the near end is $${f2(far)}R$ from the centre.` : `The launch point is the near end; the far end is $${f1(far)}R$ out. Escape needs $7.91$ km/s.`);
  },
};

export default [kepler, circ, escape];
