// Lessons, set like a textbook: nine chapters on the syllabus and five on exam technique.
// A chapter has key results, the ideas the exam tests with moving figures (js/fig/<id>.js), worked examples,
// two real exam problems with solutions, common mistakes, and every exam question on the topic.
import { md } from './md.js';
import { S, DB, TOPICS, TYPES, groupBy, esc, latest } from './store.js';
import { drill, review, explainInto, preset } from './practice.js';
import * as lib from './lib.js';

// Technique chapters list the exam questions whose concept line matches the technique.
const MATCH = {
  limits: /limit|extreme|special case|dimension|units/i,
  frames: /frame|pseudo|apparent weight|effective g|elevator|accelerating (car|truck|cart|train)/i,
  icr: /instantaneous|contact point|rolling without|ladder/i,
  small: /small[- ]angle|small oscillation|approximat|binomial/i,
  cm: /cent(re|er)[- ]of[- ]mass|cm frame|reduced mass|zero-momentum/i,
};

let L = null, live = [];
const stop = () => { live.forEach(f => f.stop()); live = []; };
const data = () => L ??= fetch('data/learn.json').then(r => r.json()).then(d => d.mods);
const kit = () => import('./fig/kit.js');
const figs = id => import(`./fig/${id}.js`).then(m => m.default, () => []);
// Include first-order expansions whose concept titles do not mention the approximation.
const linearized = new Set(['2011-10','2016-15','2018A-24','2019A-19','2019A-20','2020A-5','2020A-7','2024-6','2024-20','2026-19']);
const qsFor = m => DB.q.filter(q => !q.void && (m.tech
  ? MATCH[m.id]?.test(q.c) || (m.id==='small' && linearized.has(q.id))
  : q.t === m.id));
const label = q => `${DB.exam[q.e].label} #${q.n}`;

export async function render(id) {
  stop();
  const el = document.getElementById('learnBody');
  let mods;
  try { mods = await data(); } catch { L = null; el.innerHTML = '<p class="err">The lessons did not load. Reload the page to try again.</p>'; return; }
  if(!document.querySelector('#v-learn').classList.contains('on'))return;
  const m = mods.find(x => x.id === id);
  document.querySelector('#v-learn').classList.toggle('directory',!m);
  m ? chapter(el, m, mods) : index(el, mods);
}

// The home page's table of contents.
export async function toc(el) {
  let mods; try { mods = await data(); } catch { el.innerHTML = ''; return; }
  const row = m => `<li><span class="n">${mods.indexOf(m)+1}</span><span>${esc(m.title)}</span><span class="lead"></span></li>`;
  el.innerHTML = ['Syllabus','Exam techniques'].map((title,i)=>`<section><h2>${title}</h2><ol>${mods.filter(m=>!!m.tech===!!i).map(row).join('')}</ol></section>`).join('');
}

export async function prepare(id){
  const m=(await data()).find(x=>x.id===id);
  if(location.hash!=='#practice-'+id)return;
  if(!m){location.replace('#practice');return;}
  preset(m,qsFor(m));
}

function index(el, mods) {
  const card = m => {
    return `<a class="mod" href="#learn-${m.id}"><div class="cov" data-cov="${m.id}"></div><div class="mb2"><h3><span class="n">${mods.indexOf(m) + 1}</span>${esc(m.title)}</h3><p>${esc(m.blurb)}</p>
      </div></a>`;
  };
  el.innerHTML = `<h2 class="group-h">The syllabus</h2><div class="mods">${mods.filter(x => !x.tech).map(card).join('')}</div>
    <h2 class="group-h">Exam technique</h2><div class="mods">${mods.filter(x => x.tech).map(card).join('')}</div>`;
  // Each card shows the chapter's first figure, moving; covers mount as they scroll into view.
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    Promise.all([kit(), figs(e.target.dataset.cov)]).then(([{ mount }, list]) => { if (list[0] && e.target.isConnected && document.getElementById("v-learn").classList.contains("on")) live.push(mount(e.target, list[0], { thumb: true })); });
  }), { rootMargin: '200px' });
  live.push({stop:()=>io.disconnect()});
  el.querySelectorAll('[data-cov]').forEach(b => io.observe(b));
}

