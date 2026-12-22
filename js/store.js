// State that lasts (attempts, saved, notes, settings) and the question index.
const KEY = 'fnet.v1';
const blank = () => ({ attempts: [], saved: {}, notes: {}, sessions: [], cfg: null });
export const S = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); } })();
// A pagehide save or another open tab must not restore a cleared session.
let resetting=false;
export const save = () => {
  if(resetting)return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('Local storage unavailable. Export progress from Stats before closing.'); }
};
export function resetProgress(){
  const next={...blank(),cfg:S.cfg,startAt:S.startAt,resetAt:Date.now()};
  try { localStorage.setItem(KEY,JSON.stringify(next)); }
  catch {return false;}
  resetting=true;
  location.reload();
  return true;
}
addEventListener('storage',e=>{
  if(e.key!==KEY||!e.newValue||resetting)return;
  let next;
  try {next=JSON.parse(e.newValue);} catch {return;}
  if(next.resetAt && next.resetAt!==(S.resetAt||0)){
    resetting=true;
    location.reload();
  }
});

export const TOPICS = {
  kin: 'Kinematics', dyn: "Newton's laws & statics", energy: 'Work, energy & power', mom: 'Momentum & collisions',
  rot: 'Rotational dynamics', osc: 'Oscillations & SHM', grav: 'Gravitation & orbits', fluid: 'Fluids', dim: 'Dimensional analysis & data',
};
export const TYPES = { sym: 'Algebraic symbolic', num: 'Numerical', con: 'Conceptual', multi: 'Multi-step system', graph: 'Limiting-case / graph' };
export const ERR = { concept: 'Conceptual gap', algebra: 'Algebra / sign slip', time: 'Time-pressure guess', misread: 'Misread prompt' };
export const TARGET = 180; // seconds per question on the real exam: 25 questions in 75 minutes
export const CUT = [0.6, 0.68]; // typical USAPhO qualifying band, about 15-17 of 25

export const DB = { exams: [], q: [], byId: {}, exam: {}, sol: {} };
export async function loadIndex() {
  const d = await (await fetch('data/index.json', { cache: 'no-cache' })).json();
  Object.assign(DB, d, { byId: Object.fromEntries(d.q.map(q => [q.id, q])), exam: Object.fromEntries(d.exams.map(e => [e.id, e])) });
}
const exCache = {};
export async function explanation(q) {
  exCache[q.e] ??= fetch(`data/ex/${q.e}.json`, { cache: 'no-cache' }).then(r => r.json());
  return (await exCache[q.e])[q.n];
}

// ---- attempts and stats ----
export function record(a) { S.attempts.push(a); save(); }
export const isRight = (q, ch) => !!ch && (q.void || q.acc.includes(ch));
/** First attempt per question: the honest measure, since re-solves after an explanation are not cold. */
export function firsts() {
  const seen = new Set(), out = [];
  for (const a of S.attempts) { if (seen.has(a.q) || !DB.byId[a.q] || DB.byId[a.q].void) continue; seen.add(a.q); out.push({ ...a, Q: DB.byId[a.q] }); }
  return out;
}
export function agg(list) {
  const n = list.length, c = list.filter(a => a.ok).length;
  const t = n ? list.reduce((s, a) => s + a.t, 0) / n : 0;
  return { n, c, acc: n ? c / n : null, t };
}
export const groupBy = (list, f) => list.reduce((m, a) => ((m[f(a)] ??= []).push(a), m), {});
export function lastErr(id) { for (let i = S.attempts.length - 1; i >= 0; i--) { const a = S.attempts[i]; if (a.q === id && !a.ok) return a; } return null; }
export function latest(id) { for (let i = S.attempts.length - 1; i >= 0; i--) if (S.attempts[i].q === id) return S.attempts[i]; return null; }

// ---- formatting ----
export const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const pct = x => x == null ? '–' : `${Math.round(x * 100)}%`;
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STOPS=[[0,[127,29,29]],[.52,[222,51,49]],[.60,[239,68,68]],[.68,[235,165,68]],[.83,[140,183,94]],[1,[16,185,129]]];
export function accColor(p, a = 1) {
  if (p == null) return `rgba(255,255,255,${.06 * a})`;
  let i = 1; while (i < STOPS.length - 1 && p > STOPS[i][0]) i++;
  const [p0, c0] = STOPS[i - 1], [p1, c1] = STOPS[i], k = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
  const c = c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
/** Readable text colour for an accuracy: red below the 60% band, pale red inside it, green above. */
export const accText = p => p == null ? 'var(--dim)' : p < 0.6 ? '#ff4a50' : p < 0.68 ? '#f0a19d' : '#49dca3';
export const gradCss = () => `linear-gradient(90deg, ${STOPS.map(([p, c]) => `rgb(${c}) ${p * 100}%`).join(',')})`;
export function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }
