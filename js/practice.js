// Practice: setup, the one-question focus mode, the two clocks, progressive explanations, results.
import { S, save, DB, TOPICS, TYPES, ERR, TARGET, record, explanation, latest, fmt, pct, esc, toast, accColor, accText, firsts, agg, groupBy } from './store.js';
import * as lib from './lib.js';
import { md, math } from './md.js';

const $ = (s, r = document) => r.querySelector(s);
const L5 = ['A', 'B', 'C', 'D', 'E'];
const STEPS = [['setup', 'Physical intuition and setup'], ['diagram', 'Free-body or system diagram'], ['equations', 'Governing equations and shortcuts'], ['answer', 'Limiting-case check and final answer']];
const YMIN = 2008, YMAX = 2026;
let sess = null;
export function restore(){
  if (S.active?.ids?.length && S.active.ids.every(id=>DB.byId[id])) {
    sess={...S.active,sk:{},mark:Date.now()};
    if(expired()) finish();
  }
}
const config = (S.cfg = { topics: [], y0: YMIN, y1: YMAX, n: 10, timer: 'count', reveal: 'each', ink: true, ...(S.cfg || {}) });
const conf=()=>config;
const label = q => `${DB.exam[q.e].label} · #${q.n}`;
const changed = () => document.dispatchEvent(new Event('fnet:data'));
const cur = () => sess.ids[sess.i];
const attemptOf = id => S.attempts.findLast(a => a.q === id && a.s === sess?.id);
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const ago = t => { const d = (Date.now() - t) / 864e5; return d < 1 / 24 ? rtf.format(-Math.round(d * 1440), 'minute') : d < 1 ? rtf.format(-Math.round(d * 24), 'hour') : rtf.format(-Math.round(d), 'day'); };

// Each equation gets its own line so it can be scanned in a narrow drawer.
const FORMULAS = String.raw`**Kinematics**
$v = v_0 + at$
$x = x_0 + v_0 t + \tfrac12 at^2$
$v^2 = v_0^2 + 2a\,\Delta x$
Level range $R = \dfrac{v_0^2\sin(2\theta)}{g}$
Centripetal $a_c = \dfrac{v^2}{r} = \omega^2r$

**Forces**
$\sum \vec F = m\vec a$
$f_k = \mu_k N$, $|f_s| \leq \mu_s N$
Spring $F_x = -kx$
Sliding down an incline
$a = g(\sin\theta - \mu_k\cos\theta)$

**Energy**
$W = \displaystyle\int \vec F\cdot d\vec s$
$K = \tfrac12 mv^2$, $U_g = mgh$
$U_s = \tfrac12 kx^2$
$P = \vec F\cdot\vec v$

**Momentum**
$\vec J = \displaystyle\int \vec F\,dt = \Delta\vec p$
$\vec V_{\mathrm{cm}} = \dfrac{\sum_i m_i\vec v_i}{\sum_i m_i}$
Elastic collision in one dimension
$v_2' - v_1' = u_1 - u_2$

**Rotation**
$\tau = rF\sin\phi$, $\sum\tau = I\alpha$
$L = I\omega$, $K = \tfrac12 I\omega^2$
Rolling $v_{\mathrm{cm}} = \omega R$
Hoop $I = MR^2$
Disk $I = \tfrac12 MR^2$
Solid sphere $I = \tfrac25 MR^2$
Hollow sphere $I = \tfrac23 MR^2$
Rod about centre $I = \tfrac1{12} ML^2$
Rod about end $I = \tfrac13 ML^2$
Parallel axes $I = I_{\mathrm{cm}} + Md^2$

**Oscillations**
$\omega = \sqrt{\dfrac{k}{m}}$, $T = \dfrac{2\pi}{\omega}$
Simple pendulum $T = 2\pi\sqrt{\dfrac{L}{g}}$
Physical pendulum $T = 2\pi\sqrt{\dfrac{I}{mgd}}$
$v_{\max} = A\omega$, $a_{\max} = A\omega^2$

**Gravity**
$F = \dfrac{GMm}{r^2}$, $U = -\dfrac{GMm}{r}$
$v_{\mathrm{circ}} = \sqrt{\dfrac{GM}{r}}$
$v_{\mathrm{esc}} = \sqrt{\dfrac{2GM}{r}}$
$T^2 = \dfrac{4\pi^2 a^3}{GM}$
$E = -\dfrac{GMm}{2a}$

**Fluids**
$p = p_0 + \rho gh$
$F_B = \rho_{\mathrm{fluid}} gV_{\mathrm{sub}}$
$A_1 v_1 = A_2 v_2$
$p + \tfrac12\rho v^2 + \rho gy = \text{constant}$

**Constants**
Use the value of $g$ given on your paper.
Often $g = 10\,\mathrm{N/kg}$
$G \approx 6.67\times 10^{-11}\,\mathrm{N\,m^2/kg^2}$`;

