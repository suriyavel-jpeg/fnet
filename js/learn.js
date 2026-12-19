// Lessons contain concept notes, formulas, figures and common mistakes.
import { md, math } from './md.js';
import { DB, esc } from './store.js';
import { preset } from './practice.js';

// Preserve existing Practice deep links without rendering questions in Learn.
const MATCH = {
  limits: /limit|extreme|special case|dimension|units/i,
  frames: /frame|pseudo|apparent weight|effective g|elevator|accelerating (car|truck|cart|train)/i,
  icr: /instantaneous|contact point|rolling without|ladder/i,
  small: /small[- ]angle|small oscillation|approximat|binomial/i,
  cm: /cent(re|er)[- ]of[- ]mass|cm frame|reduced mass|zero-momentum/i,
};

let L = null, live = [];
const stop = () => { live.forEach(f => f.stop()); live = []; };
const data = () => L ??= fetch('data/learn.json', {cache: 'no-cache'}).then(r => r.json()).then(d => d.mods);
const kit = () => import('./fig/kit.js');
const figs = id => import(`./fig/${id}.js`).then(m => m.default, () => []);
// Include first-order expansions whose concept titles do not mention the approximation.
const linearized = new Set(['2011-10','2016-15','2018A-24','2019A-19','2019A-20','2020A-5','2020A-7','2024-6','2024-20','2026-19']);
const qsFor = m => DB.q.filter(q => !q.void && (m.tech
  ? MATCH[m.id]?.test(q.c) || (m.id==='small' && linearized.has(q.id))
  : q.t === m.id));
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
  el.querySelectorAll('.mb2').forEach(math);
  // Each card shows the chapter's first figure, moving; covers mount as they scroll into view.
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    Promise.all([kit(), figs(e.target.dataset.cov)]).then(([{ mount }, list]) => { if (list[0] && e.target.isConnected && document.getElementById("v-learn").classList.contains("on")) live.push(mount(e.target, list[0], { thumb: true })); });
  }), { rootMargin: '200px' });
  live.push({stop:()=>io.disconnect()});
  el.querySelectorAll('[data-cov]').forEach(b => io.observe(b));
}

function chapter(el, m, mods) {
  const N = mods.indexOf(m) + 1, next = mods[N % mods.length];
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
      ${h2('Common mistakes')}
      <ul class="mist">${m.traps.map(() => '<li class="md"></li>').join('')}</ul>
      <nav class="chap-f" aria-label="Chapter"><a class="btn" href="#learn-${next.id}">Chapter ${mods.indexOf(next) + 1}: ${esc(next.title)}</a></nav>
    </div></article>`;

  const all = (s, f) => el.querySelectorAll(s).forEach(f);
  all('[data-idea]', d => md(d, m.ideas[d.dataset.idea][1]));
  all('[data-fx]', d => md(d, m.formulas[d.dataset.fx][1]));
  all('.keys dt, .chap-h, .book h3', math);
  const mist = el.querySelectorAll('.mist li'); m.traps.forEach((t, k) => md(mist[k], t));
  // Figures go into the ideas section: the first before the first idea, the rest spread after later ideas.
  Promise.all([kit(), figs(m.id)]).then(([{ mount }, list]) => {
    if (!el.isConnected || location.hash !== `#learn-${m.id}`) return;
    const n = m.ideas.length;
    list.forEach((f, j) => {
      const after = j === 0 ? -1 : Math.min(n - 1, Math.round(j * n / list.length) - 1);
      const slot = el.querySelector(`.slot[data-after="${after}"]`); if (!slot) return;
      const fig = document.createElement('figure'); fig.className = 'fig';
      fig.innerHTML = `<figcaption class="mg"><b>Figure ${N}.${j + 1}</b>${esc(f.title)}</figcaption><div></div>`;
      math(fig.firstElementChild);
      slot.append(fig);
      live.push(mount(fig.lastElementChild, f));
    });
  });
}

addEventListener('hashchange', () => { if (!location.hash.startsWith('#learn')) stop(); });
