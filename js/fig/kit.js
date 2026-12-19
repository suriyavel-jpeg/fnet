// fnet figures: small line drawings in the manner of a mechanics textbook, drawn on a canvas and kept moving.
// A figure is a plain object (see js/fig/kin.js):
//   { title, w, h,                       design size in px; the canvas scales to its column
//     controls: [{ k, label, min, max, step, v, unit }],   sliders; label may hold $math$
//     init(P) -> S,  step(S, P, dt),      optional state and integrator (fixed small steps)
//     T(P) -> seconds,                    optional loop length; the figure restarts after it
//     draw(g, P, S, t),                   draw one frame at time t
//     drag(id, x, y, P),                  optional: a handle registered with g.handle was moved
//     note(P, S, t) -> markdown,          optional line under the figure, refreshed a few times a second
//     still: seconds }                    frame shown when motion is reduced
import { md } from '../md.js';
import { esc } from '../store.js';

export const C = { ink: '#ece9e4', soft: '#b9b4ad', dim: '#7a766f', faint: '#3d3a36', fill: '#1f1e1d', fill2: '#353330', red: '#ff3b40', violet: '#c27dff', bg: '#0b0b0b' };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const deg = Math.PI / 180;
const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', omega: 'ω', phi: 'φ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', ell: 'ℓ', Delta: 'Δ', Omega: 'Ω', cdot: '·', times: '×', to: '→', approx: '≈', le: '≤', ge: '≥', infty: '∞', prime: '′' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const DT = 1 / 240, HOLD = 0.9;

// "m_1", "v_{0x}", "\theta", "R = 38\text{ m}" -> runs of [text, italic?, level] (level 1 = subscript, -1 = superscript)
function parse(s) {
  const out = []; let i = 0;
  const atom = () => {
    if (s[i] === '{') { let d = 0; const j = i; do { if (s[i] === '{') d++; else if (s[i] === '}') d--; i++; } while (d && i < s.length); return parse(s.slice(j + 1, i - 1)); }
    if (s[i] === '\\') {
      const name = /^\\([a-zA-Z]+)/.exec(s.slice(i))?.[1] ?? ''; i += name.length + 1;
      if (name === 'text' || name === 'mathrm') return atom().map(([t]) => [t, false, 0]);
      const t = GREEK[name] ?? name; return [[t, /^[a-z]+$/.test(name) && name.length > 1 && !'cdot times to approx le ge infty prime'.includes(name), 0]];
    }
    const ch = s[i++]; return [[ch, /[a-zA-Z]/.test(ch), 0]];
  };
  while (i < s.length) {
    const c = s[i];
    if (c === '_' || c === '^') { i++; for (const [t, it] of atom()) out.push([t, it, c === '_' ? 1 : -1]); }
    else for (const r of atom()) out.push(r);
  }
  return out;
}