function chapter(el, m, mods) {
  const N = mods.indexOf(m) + 1, next = mods[N % mods.length], qs = qsFor(m), exam = pickExamples(qs);
  let sec = 0; const h2 = t => `<h2><span class="sn">${N}.${++sec}</span>${t}</h2>`;
  const ideas = m.ideas.map(([h], k) => `<h3><span class="sn">${N}.2.${k + 1}</span>${esc(h)}</h3><div class="md" data-idea="${k}"></div><div class="slot" data-after="${k}"></div>`).join('');
  el.innerHTML = `<article class="chap">
    <a class="back" href="#learn">All chapters</a>
    <header class="chap-h"><div class="num">${N}</div><h1>${esc(m.title)}</h1><div><p>${esc(m.blurb)}</p>
      </div></header>
    <div class="book">
      ${h2('Key results')}
      <div class="box"><dl class="keys">${m.formulas.map(([n, , w], k) => `<div><dt>${esc(n)}<small>${esc(w)}</small></dt><dd data-fx="${k}"></dd></div>`).join('')}</dl></div>
      ${h2('What the exam tests')}
      <div class="slot" data-after="-1"></div>
      ${ideas}
      ${h2('Worked examples')}
      ${m.examples.map((x, k) => `<div class="box"><h4>Example ${N}.${k + 1}<span>${esc(x.title)}</span></h4><div class="md" data-x="${k}" data-f="prompt"></div>
        <details class="sol"><summary>Solution</summary><div><ol>${x.steps.map((_, s) => `<li class="md" data-x="${k}" data-s="${s}"></li>`).join('')}</ol><div class="ans md" data-x="${k}" data-f="answer"></div></div></details></div>`).join('')}
      ${exam.length ? `${h2('From the real exam')}${exam.map((q, k) => `<div class="box exq" data-q="${q.id}"><h4>Problem ${N}.${k + 1}<span>${esc(DB.exam[q.e].label)}, question ${q.n}</span></h4>
        <div class="qimg${S.cfg?.ink === false ? '' : ' ink'}"><span class="loading">Loading the question…</span></div>
        <details class="sol"><summary>Solution</summary><div class="xpl"></div></details></div>`).join('')}` : ''}
      ${h2('Common mistakes')}
      <ul class="mist">${m.traps.map(() => '<li class="md"></li>').join('')}</ul>
      ${qs.length ? `${h2('Past problems')}
        ${Object.entries(groupBy(qs, q => q.y)).map(([y, list]) => `<div class="qgroup"><h3>${TYPES[y]}</h3>${list.map(q => { const a = latest(q.id); return `<button type="button" class="qrow" data-rev="${q.id}"><span class="y">${label(q)}</span><span>${esc(q.c)}</span><span class="st ${a ? (a.ok ? 'ok' : 'no') : ''}">${a ? (a.ok ? 'right' : 'missed') : ''}</span></button>`; }).join('')}</div>`).join('')}` : ''}
      <nav class="chap-f" aria-label="Chapter"><button type="button" class="btn go" id="drillBtn">${m.tech ? 'Practise a mixed set' : `Practise ${TOPICS[m.id].toLowerCase()}`}</button><a class="btn" href="#learn-${next.id}">Chapter ${mods.indexOf(next) + 1}: ${esc(next.title)}</a></nav>
    </div></article>`;

  const all = (s, f) => el.querySelectorAll(s).forEach(f);
  all('[data-idea]', d => md(d, m.ideas[d.dataset.idea][1]));
  all('[data-fx]', d => md(d, m.formulas[d.dataset.fx][1]));
  all('.md[data-f]', d => md(d, (d.dataset.f === 'answer' ? '**Answer.** ' : '') + m.examples[d.dataset.x][d.dataset.f]));
  all('li.md[data-s]', d => md(d, m.examples[d.dataset.x].steps[d.dataset.s]));
  const mist = el.querySelectorAll('.mist li'); m.traps.forEach((t, k) => md(mist[k], t));
  el.onclick = e => { const b = e.target.closest('[data-rev]'); if (b) review(b.dataset.rev); };
  el.querySelector('#drillBtn').onclick = () => drill(m.tech ? (m.related?.length ? q => m.related.includes(q.t) : () => true) : q => q.t === m.id, 10);

  // Real exam problems: the crop loads when it comes near the screen, the solution when it is opened.
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); showCrop(e.target, DB.byId[e.target.dataset.q]); } }), { rootMargin: '300px' });
  live.push({stop:()=>io.disconnect()});
  all('.exq', b => { io.observe(b); b.querySelector('details').addEventListener('toggle', ev => { const d = ev.currentTarget; if (d.open && !d._ok) { d._ok = true; explainInto(d.querySelector('.xpl'), DB.byId[b.dataset.q]); } }); });

  // Figures go into the ideas section: the first before the first idea, the rest spread after later ideas.
  Promise.all([kit(), figs(m.id)]).then(([{ mount }, list]) => {
    if (!el.isConnected || location.hash !== `#learn-${m.id}`) return;
    const n = m.ideas.length;
    list.forEach((f, j) => {
      const after = j === 0 ? -1 : Math.min(n - 1, Math.round(j * n / list.length) - 1);
      const slot = el.querySelector(`.slot[data-after="${after}"]`); if (!slot) return;
      const fig = document.createElement('figure'); fig.className = 'fig';
      fig.innerHTML = `<figcaption class="mg"><b>Figure ${N}.${j + 1}</b>${esc(f.title)}</figcaption><div></div>`;
      slot.append(fig);
      live.push(mount(fig.lastElementChild, f));
    });
  });
}

// Two real questions per chapter: different kinds, longest target time first (those have the richest solutions).
function pickExamples(qs) {
  const out = [], kinds = new Set();
  for (const q of [...qs].sort((a, b) => b.s - a.s)) { if (out.length === 2) break; if (!kinds.has(q.y)) { kinds.add(q.y); out.push(q); } }
  return out;
}
function showCrop(b, q) {
  lib.question(q,b.querySelector('.qimg'));

}

addEventListener('hashchange', () => { if (!location.hash.startsWith('#learn')) stop(); });
