// fnet entry: router, the solved count, home.
import { loadIndex, DB, S, save } from './store.js';
import * as lib from './lib.js';
import { cursor } from './cursor.js';
import * as learn from './learn.js';
import * as practice from './practice.js';
import * as more from './more.js';

const $ = s => document.querySelector(s);
cursor();

try { await loadIndex(); } catch { $('#main').insertAdjacentHTML('afterbegin', '<p class="err" style="padding:20px">fnet could not load its question index. Reload the page to try again.</p>'); }
await lib.init();practice.restore();

function tele() {
  $('#tN').textContent = new Set(S.attempts.filter(a=>a.ok && !a.skip && DB.byId[a.q] && !DB.byId[a.q].void).map(a=>a.q)).size;
}


const MORE = ['errors', 'stats', 'tips'];
function route() {
  const h = location.hash.slice(1) || 'home';
  const v = h === 'learn' || h.startsWith('learn-') ? 'learn' : h === 'practice' || h.startsWith('practice-') ? 'practice' : MORE.includes(h) ? 'more' : 'home';
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === `v-${v}`));
  document.querySelectorAll('[data-nav]').forEach(a => a.setAttribute('aria-current', a.dataset.nav === v ? 'page' : 'false'));
  scrollTo(0,0);
  document.querySelectorAll('.drawer.open').forEach(d=>d.classList.remove('open'));
  if (v !== 'practice') practice.leave();
  if ($('#dlg').open) $('#dlg').close();
  if (v === 'home') learn.toc($('#homeToc'));
  else if (v === 'learn') learn.render(h.startsWith('learn-') ? h.slice(6) : null);
  else if (v === 'practice' && h.startsWith('practice-')) learn.prepare(h.slice(9));
  else if (v === 'practice') practice.render();
  else more.render(h);
}
addEventListener('hashchange', route);
document.addEventListener('fnet:data', () => { tele();  });

// skip link, drawers, dialog
$('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').setAttribute('tabindex', '-1'); $('#main').focus(); });
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) c.closest('.drawer').classList.remove('open'); });
$('#dlgX').onclick = () => $('#dlg').close();
$('#dlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open')); });

route(); tele();

document.querySelectorAll('.top a[data-nav]').forEach(a=>a.addEventListener('click', e=>{
  if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  if (a.hash==='#practice') practice.leave();
  if (a.hash===location.hash) {e.preventDefault();route();}
  scrollTo(0,0);
}));

// AAPT opening instant. An individual testing center may choose a later start.
const opening = Date.parse('2027-02-09T18:00:00Z');
const exam = ()=> S.startAt || opening;
function countdown(){
  const now=Date.now(), end=new Date(exam()), start=new Date(end);
  start.setMonth(start.getMonth()-3);
  const hidden=now<start || now>=end;
  $('#deadline').hidden=hidden;
  if(hidden) return;
  const s=Math.ceil((end-now)/1000);
  $('#remain').textContent=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');
  const opts={month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'};
  const format=new Intl.DateTimeFormat('en-US',opts);
  $('#localDate').textContent=S.startAt ? format.format(end) : format.formatRange(end,new Date(opening+3*3600000));
}
function editTime(){
  const d=new Date(exam()),local=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  $('#dlgT').textContent='Exam start';
  $('#dlgB').innerHTML=`<form id="examTime"><label>Local time · ${Intl.DateTimeFormat().resolvedOptions().timeZone} <input type="datetime-local" value="${local}" required></label><div class="actions sec"><button class="btn go">Save time</button><button class="btn" type="button" id="resetTime">Use AAPT opening time</button></div></form>`;
  const set=t=>{ S.startAt=t;save();countdown();$('#dlg').close(); };
  $('#examTime').onsubmit=e=>{e.preventDefault();set(+new Date($('#examTime input').value));};
  $('#resetTime').onclick=()=>set(null);
  $('#dlg').showModal();
}
$('#localDate').onclick=e=>{e.preventDefault();editTime();};
document.addEventListener('click',e=>{if(e.target.closest('#setExam'))editTime();});
countdown(); setInterval(countdown,1000);