function api(ctx, reg, thumb) {
  const stroke = (o = {}) => { ctx.strokeStyle = o.c ?? C.ink; ctx.lineWidth = o.w ?? 1.4; ctx.setLineDash(o.dash ?? []); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
  const font = (size, it) => `${it ? 'italic ' : ''}${size}px ${it ? 'KaTeX_Math' : 'KaTeX_Main'}, "Times New Roman", serif`;
  const g = {
    C, ctx,
    line(x1, y1, x2, y2, o) { stroke(o); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
    path(pts, o = {}) {
      if (pts.length < 2) return;
      stroke(o); ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (o.close) ctx.closePath();
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.c !== 'none') ctx.stroke();
    },
    rect(x, y, w, h, o = {}) { if (o.fill !== 'none') { ctx.fillStyle = o.fill ?? C.fill; ctx.fillRect(x, y, w, h); } if (o.c !== 'none') { stroke(o); ctx.strokeRect(x, y, w, h); } },
    circle(x, y, r, o = {}) { ctx.beginPath(); ctx.arc(x, y, Math.max(r, 0.1), 0, 2 * Math.PI); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } if (o.c !== 'none') { stroke(o); ctx.stroke(); } },
    dot(x, y, r = 3, c = C.ink) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = c; ctx.fill(); },
    // Thin shaft with a small stealth head, the way TikZ draws vectors.
    arrow(x1, y1, x2, y2, o = {}) {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 2) return;
      const ux = dx / L, uy = dy / L, hl = Math.min(o.head ?? 9, L * 0.6), hw = hl * 0.42, c = o.c ?? C.ink;
      g.line(x1, y1, x2 - ux * hl * 0.7, y2 - uy * hl * 0.7, { ...o, c });
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
      ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
      ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    },
    // A surface: a line with short hatch strokes on the side away from the action (below by default).
    ground(x1, x2, y, o = {}) {
      g.line(x1, y, x2, y, { w: 1.3, c: o.c });
      const s = o.up ? -1 : 1;
      for (let x = x1 + 4; x < x2; x += 8) g.line(x, y + 1, x - 6, y + s * 7, { c: C.dim, w: 1 });
    },
    wall(x, y1, y2, o = {}) {
      g.line(x, y1, x, y2, { w: 1.3 });
      const s = o.right ? 1 : -1;
      for (let y = y1 + 4; y < y2; y += 8) g.line(x, y, x + s * 7, y + 6, { c: C.dim, w: 1 });
    },
    // A coil spring between two points. It opens up as it is stretched, like a real one.
    spring(x1, y1, x2, y2, o = {}) {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 1) return;
      const ux = dx / L, uy = dy / L, n = o.n ?? 9, r = o.r ?? 6, lead = Math.min(o.lead ?? 6, L / 6), body = L - 2 * lead;
      const pts = [[x1, y1], [x1 + ux * lead, y1 + uy * lead]];
      // Prolate cycloid: each turn steps back by b, so a slack coil shows loops and a stretched one opens out.
      const N = n * 18, b = r * 0.8;
      for (let k = 1; k < N; k++) {
        const s = k / N, th = 2 * Math.PI * n * s, a = lead + s * body + b * (Math.cos(th) - 1), p = r * Math.sin(th);
        pts.push([x1 + ux * a - uy * p, y1 + uy * a + ux * p]);
      }
      pts.push([x2 - ux * lead, y2 - uy * lead], [x2, y2]);
      g.path(pts, { w: o.w ?? 1.2, c: o.c });
    },
    pulley(x, y, r, o = {}) { g.circle(x, y, r, { fill: o.fill ?? C.fill2, w: 1.3 }); g.dot(x, y, 2); },
    block(cx, cy, w, h, label, o = {}) { g.rect(cx - w / 2, cy - h / 2, w, h, { fill: o.fill ?? C.fill, w: 1.3, c: o.c }); if (label) g.tex(label, cx, cy, { size: o.size ?? 15 }); },
    // Math label in Computer Modern: italic letters, upright digits, sub- and superscripts. y is the visual middle.
    tex(s, x, y, o = {}) {
      if (thumb) return 0; // covers are pictures; labels would be too small to read
      const size = (o.size ?? 15) * reg.fb, runs = parse(String(s));
      const sized = runs.map(([t, it, lv]) => { const z = lv ? size * 0.7 : size; ctx.font = font(z, it && !o.rm); return { t, it: it && !o.rm, z, lv, w: ctx.measureText(t).width + (it && !lv ? z * 0.04 : 0) }; });
      const W = sized.reduce((a, r) => a + r.w, 0), al = o.align ?? 'c';
      let cx = al === 'l' ? x : al === 'r' ? x - W : x - W / 2;
      const base = y + size * 0.34;
      if (o.bg) { ctx.fillStyle = o.bg === true ? C.bg : o.bg; ctx.fillRect(cx - 3, y - size * 0.62, W + 6, size * 1.24); }
      ctx.fillStyle = o.c ?? C.ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      for (const r of sized) { ctx.font = font(r.z, r.it); ctx.fillText(r.t, cx, base + (r.lv === 1 ? size * 0.26 : r.lv === -1 ? -size * 0.42 : 0)); cx += r.w; }
      return W;
    },
    // Plain words (axis names, short notes) in the serif face.
    text(s, x, y, o = {}) { if (thumb) return; ctx.font = `${o.italic ? 'italic ' : ''}${(o.size ?? 13) * reg.fb}px KaTeX_Main, "Times New Roman", serif`; ctx.fillStyle = o.c ?? C.soft; ctx.textAlign = { l: 'left', r: 'right', c: 'center' }[o.align ?? 'c']; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); },
    angle(x, y, r, a0, a1, label, o = {}) {
      stroke({ w: 1, c: o.c ?? C.soft }); ctx.beginPath(); ctx.arc(x, y, r, -a0, -a1, a1 > a0); ctx.stroke();
      if (label) { const m = (a0 + a1) / 2, rr = r + (o.gap ?? 11); g.tex(label, x + rr * Math.cos(m), y - rr * Math.sin(m), { size: o.size ?? 14, c: o.c }); }
    },
    // Two-headed dimension line with its label at the middle.
    dim(x1, y1, x2, y2, label, o = {}) {
      g.arrow((x1 + x2) / 2, (y1 + y2) / 2, x1, y1, { c: o.c ?? C.soft, w: 1, head: 7 }); g.arrow((x1 + x2) / 2, (y1 + y2) / 2, x2, y2, { c: o.c ?? C.soft, w: 1, head: 7 });
      if (label) g.tex(label, (x1 + x2) / 2 + (o.dx ?? 0), (y1 + y2) / 2 + (o.dy ?? 0), { size: o.size ?? 14, bg: true, c: o.c });
    },
    // Axes with the origin at (ox, oy); w to the right, h up, optional neg below. Labels sit at the arrow tips.
    axes(ox, oy, w, h, o = {}) {
      g.arrow(ox - (o.left ?? 0), oy, ox + w, oy, { c: C.soft, w: 1, head: 7 });
      g.arrow(ox, oy + (o.neg ?? 0), ox, oy - h, { c: C.soft, w: 1, head: 7 });
      if (o.x) g.tex(o.x, ox + w + 3, oy + (o.xdy ?? 18), { align: 'r', size: 14 });
      if (o.y) g.tex(o.y, ox - 13, oy - h + 4, { align: 'r', size: 14 });
    },
    // Sample fn on [a, b]; map(u, v) gives canvas coordinates.
    plot(fn, a, b, map, o = {}) { const N = o.n ?? 120, pts = []; for (let k = 0; k <= N; k++) { const u = a + (b - a) * k / N, v = fn(u); if (Number.isFinite(v)) pts.push(map(u, v)); } g.path(pts, { w: o.w ?? 1.6, c: o.c ?? C.ink, dash: o.dash }); },
    // A draggable point. It glows; that glow means "you can move this".
    handle(id, x, y) {
      reg.push({ id, x, y });
      const hot = reg.hot === id;
      ctx.save(); ctx.shadowColor = C.violet; ctx.shadowBlur = (hot ? 18 : 12) * reg.px;
      g.circle(x, y, hot ? 7 : 6, { fill: 'rgba(194,125,255,.28)', c: C.violet, w: 1.8 });
      ctx.restore(); g.dot(x, y, 2, C.violet);
    },
  };
  return g;
}