// ---------- question order and launching ----------
function order(qs) {
  const rank = q => { const a = latest(q.id); return !a ? 0 : a.ok ? 2 : 1; };
  return qs.map(q => [rank(q), Math.random(), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
export function drill(filter, n = 10) {
  const ready = DB.q.filter(q => !q.void && filter(q));
  if (!ready.length) { toast('No explained questions here yet.'); location.hash = '#practice'; return; }
  start(order(ready).slice(0, n).map(q => q.id));
}
// Prefer different questions. If the filters leave too few, reuse only what
// we need and put the question currently on screen last.
function freshSet(qs, n) {
  const previous = new Set(sess?.ids);
  const tier = q => !previous.has(q.id) ? 0 : q.id === cur() ? 2 : 1;
  return order(qs).sort((a,b) => tier(a) - tier(b)).slice(0,n).map(q => q.id);
}
export function start(ids, overrides={}) {
  // Start practice replaces the ungraded draft. Only Finish scores blanks.
  if(sess && !sess.finished && !overrides.fresh){
    if(!confirm('Finish the current session before starting another? Blank answers will be recorded as skipped.'))return;
    finish();
  }
  const c = {...conf(),...overrides};
  ids = ids.filter(id => DB.byId[id]);
  if (!ids.length) return;
  sess = { id: Date.now().toString(36), ids, i: 0, ans: {}, done: {}, t: {}, step: {}, sk: {}, timer: c.timer, reveal: c.reveal, mark: Date.now(), finished: false, fin2: false };
  sess.awaitingFirst=true;
  inFocus=true; snapshot();
  if (location.hash.startsWith('#practice-')) history.replaceState(null,'','#practice');
  if (location.hash !== '#practice') location.hash = '#practice'; else {render();scrollTo(0,0);}
}
export function render() {
  if (inFocus && sess && !sess.finished) renderQ();
  else {technique=null;renderSetup();}
}

// ---------- setup ----------
let technique=null;
export function preset(m,qs){
  const c=conf();
  technique=m.tech ? {title:m.title,ids:new Set(qs.map(q=>q.id))} : null;
  c.topics=m.tech?[]:[m.id];
  if(!pool().length){ c.y0=YMIN;c.y1=YMAX; }
  c.n=Math.max(1,Math.min(c.n,pool().length));
  renderSetup();
}
function pool() {
  const c = conf();
  return DB.q.filter(q => !q.void && (!technique || technique.ids.has(q.id)) && (!c.topics.length || c.topics.includes(q.t)) && +q.e.slice(0, 4) >= c.y0 && +q.e.slice(0, 4) <= c.y1);
}
let inFocus=false;
const expired=()=>sess && !sess.finished && !sess.pausedAt && sess.until && Date.now()>=sess.until;
function snapshot(){
  if(sess&&!sess.finished){
    const {sk,...rest}=sess;
    S.active=rest;
  } else delete S.active;
  save();
}
export function leave(){
  if(inFocus && sess && !sess.finished){ bank();saveSketch();snapshot(); }
  inFocus=false;
}
addEventListener('pagehide',()=>{if(inFocus){bank();saveSketch();snapshot();}save();});
function renderSetup() {
  inFocus=false;
  const c=conf(),el=$('#practiceBody');
  const options=(key,entries)=>`<div class="seg" data-option="${key}">${Object.entries(entries).map(([v,s])=>`<button type="button" data-val="${v}" aria-pressed="${c[key]===v}">${s}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="head"><h1>Practice</h1>${sess?`<button class="btn go" id="resume">${sess.finished?'Last results':'Resume session'}</button>`:''}</div>
  <div class="setup"><section class="panel pad">
    <h3>Topics</h3>
    ${technique?`<p id="technique">${esc(technique.title)}</p>`:''}
    <div id="tp">${Object.entries({'':'All topics',...TOPICS}).map(([t,name],i)=>`<button type="button" data-t="${t}"><span>${i?String(i).padStart(2,'0'):''}</span>${name}</button>`).join('')}</div>
  </section><section class="panel pad settings">
    <h3>Years</h3>
    <div class="yr"><div class="dual"><div class="rail"></div><div class="fill" id="yf"></div>
    ${['y0','y1'].map((k,i)=>`<input id="${k}" aria-label="${i?'Last':'First'} year" type="range" min="2008" max="2026" value="${c[k]}">`).join('')}</div>
    <div class="ends"><span id="y0o"></span><span id="y1o"></span></div></div>
    <label class="count">Problems <input type="number" required min="1" max="50" id="cn" value="${c.n}" inputmode="numeric"></label>
    <h3>Clock</h3>${options('timer',{count:'Stopwatch',down:'Exam-paced countdown'})}
    <h3>Review</h3>${options('reveal',{each:'After each answer',end:'At the end'})}
    <div><button class="btn go" id="go">Start practice</button></div>
    <span role="status" id="notice"></span>
  </section></div>
  <div class="paperline"><h3>Past papers</h3><select aria-label="Exam paper" id="paper">${[...DB.exams].reverse().map(e=>`<option value="${e.id}">${e.label}</option>`).join('')}</select><select aria-label="Question number" id="whichQ"><option value="">Full exam · 75:00</option>${Array.from({length:25},(_,i)=>`<option value="${i+1}">Question ${i+1}</option>`).join('')}</select><button id="full" class="btn go">Begin exam</button></div>`;
  lib.library(el);
  const refresh=()=>{
    el.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t?c.topics.includes(b.dataset.t):!technique&&!c.topics.length));
    for(const k of ['y0','y1']){ $('#'+k).value=c[k];$('#'+k+'o').textContent=c[k]; }
    $('#yf').style.left=(c.y0-YMIN)/18*100+'%';$('#yf').style.right=(YMAX-c.y1)/18*100+'%';
    $('#y0').style.zIndex=c.y0===YMAX?'2':'';
    $('#notice').textContent='';save();
  };
  $('#tp').onclick=e=>{
    const b=e.target.closest('[data-t]');if(!b)return;
    const t=b.dataset.t;
    technique=null;$('#technique')?.remove();
    if(location.hash.startsWith('#practice-')) history.replaceState(null,'','#practice');
    c.topics=!t?[]:c.topics.includes(t)?c.topics.filter(k=>k!==t):[...c.topics,t];
    if(c.topics.length===Object.keys(TOPICS).length)c.topics=[];
    refresh();
  };
  for(const k of ['y0','y1'])$('#'+k).oninput=e=>{
    c[k]=k==='y0'?Math.min(+e.target.value,c.y1):Math.max(+e.target.value,c.y0);refresh();
  };
  el.querySelectorAll('[data-option]').forEach(w=>w.onclick=e=>{
    const b=e.target.closest('[data-val]');if(!b)return;
    c[w.dataset.option]=b.dataset.val;[...w.children].forEach(x=>x.setAttribute('aria-pressed',x===b));save();
  });
  $('#cn').oninput=e=>{ if(e.target.validity.valid){c.n=+e.target.value;save();} $('#notice').textContent=''; };
  $('#go').onclick=()=>{
    if(!$('#cn').reportValidity())return;
    const qs=pool();
    if(qs.length<c.n){$('#notice').textContent='Include more years or topics, or request fewer problems.';return;}
    start(freshSet(qs,c.n), {fresh:true});
  };
  $('#cn').onkeydown=e=>{if(e.key==='Enter')$('#go').click();};
  $('#whichQ').onchange=()=>{ $('#full').textContent=$('#whichQ').value?'Open question':'Begin exam'; };
  $('#full').onclick=()=>{
    const n=Number($('#whichQ').value);
    const ids=DB.q.filter(q=>q.e===$('#paper').value&&(!n||q.n===n)).map(q=>q.id);
    start(ids,n?{reveal:'each'}:{timer:'down',reveal:'end'});
  };
  if(sess)$('#resume').onclick=()=>{sess.mark=Date.now();if(expired())finish();else if(sess.finished)renderSummary();else {if(sess.pausedAt)resumeClock();renderQ();scrollTo(0,0);}};
  refresh();
}
// ---------- the focus screen ----------
function navCls(id, i) {
  const c = [];
  if (i === sess.i) c.push('cur');
  if (sess.reveal === 'each' && sess.done[id]) c.push(attemptOf(id)?.ok ? 'ok' : 'no');
  else if (sess.ans[id]) c.push('ans');
  if (S.saved[id]) c.push('flag');
  return c.join(' ');
}
function renderQ() {
  inFocus=true; snapshot();
  const el = $('#practiceBody'), id = cur(), q = DB.byId[id], n = sess.ids.length, done = sess.done[id], ch = sess.ans[id], each = sess.reveal === 'each', c = conf();
  const a = done ? attemptOf(id) : null;
  el.innerHTML = `<div class="focus">
    <div class="fbar"><span class="mono">Question <b>${sess.i + 1}</b> of ${n}</span><span class="src">${label(q)}</span><button type="button" class="btn sm ghost" id="fin2">${sess.fin2 ? 'Finish now? Click again' : 'Finish'}</button><div class="timerGroup"><div class="clock" id="clk"></div><button type="button" class="btn sm" id="pauseTimer" aria-keyshortcuts="P" title="Pause or resume timers (P)">Pause</button></div></div>
    <div class="navstrip" role="toolbar" aria-label="Jump to question">${sess.ids.map((x, i) => `<button type="button" data-i="${i}" class="${navCls(x, i)}" aria-label="Question ${i + 1}"${i === sess.i ? ' aria-current="true"' : ''}>${i + 1}</button>`).join('')}</div>
    <article class="panel qcard${c.ink ? ' ink' : ''}"><div class="qimg" id="qimg"><span class="loading">Cropping the page…</span></div></article>
    <div class="choices" role="group" aria-label="Your answer">${L5.map((L, k) => {
      const cls = done && each ? (L === ch ? (a?.ok ? ' right' : ' wrong') : '') : '';
      return `<button type="button" class="choice${cls}" data-c="${L}" aria-pressed="${ch === L}"${done ? ' disabled' : ''}><small>${k + 1}</small>${L}</button>`;
    }).join('')}</div>
    <div class="actions">
      <button type="button" class="iconbtn" id="bm" aria-pressed="${!!S.saved[id]}" aria-label="Save this question" title="Save (S)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" fill="${S.saved[id] ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      <button type="button" class="btn sm ghost" id="wk">Scratch work <kbd>W</kbd></button>
      <button type="button" class="btn sm ghost" id="fm">Formulas <kbd>F</kbd></button>
      <button type="button" class="btn sm ghost" id="ink" aria-pressed="${!c.ink}">${c.ink ? 'Paper colours' : 'Dark page'}</button>
      <span class="sp"></span>
      <button type="button" class="btn" id="prev"${sess.i ? '' : ' disabled'}>Back</button>
      <button type="button" class="btn go" id="pmain"></button>
    </div>
    <div id="after" aria-live="polite"></div></div>`;
  mainLabel();
  const box = $('#qimg');
  const session=sess;
  lib.question(q,box,1.45).then(()=>{
    if(!box.isConnected || !inFocus || sess!==session || sess.finished || cur()!==id)return;
    beginClock();
    const nq=DB.byId[sess.ids[sess.i+1]];
    if(nq) setTimeout(()=>{if(inFocus && sess===session && !session.finished && cur()===id)lib.crop(nq).catch(()=>{});},400);
  });
  if (done && each) renderAfter(q, a);
  $('#notes').value = S.notes[id] || '';
  loadSketch();
  wireQ(); syncPause(); tick();
}
function mainLabel() {
  const b = $("#pmain"); if (!b) return;
  const id = cur(), last = sess.i === sess.ids.length - 1;
  if (sess.reveal === 'each') {
    if (!sess.done[id]) { b.innerHTML = 'Check answer <kbd>Enter</kbd>'; b.disabled = !sess.ans[id]; }
    else { b.innerHTML = `${last ? 'See results' : 'Next question'} <kbd>Enter</kbd>`; b.disabled = false; }
  } else { b.innerHTML = `${last ? 'Finish and see results' : 'Next question'} <kbd>Enter</kbd>`; b.disabled = false; }
}
function wireQ() {
  $('.choices').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) choose(b.dataset.c); });
  $('.navstrip').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); });
  $("#pmain").onclick = primary;
  $('#pauseTimer').onclick = togglePause;
  $('#prev').onclick = () => go(sess.i - 1);
  $('#bm').onclick = bookmark;
  $('#wk').onclick = () => drawer('dWork');
  $('#fm').onclick = () => drawer('dForm');
  $('#ink').onclick = () => { const c = conf(); c.ink = !c.ink; save(); $('.qcard').classList.toggle('ink', c.ink); $('#ink').textContent = c.ink ? 'Paper colours' : 'Dark page'; $('#ink').setAttribute('aria-pressed', !c.ink); };
  $('#fin2').onclick = () => { if (sess.fin2) finish(); else { sess.fin2 = true; $('#fin2').textContent = 'Finish now? Click again'; } };
}
function beginClock(){
  if(!sess.awaitingFirst)return;
  delete sess.awaitingFirst;
  sess.mark=Date.now();
  if(sess.timer==='down')sess.until=sess.mark+sess.ids.length*TARGET*1000;
  snapshot();syncPause();tick();
}
function syncPause(){
  const paused=!!sess.pausedAt, button=$('#pauseTimer');
  button.disabled=!!sess.awaitingFirst;
  button.textContent=paused?'Resume':'Pause';
  button.setAttribute('aria-label',paused?'Resume timer':'Pause timer');
  $('.timerGroup').classList.toggle('paused',paused);
  // Leave the paper and scratch work available for reading during a break.
  for(const item of document.querySelectorAll('.focus :is(.navstrip,.choices,#prev,#pmain,#fin2)')){
    item.inert=paused;
  }
}
function resumeClock(){
  const now=Date.now();
  if(sess.until)sess.until+=now-sess.pausedAt;
  delete sess.pausedAt;
  sess.mark=now;
}
function togglePause(){
  if(sess.awaitingFirst||sess.finished)return;
  if(expired())return finish();
  if(sess.pausedAt)resumeClock();
  else {
    bank();
    sess.pausedAt=sess.mark;
    sess.fin2=false;
    $('#fin2').textContent='Finish';
  }
  snapshot();syncPause();tick();
}
function choose(L) {
  beginClock();
  if(expired())return finish();
  const id = cur(); if (sess.done[id]) return;
  sess.ans[id] = L; snapshot();
  document.querySelectorAll('.choice').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === L));
  const nb = $(`.navstrip [data-i="${sess.i}"]`); if (nb) nb.className = navCls(id, sess.i);
  mainLabel();
}
function primary() {
  beginClock();
  if(expired())return finish();
  const id = cur();
  if (sess.reveal === 'each' && !sess.done[id]) { if (sess.ans[id]) check(); return; }
  if (sess.i === sess.ids.length - 1){
    const left=sess.ids.filter(id=>!sess.ans[id]&&!DB.byId[id].void);
    if(left.length && !confirm(`Submit with ${left.length} unanswered?`))return;
    finish();
  }else go(sess.i + 1);
}
function bank() { if(sess.awaitingFirst||sess.pausedAt)return; const id = cur(), now = Date.now(); if (!sess.done[id]) sess.t[id] = (sess.t[id] || 0) + (now - sess.mark) / 1000; sess.mark = now; }
function check() {
  const id = cur(), q = DB.byId[id], ch = sess.ans[id]; if (!ch || sess.done[id]) return;
  bank(); saveSketch(); sess.done[id] = true;
  record({ q: id, ch, ok: q.void || q.acc.includes(ch), t: Math.round(sess.t[id] || 0), at: Date.now(), s: sess.id });
  changed(); renderQ();
}
function go(i) {
  if (i < 0 || i >= sess.ids.length || i === sess.i) return;
  bank(); saveSketch(); sess.i = i; sess.mark = Date.now(); sess.fin2 = false; renderQ();
  scrollTo({ top: 0, behavior: 'smooth' });
}
function finish() {
  if(!sess||sess.finished)return;
  if(inFocus){bank();saveSketch();lib.closeZoom();}
  const show=inFocus;inFocus=false; delete S.active;
  for (const id of sess.ids) if (!sess.done[id]) {
    const q = DB.byId[id], ch = sess.ans[id] || null;
    record({ q: id, ch, ok: q.void || (!!ch && q.acc.includes(ch)), t: Math.round(sess.t[id] || 0), at: Date.now(), s: sess.id, ...(ch ? {} : { skip: true }) });
    sess.done[id] = true;
  }
  sess.finished = true; S.sessions.push({ id: sess.id, at: Date.now(), n: sess.ids.length, timer: sess.timer }); save();
  document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
  changed(); if(show){renderSummary(); scrollTo(0,0);} else if(location.hash==='#practice')renderSetup();
}
function bookmark() {
  const id = cur();
  if (S.saved[id]) delete S.saved[id]; else S.saved[id] = Date.now();
  save(); const on = !!S.saved[id];
  $('#bm').setAttribute('aria-pressed', on); $('#bm path').setAttribute('fill', on ? 'currentColor' : 'none');
  const nb = $(`.navstrip [data-i="${sess.i}"]`); if (nb) nb.className = navCls(id, sess.i);
  toast(on ? 'Saved to Error & saved' : 'Removed from saved');
}
function drawer(id) {
  const d = document.getElementById(id), open = !d.classList.contains('open');
  document.querySelectorAll('.drawer.open').forEach(x => x.classList.remove('open'));
  if (open) { d.classList.add('open'); if (id === 'dForm' && !d._done) { d._done = true; md($('#formBody'), FORMULAS); } if (id === 'dWork') sketchInit(); }
}

// ---------- after an answer ----------
function renderAfter(q, a) {
  const el = $('#after'); if (!el || !a) return;
  el.innerHTML = `<div class="verdict ${a.ok ? 'ok' : 'no'}">${a.ok ? (q.void ? 'Counted correct: AAPT dropped this question' : 'Correct') : 'Missed · saved for review'}<span class="tag">${fmt(a.t)} · target 3:00</span></div>
    ${a.ok ? '' : `<div class="etype sec"><span>What went wrong?</span>${Object.entries(ERR).map(([k, v]) => `<button type="button" class="chip" data-e="${k}" aria-pressed="${a.err === k}">${v}</button>`).join('')}</div>`}
    <div id="ex" class="sec"><button class="btn go" id="showEx">View explanation</button></div>`;
  el.querySelector('.etype')?.addEventListener('click', e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    a.err = a.err === b.dataset.e ? undefined : b.dataset.e; save();
    el.querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-pressed', x.dataset.e === a.err));
  });
  $('#showEx').onclick=()=>explainInto($('#ex'), q, { mine: a.ch, progressive: true });
}
export async function explainInto(el, q, { mine = null, progressive = true } = {}) {
  el.innerHTML = '<p class="loading">Loading the explanation…</p>';
  let ex;
  try { ex = await explanation(q); } catch { el.innerHTML = '<p class="err">The explanation did not load. Check your connection and open the question again.</p>'; return; }
  if (!ex) { el.innerHTML = '<p class="muted">No explanation for this question yet.</p>'; return; }
  let k = progressive ? 1 : 4;
  const draw = () => {
    el.innerHTML = `<section class="expl" aria-label="Explanation">
      ${STEPS.slice(0, k).map(([s, t], i) => `<div class="step" data-k="${s}"><h4><span class="n">Step ${i + 1}</span>${t}</h4><div class="md" data-s="${s}"></div></div>`).join('')}
      ${k < 4 ? `<div class="actions"><button type="button" class="btn" data-next="nx">Show step ${k + 1}: ${STEPS[k][1]} <kbd>N</kbd></button></div>` : `
      <div class="dist"><h4>Choice by choice</h4>${L5.map(L => {
        const right = q.acc.includes(L);
        return `<details class="${right ? 'c' : ''}${L === mine ? ' mine' : ''}"${L === mine && !right ? ' open' : ''}><summary><span class="L">${L}</span>${right ? 'The answer' : 'Where it comes from'}${L === mine ? '<span class="w">your choice</span>' : ''}</summary><div class="md" data-s="${L}"></div></details>`;
      }).join('')}</div>`}
      ${ex.flag ? `<p class="flagnote">${esc(ex.flag)}</p>` : ''}
    </section>`;
    el.querySelectorAll('.md[data-s]').forEach(m => md(m, ex[m.dataset.s] || ''));
    if(q.fig && k>=2)el.querySelector('[data-s="diagram"]').insertAdjacentHTML('beforeend',`<img class="worked" alt="${esc(q.c)}" src="img/${q.id}.svg">`);
    if(k===4)el.insertAdjacentHTML('beforeend',`<a href="${DB.exam[q.e].solutions}#page=${q.sp}" target="_blank" rel="noopener">AAPT solution</a>`);
    el.querySelector('[data-next]')?.addEventListener('click', () => { k++; draw(); const st = el.querySelectorAll('.step'); st[st.length - 1]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  };
  draw();
}

// ---------- results ----------
function renderSummary() {
  const el = $('#practiceBody'), at = sess.ids.map(id=>attemptOf(id)).filter(a=>a && !DB.byId[a.q].void), n = at.length, c = at.filter(a => a.ok).length;
  const acc = n ? c / n : 0, t = n ? at.reduce((s, a) => s + a.t, 0) / n : 0, missed = at.filter(a => !a.ok).map(a => a.q), slow = at.filter(a => a.t > 270).length;
  el.innerHTML = `<div class="head"><div><h1>Session results</h1><p>${c} of ${n} correct${slow ? `, ${slow} took longer than 4:30` : ''}. ${n<sess.ids.length?'Dropped questions are excluded.':''}</p></div></div>
    <div class="panel pad score">
      <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${pct(acc)} correct"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="${accColor(acc)}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(acc * 326.7).toFixed(1)} 326.7" transform="rotate(-90 60 60)"/><text x="60" y="67" text-anchor="middle" fill="#ededed" font-family="Geist, sans-serif" font-size="22">${pct(acc)}</text></svg>
      <div class="kpis" style="margin:0">
        <div class="kpi"><div class="v">${c}/${n}</div><div class="l">correct</div></div>
        <div class="kpi"><div class="v">${fmt(t)}</div><div class="l">per question</div><div class="s" style="color:${t > TARGET ? '#ff4a50' : '#d2a2ff'}">${t > TARGET ? `${fmt(t - TARGET)} over` : `${fmt(TARGET - t)} under`} 3:00</div></div>
        <div class="kpi"><div class="v">${(acc * 25).toFixed(1)}</div><div class="l">out of 25 at this rate</div><div class="s" style="color:${accText(acc)}">first-pass estimate</div></div>
        <div class="kpi"><div class="v">${slow}</div><div class="l">over 4:30</div></div>
      </div>
    </div>
    <div class="actions sec">${missed.length ? `<button type="button" class="btn go" id="redo">Redo the ${missed.length} you missed</button>` : ''}<button type="button" class="btn" id="new">New session</button><a class="btn ghost" href="#stats">Open stats</a></div>
    <div class="elist sec">${at.map((a, i) => { const q = DB.byId[a.q]; return `<div class="erow panel"><div class="thumb"><canvas data-q="${q.id}"></canvas></div><div><div class="t1">${i + 1}. ${label(q)} · ${TOPICS[q.t]}</div><div class="t2">${esc(q.caption ?? q.c)}</div><div class="tags">${a.ok ? '<span class="tagc ok">Correct</span>' : `<span class="tagc no">${a.ch ? `Chose ${a.ch}` : 'Skipped'}</span>`}<span class="tagc">${fmt(a.t)}</span></div></div><div class="acts"><button type="button" class="btn sm" data-rev="${q.id}">Explanation</button></div></div>`; }).join('')}</div>`;
  $('#redo')?.addEventListener('click', () => start(missed));
  $('#new').onclick = () => { sess = null; render(); };
  el.querySelector('.elist').addEventListener('click', e => { const b = e.target.closest('[data-rev]'); if (b) review(b.dataset.rev); });
  lazyThumbs(el);
}

// ---------- shared: thumbnails and the review dialog ----------
export function lazyThumbs(root) {
  root.querySelectorAll('.t2').forEach(math);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const cv = e.target, q = DB.byId[cv.dataset.q];
    if (!q)return;
    if (!lib.have.has(q.e)) { cv.replaceWith(Object.assign(document.createElement('span'), { className: 'pool', textContent: label(q) })); return; }
    lib.crop(q, 1.2).then(src => { cv.width = src.width; cv.height = Math.min(src.height, Math.round(src.width * 0.56)); cv.getContext('2d').drawImage(src, 0, 0); if (conf().ink) cv.style.filter = 'invert(.9) hue-rotate(180deg)'; lib.enableZoom(cv,q,src); }).catch(() => {});
  }), { rootMargin: '200px' });
  root.querySelectorAll('canvas[data-q]').forEach(c => io.observe(c));
}
export function review(id) {
  const q = DB.byId[id]; if (!q) return;
  const tries = S.attempts.filter(a => a.q === id);
  $('#dlgT').textContent = `${label(q)} · ${TOPICS[q.t]} · ${TYPES[q.y]}`;
  $('#dlgB').innerHTML = `<div class="qcard${conf().ink ? ' ink' : ''}"><div class="qimg"><span class="loading">Cropping the page…</span></div></div>
    <p class="pool">${tries.map(a => `${a.ch ? `Chose ${a.ch}` : 'Skipped'} ${a.ok ? '✓' : '✗'} in ${fmt(a.t)}, ${ago(a.at)}`).join(' · ') || 'Not attempted yet'}</p>
    ${S.notes[id] ? `<div class="panel idea"><h3>Your notes</h3><p style="white-space:pre-wrap;margin:0">${esc(S.notes[id])}</p></div>` : ''}
    ${S.drawings?.[id] ? `<details class="sol"><summary>Your sketch</summary><img class="worked" alt="Saved scratch work" src="${esc(S.drawings[id])}"></details>`:''}
    <div id="dex"></div>`;
  const box = $('#dlgB .qimg');
  lib.question(q,box);
  explainInto($('#dex'), q, { mine: tries.at(-1)?.ch });
  const d = $('#dlg'); if (!d.open) d.showModal();
}

// ---------- scratch pad and notes ----------
const pen = { col: '#ece9e4', erase: false };
function sketchInit() {
  const cv = $('#sketch'); if (cv._ok) return; cv._ok = true;
  cv.width = 880; cv.height = 680;
  const ctx = cv.getContext('2d'); let down = false, last = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { down = true; last = pt(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!down) return; const p = pt(e);
    ctx.globalCompositeOperation = pen.erase ? 'destination-out' : 'source-over'; ctx.strokeStyle = pen.col; ctx.lineWidth = pen.erase ? 28 : 3.2; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; cv._dirty = true;
  });
  const up = () => { down = false; saveSketch(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const set = (b, col, erase) => { pen.col = col; pen.erase = erase; ['penC', 'penA', 'penE'].forEach(x => $('#' + x).setAttribute('aria-pressed', x === b)); };
  $('#penC').onclick = () => set('penC', '#ece9e4', false);
  $('#penA').onclick = () => set('penA', '#ff4a50', false);
  $('#penE').onclick = () => set('penE', pen.col, true);
  $('#penX').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); cv._dirty = true; saveSketch(); };
  loadSketch();
}
function saveSketch() { const cv = $('#sketch'); if (sess && cv._ok && cv._dirty) { S.drawings??={};
    const value=cv.toDataURL('image/webp',0.8);
    if(value!==S.drawings[cur()] && JSON.stringify({...S,drawings:{...S.drawings,[cur()]:value}}).length<3500000){
      S.drawings[cur()]=value; save();
    }else if(value!==S.drawings[cur()])toast('Storage nearly full. This sketch will last for this session.');
    sess.sk[cur()] = value; cv._dirty = false; } }
function loadSketch() {
  const cv = $('#sketch'); if (!cv._ok || !sess) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); cv._dirty = false;
  const id=cur(),src = sess.sk[id]||S.drawings?.[id]; if (src) { const im = new Image(); im.onload = () => {if(sess && cur()===id&&!cv._dirty)ctx.drawImage(im, 0, 0);}; im.src = src; }
}
let noteT = 0;
$('#notes').addEventListener('input', e => { if (!sess) return; const id = cur(); S.notes[id] = e.target.value; if (!S.notes[id]) delete S.notes[id]; clearTimeout(noteT); noteT = setTimeout(save, 400); });

// ---------- clock ----------
function tick(){
  if(expired())return finish();
  const el = $('#clk'); if (!inFocus || !el || !sess || sess.finished) return;
  if(sess.awaitingFirst){el.textContent=fmt(sess.timer==='down'?sess.ids.length*TARGET:0);return;}
  const id = cur(), live = sess.done[id] || sess.pausedAt ? 0 : (Date.now() - sess.mark) / 1000;
  const used = Object.values(sess.t).reduce((a, b) => a + b, 0) + live, here = (sess.t[id] || 0) + live;
  if (sess.timer === 'down') {
    const n = sess.ids.length, rem = Math.ceil((sess.until-(sess.pausedAt||Date.now()))/1000), k = sess.ids.filter(x => sess.ans[x] || sess.done[x]).length;
    const behind = TARGET*n-rem - TARGET * (k + (sess.ans[id] || sess.done[id] ? 0 : 1));
    el.innerHTML = `${rem < 0 ? '+' : ''}${fmt(Math.abs(rem))}<small>${rem < 0 ? 'over time' : behind > 0 ? `${fmt(behind)} behind pace` : 'on pace'}</small>`;
    el.style.color = rem < 0 ? '#ff4a50' : behind > 60 ? '#ff8a84' : behind > 0 ? '#e8b4b1' : '';
  } else {
    el.innerHTML = `${fmt(used)}<small>this one ${fmt(here)}</small>`;
    el.style.color = here > 270 && !sess.done[id] ? '#ff4a50' : here > TARGET && !sess.done[id] ? '#e8b4b1' : '';
  }
}
setInterval(tick,250);

// ---------- keyboard ----------
document.addEventListener('keydown', e => {
  if (!inFocus || !sess || sess.finished || !$('#v-practice').classList.contains('on') || $('dialog[open]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  if(k==='p'){e.preventDefault();if(!e.repeat)togglePause();return;}
  if(sess.pausedAt)return;
  let i = '12345'.indexOf(k); if (i < 0 && k.length === 1) i = 'abcde'.indexOf(k);
  if (i >= 0) { choose(L5[i]); e.preventDefault(); return; }
  if (k === 'enter') { if(e.target.closest('a,summary'))return; if (e.target.closest('button') && e.target.id !== "pmain" && !e.target.matches('.choice')) return; primary(); e.preventDefault(); }
  else if (k === 'arrowright') go(sess.i + 1);
  else if (k === 'arrowleft') go(sess.i - 1);
  else if (k === 's') bookmark();
  else if (k === 'w') drawer('dWork');
  else if (k === 'f') drawer('dForm');
  else if (k === 'n') $('#ex [data-next]')?.click();
});