const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6l10 6-10 6z" fill="currentColor"/></svg>';
const dec = s => (String(s).split('.')[1] || '').length;
const unit = (v, c) => `${(+v).toFixed(dec(c.step))}${c.unit ? (c.unit === '°' ? '°' : ` ${c.unit}`) : ''}`;

// Put a figure into host. thumb: no controls, no note, no pause (used on the lesson cards).
export function mount(host, fig, o = {}) {
  const P = {}; (fig.controls ?? []).forEach(c => { P[c.k] = c.v; }); Object.assign(P, o.P);
  const ctl = !o.thumb && fig.controls?.length;
  host.classList.add('fig-m');
  host.innerHTML = `<div class="fig-c"><canvas role="img" aria-label="${esc(fig.title)}"></canvas>${o.thumb ? '' : `<button type="button" class="fig-p" aria-label="Pause this figure" aria-pressed="false">${PAUSE}</button>`}</div>`
    + (ctl ? `<div class="fig-ctl">${fig.controls.map((c, i) => `<label class="fc"><span class="fc-l" data-i="${i}"></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${P[c.k]}"><output></output></label>`).join('')}</div>` : '')
    + (!o.thumb && fig.note ? '<div class="fig-note md" aria-live="polite"></div>' : '');
  const cv = host.querySelector('canvas'), ctx = cv.getContext('2d'), box = host.querySelector('.fig-c');
  if (ctl) host.querySelectorAll('.fc-l').forEach(s => { md(s, fig.controls[s.dataset.i].label); s.classList.remove('md'); });
  const reg = []; reg.hot = null; reg.px = 1; reg.fb = 1;
  const g = api(ctx, reg, !!o.thumb);
  let S = fig.init?.(P) ?? {}, t = 0, run = !reduced.matches && !o.still, vis = false, raf = 0, last = 0, scale = 1, noteAt = -1000, noteS = '', dead = false;
  const period = () => fig.T?.(P) ?? 0;
  const restart = () => { t = 0; S = fig.init?.(P) ?? {}; if (!run) settle(); };
  // Without motion, show the figure's chosen still moment instead of the first frame.
  const settle = () => { const p = period(), target = fig.still ?? (p ? p * 0.6 : 1); while (t < target) { const d = Math.min(DT, target - t); fig.step?.(S, P, d); t += d; } };
  const draw = () => {
    const dpr = devicePixelRatio || 1; reg.length = 0; reg.px = dpr;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); ctx.clearRect(0, 0, fig.w, fig.h);
    const p = period(); fig.draw(g, P, S, p ? Math.min(t, p) : t);
    if (fig.note && !o.thumb && (performance.now() - noteAt > 220)) { noteAt = performance.now(); const s = fig.note(P, S, p ? Math.min(t, p) : t); if (s !== noteS) { noteS = s; md(host.querySelector('.fig-note'), s); } }
  };
  const frame = now => {
    raf = 0; if (dead) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (run) {
      const p = period();
      for (let e = dt; e > 1e-9; e -= DT) { const d = Math.min(DT, e); if (!p || t <= p) fig.step?.(S, P, d); t += d; }
      if (p && t > p + HOLD) restart();
    }
    draw();
    if (run && vis) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
  const size = () => { const w = box.clientWidth; if (!w) return; scale = w / fig.w; reg.fb = clamp(0.8 / scale, 1, 1.25); const dpr = devicePixelRatio || 1; cv.width = Math.round(w * dpr); cv.height = Math.round(w * fig.h / fig.w * dpr); cv.style.height = `${w * fig.h / fig.w}px`; draw(); };
  let lastWidth=0; const ro = new ResizeObserver(()=>{if(lastWidth!==box.clientWidth){lastWidth=box.clientWidth;requestAnimationFrame(()=>{if(!dead)size();});}}); ro.observe(box);
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: '80px' }); io.observe(box);
  if (!run) settle();
  document.fonts?.load('italic 15px KaTeX_Math').then(() => document.fonts.load('15px KaTeX_Main')).then(() => draw(), () => {});

  if (!run && !o.thumb) {
    const b=host.querySelector('.fig-p');
    b.innerHTML=PLAY;b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Play this figure');
  }
  // Sliders: most restart the motion so the new setting plays from the start.
  const set = (k, v, fromDrag) => {
    const c = fig.controls?.find(x => x.k === k); if (c) v = clamp(+v, c.min, c.max);
    P[k] = v;
    const inp = host.querySelector(`input[data-k="${k}"]`);
    if (inp) { if (fromDrag) inp.value = v; inp.style.setProperty('--p', `${(v - c.min) / (c.max - c.min) * 100}%`); inp.nextElementSibling.textContent = unit(v, c); }
  };
  host.querySelectorAll('input[data-k]').forEach(i => set(i.dataset.k, +i.value));
  host.addEventListener('input', e => { const k = e.target.dataset?.k; if (!k) return; set(k, +e.target.value); noteAt=-1000; restart(); draw(); kick(); });
  host.querySelector('.fig-p')?.addEventListener('click', e => { run = !run; const b = e.currentTarget; b.setAttribute('aria-pressed', String(!run)); b.innerHTML = run ? PAUSE : PLAY; b.setAttribute('aria-label', run ? 'Pause this figure' : 'Play this figure'); if (run) kick(); });

  // Handles: drag in figure units; fig.drag turns the point back into control values.
  if (fig.drag && !o.thumb) {
    cv.style.touchAction = 'none';
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
    const near = (x, y) => reg.find(h => Math.hypot(h.x - x, h.y - y) < 16 / scale + 6);
    let grab = null;
    cv.addEventListener('pointerdown', e => { const [x, y] = at(e), h = near(x, y); if (!h) return; grab = h.id; reg.hot = h.id; cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => {
      const [x, y] = at(e);
      if (grab) { const before = { ...P }; fig.drag(grab, x, y, P); for (const k in P) if (P[k] !== before[k]) set(k, P[k], true); restart(); draw(); return; }
      const h = near(x, y), hot = h?.id ?? null; cv.style.cursor = hot ? 'grab' : ''; if (hot !== reg.hot) { reg.hot = hot; draw(); }
    });
    const up = () => { if (grab) { grab = null; kick(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { if (!grab && reg.hot) { reg.hot = null; draw(); } });
  }
  return { stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); } };
}
