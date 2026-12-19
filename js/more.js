// More: Error & saved, Stats, Tips. Everything here is computed from the student's own attempts.
import { md } from './md.js';
import { S, save, explanation, DB, TOPICS, TYPES, ERR, TARGET, firsts, agg, groupBy, lastErr, latest, fmt, pct, esc, accColor, accText, gradCss, toast } from './store.js';
import { start, review, drill, lazyThumbs } from './practice.js';

const $ = s => document.querySelector(s);
const F = { t: '', e: '', err: '', show: 'all' };
const label = q => `${DB.exam[q.e].label} · #${q.n}`;
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

export function render(sub) {
  document.querySelectorAll('[data-sub]').forEach(a => a.setAttribute('aria-current', a.dataset.sub === sub ? 'page' : 'false'));
  const body=$('#moreBody');
  ({errors,stats,tips})[sub](body);
  if(sub==='stats')backups(body);
}

// ---------- Error & saved ----------
function errors(el) {
  const ids = new Set([...S.attempts.filter(a => !a.ok && !DB.byId[a.q]?.void).map(a => a.q), ...Object.keys(S.saved)]);
  const all = [...ids].map(id => DB.byId[id]).filter(Boolean).map(q => ({ q, miss: lastErr(q.id), sv: S.saved[q.id], last: latest(q.id) }));
  const rows = all.filter(r => (!F.t || r.q.t === F.t) && (!F.e || r.q.e === F.e)
      && (!F.err || (F.err === 'none' ? r.miss && !r.miss.err : r.miss?.err === F.err))
      && (F.show === 'all' || (F.show === 'missed' ? r.miss : F.show === 'saved' ? r.sv : r.miss && !r.last?.ok)))
    .sort((a, b) => Math.max(b.miss?.at || 0, b.sv || 0) - Math.max(a.miss?.at || 0, a.sv || 0));
  const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
  el.innerHTML = `<div class="filters">
      <select id="ft" aria-label="Topic">${opt('', 'All topics', F.t)}${Object.entries(TOPICS).map(([k, v]) => opt(k, v, F.t)).join('')}</select>
      <select id="fe" aria-label="Exam">${opt('', 'All years', F.e)}${DB.exams.map(e => opt(e.id, e.label, F.e)).join('')}</select>
      <select id="fr" aria-label="Error type">${opt('', 'Any error type', F.err)}${Object.entries(ERR).map(([k, v]) => opt(k, v, F.err)).join('')}${opt('none', 'Not tagged yet', F.err)}</select>
      <select id="fs" aria-label="Show">${opt('all', 'Missed and saved', F.show)}${opt('missed', 'Missed', F.show)}${opt('open', 'Missed, not fixed yet', F.show)}${opt('saved', 'Saved', F.show)}</select>
      <span style="flex:1"></span>
      ${rows.length ? `<button type="button" class="btn go" id="rpall">Re-practice ${Math.min(rows.length, 50) === rows.length ? 'these' : 'the first'} ${Math.min(rows.length, 50)}</button>` : ''}
    </div>
    ${rows.length ? `<div class="elist">${rows.map(({ q, miss, sv, last }) => `<div class="erow panel">
      <div class="thumb"><canvas data-q="${q.id}"></canvas></div>
      <div><div class="t1">${label(q)} · ${TOPICS[q.t]} · ${TYPES[q.y]}</div><div class="t2">${esc(q.c)}</div>
        <div class="tags">${miss ? `<span class="tagc no">${miss.ch ? `Chose ${miss.ch}` : 'Skipped'}${miss.err ? ` · ${ERR[miss.err]}` : ''}</span>` : ''}${miss && last?.ok && last.at > miss.at ? '<span class="tagc ok">Fixed on a retry</span>' : ''}${sv ? '<span class="tagc sv">Saved</span>' : ''}</div></div>
      <div class="acts">${miss ? `<select data-err="${q.id}" aria-label="Error type for ${label(q)}">${opt('', 'Tag the error…', miss.err || '')}${Object.entries(ERR).map(([k, v]) => opt(k, v, miss.err || '')).join('')}</select>` : ''}
        <button type="button" class="btn sm" data-rev="${q.id}">Explanation</button><button type="button" class="btn sm" data-rp="${q.id}">Re-practice</button>${sv ? `<button type="button" class="btn sm ghost" data-uns="${q.id}">Unsave</button>` : ''}</div>
    </div>`).join('')}</div>`
    : `<div class="empty panel"><h3>${all.length ? 'Nothing matches these filters' : 'Nothing here yet'}</h3><p>${all.length ? 'Loosen a filter to see more.' : 'Every question you miss lands here on its own, with the choice you made. Questions you save with the bookmark (or S) during practice show up here too.'}</p>${all.length ? '' : '<a class="btn go" href="#practice">Start practice</a>'}</div>`}`;
  el.querySelector('.filters').addEventListener('change', e => {
    const m = { ft: 't', fe: 'e', fr: 'err', fs: 'show' }[e.target.id]; if (!m) return;
    F[m] = e.target.value; errors(el);
  });
  $('#rpall')?.addEventListener('click', () => {
    const ok = rows.map(r => r.q.id);
    if (!ok.length) return toast('No questions match these filters.');
    start(shuffle(ok).slice(0, 50));
  });
  el.querySelector('.elist')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rev) review(b.dataset.rev);
    else if (b.dataset.rp) start([b.dataset.rp]);
    else if (b.dataset.uns) { delete S.saved[b.dataset.uns]; save(); errors(el); }
  });
  el.querySelector('.elist')?.addEventListener('change', e => {
    const id = e.target.dataset.err; if (!id) return;
    const a = lastErr(id); if (a) { a.err = e.target.value || undefined; save(); toast(a.err ? `Tagged: ${ERR[a.err]}` : 'Tag removed'); }
  });
  lazyThumbs(el);
}

// ---------- Stats ----------
const kpi = (v, l, s, col) => `<div class="kpi panel"><div class="v">${v}</div><div class="l">${l}</div><div class="s"${col ? ` style="color:${col}"` : ''}>${s}</div></div>`;
function bars(names, g) {
  return Object.entries(names).map(([k, v]) => ({ v, a: agg(g[k] || []) }))
    .sort((x, y) => (x.a.n ? x.a.acc : 2) - (y.a.n ? y.a.acc : 2))
    .map(({ v, a }) => `<div class="bar"><span>${v} <small class="muted">${a.n ? `(${a.c}/${a.n})` : ''}</small></span>
      <span class="tr" role="img" aria-label="${v}: ${a.n ? `${pct(a.acc)}, ${a.c} of ${a.n}` : 'no questions yet'}"><i style="width:${a.n ? Math.max(2, a.acc * 100) : 0}%;background:${accColor(a.acc)}"></i><span class="cut" style="left:60%"></span><span class="cut" style="left:68%"></span></span>
      <span class="num" style="color:${a.n ? accText(a.acc) : 'var(--dim)'}">${a.n ? pct(a.acc) : '–'}</span><span class="tm">${a.n ? fmt(a.t) : ''}</span></div>`).join('');
}
function hist(fs) {
  const B = 13, ok = Array(B).fill(0), no = Array(B).fill(0);
  fs.forEach(a => { const i = Math.min(B - 1, Math.floor(a.t / 30)); (a.ok ? ok : no)[i]++; });
  const max = Math.max(1, ...ok.map((v, i) => v + no[i])), W = 600, H = 220, l = 34, b = 26, t = 14, cw = (W - l - 10) / B, y = v => H - b - v / max * (H - b - t);
  let s = '';
  for (let i = 0; i < B; i++) {
    const x = l + i * cw + 3, w = cw - 6;
    if (ok[i]) s += `<rect x="${x}" y="${y(ok[i])}" width="${w}" height="${H - b - y(ok[i])}" rx="3" fill="#b45cff" fill-opacity=".8"><title>${ok[i]} correct</title></rect>`;
    if (no[i]) s += `<rect x="${x}" y="${y(ok[i] + no[i])}" width="${w}" height="${y(ok[i]) - y(ok[i] + no[i])}" rx="3" fill="#e1262c" fill-opacity=".75"><title>${no[i]} missed</title></rect>`;
    if (i % 2 === 0) s += `<text x="${l + i * cw}" y="${H - 8}" text-anchor="middle">${i === B - 1 ? '6:00+' : fmt(i * 30)}</text>`;
  }
  for (const [sec, lab] of [[180, '3:00'], [270, '4:30']]) { const x = l + sec / 30 * cw; s += `<line x1="${x}" y1="${t}" x2="${x}" y2="${H - b}" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 4"/><text x="${x + 4}" y="${t + 8}">${lab}</text>`; }
  s += `<text x="${l - 6}" y="${y(max) + 4}" text-anchor="end">${max}</text><text x="${l - 6}" y="${H - b}" text-anchor="end">0</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Histogram of time per question, correct in purple and missed in red">${s}</svg>`;
}
function trend() {
  const by = new Map();
  for (const a of S.attempts) { if (!a.s||DB.byId[a.q]?.void) continue; if (!by.has(a.s)) by.set(a.s, []); by.get(a.s).push(a); }
  const pts = [...by.values()].map(agg).filter(a => a.n >= 2);
  if (pts.length < 2) return '<p class="muted">Two sessions of two or more questions and this fills in.</p>';
  const W = 600, H = 220, l = 34, b = 22, t = 12, X = i => l + i / (pts.length - 1) * (W - l - 14), Y = p => H - b - p * (H - b - t);
  let s = `<rect x="${l}" y="${Y(0.68)}" width="${W - l - 14}" height="${Y(0.6) - Y(0.68)}" fill="#e1262c" fill-opacity=".08"/>`;
  for (const p of [0, 0.5, 1]) s += `<text x="${l - 6}" y="${Y(p) + 4}" text-anchor="end">${p * 100}%</text><line x1="${l}" y1="${Y(p)}" x2="${W - 14}" y2="${Y(p)}" stroke="rgba(255,255,255,.06)"/>`;
  s += `<polyline fill="none" stroke="#a1a1a6" stroke-width="1.5" points="${pts.map((p, i) => `${X(i)},${Y(p.acc)}`).join(' ')}"/>`;
  s += pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.acc)}" r="4.5" fill="${accColor(p.acc)}"><title>Session ${i + 1}: ${pct(p.acc)} of ${p.n}</title></circle>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy by session">${s}</svg>`;
}
function stats(el) {
  const fs = firsts();
  if (!fs.length) { el.innerHTML = '<div class="empty panel"><h3>No numbers yet</h3><p>Your accuracy and timing by topic, question type and every pairing of the two appear here after your first session.</p><a class="btn go" href="#practice">Start practice</a></div>'; return; }
  const all = agg(fs), byT = groupBy(fs, a => a.Q.t), byY = groupBy(fs, a => a.Q.y), byTY = groupBy(fs, a => `${a.Q.t}|${a.Q.y}`), dt = all.t - TARGET;
  el.innerHTML = `<div class="kpis">
      ${kpi(pct(all.acc), 'accuracy on first tries', `${all.c} of ${all.n}`, accText(all.acc))}
      ${kpi(fmt(all.t), 'average per question', `${fmt(Math.abs(dt))} ${dt > 0 ? 'over' : 'under'} 3:00`, dt > 0 ? '#ff4a50' : '#d2a2ff')}
      ${kpi((all.acc * 25).toFixed(1), 'projected out of 25', 'at your current accuracy', accText(all.acc))}
      ${kpi(all.n, 'questions tried', 'distinct first attempts')}
    </div>
    <section class="panel pad sec"><h3>Accuracy by topic</h3><p class="note">Weakest first. Dashed lines mark 15 and 17 out of 25 as reference points. Qualifying scores vary by year.</p><div class="bars">${bars(TOPICS, byT)}</div>
      <div class="legend"><span>0%</span><span class="grad" style="background:${gradCss()}"></span><span>100%</span><span></span></div></section>
    <section class="panel pad sec"><h3>Accuracy by question type</h3><div class="bars">${bars(TYPES, byY)}</div></section>
    <section class="panel pad sec"><h3>Topic × question type</h3><p class="note">Each cell shows accuracy, attempts and mean time. Select a cell to practice that combination.</p>
      <div class="matrix"><table><thead><tr><th></th>${Object.values(TYPES).map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${Object.entries(TOPICS).sort(([a],[b])=>(agg(byT[a]||[]).acc??2)-(agg(byT[b]||[]).acc??2)).map(([tk, tv]) => `<tr><th>${tv}</th>${Object.keys(TYPES).map(yk => {
        const a = agg(byTY[`${tk}|${yk}`] || []);
        return a.n ? `<td style="background:${accColor(a.acc, 0.45)}"><button type="button" class="cell" data-t="${tk}" data-y="${yk}" title="${tv}, ${TYPES[yk]}: ${a.c} of ${a.n}, ${fmt(a.t)} each. Click to drill.">${pct(a.acc)}<small>${a.n} · ${fmt(a.t)}</small></button></td>` : '<td class="none">–</td>';
      }).join('')}</tr>`).join('')}</tbody></table></div></section>
    <div class="twocol sec">
      <section class="panel pad"><h3>Where your time goes</h3><p class="note">First tries by time spent, correct and missed. Lines at 3:00 (exam pace) and 4:30 (move on).</p>${hist(fs)}</section>
      <section class="panel pad"><h3>Session by session</h3><p class="note">Accuracy per session. The shaded band is 60–68%, for reference.</p>${trend()}</section>
    </div>`;
  el.querySelector('.matrix').addEventListener('click', e => { const td = e.target.closest('[data-t]'); if (td) drill(q => q.t === td.dataset.t && q.y === td.dataset.y, 8); });
}

function tips(el){
  const first=firsts(), attempts=S.attempts.filter(a=>DB.byId[a.q] && !DB.byId[a.q].void);
  const missed=attempts.filter(a=>!a.ok);
  if(!missed.length){el.innerHTML='<div class="empty panel"><h3>No missed problems yet</h3><p>Feedback will appear here after your first miss.</p></div>';return;}
  const open=missed.filter(a=>!latest(a.q)?.ok);
  const groups=groupBy(open.length?open:missed,a=>DB.byId[a.q].t+'|'+DB.byId[a.q].y);
  const rows=Object.entries(groups).map(([pair,misses])=>{
    const [t,y]=pair.split('|'), data=first.filter(a=>a.Q.t===t&&a.Q.y===y);
    return {t,y,misses,stat:agg(data),last:misses.at(-1)};
  }).sort((a,b)=>a.stat.acc-b.stat.acc || b.misses.length-a.misses.length || b.last.at-a.last.at);
  el.innerHTML=`<h2>${open.length?'What to revisit':'Recovered on a retry'}</h2><div id="coaching"></div>`;
  for(const {t,y,misses,stat,last} of rows.slice(0,4)){
    const q=DB.byId[last.q],topic=agg(first.filter(a=>a.Q.t===t)),type=agg(first.filter(a=>a.Q.y===y));
    const tagged=Object.entries(groupBy(misses.filter(a=>a.err),a=>a.err)).sort((a,b)=>b[1].length-a[1].length)[0];
    const extra=last.t-TARGET;
    const advice={
      algebra:'On the retry, mark a positive direction before you substitute numbers. Check the sign of the result against your sketch.',
      time:'Leave a one-line restart point when you move on. Come back to it once you’ve seen the rest of the paper.',
      concept:'Try explaining which law applies and what assumptions it needs before doing the calculation.',
      misread:'Write the requested quantity and its units next to the diagram. Compare that line to your final expression.'
    };
    const card=document.createElement('section');card.className='panel pad sec';
    card.innerHTML=`<h3>${TOPICS[t]} · ${TYPES[y]}</h3>
    <p class="note">${stat.c} of ${stat.n} correct on first attempts, averaging ${fmt(stat.t)}. Across this topic you average ${fmt(topic.t)} and across this question type, ${fmt(type.t)}.${stat.n<3?' Too few attempts to call this a pattern.':''}</p>
    <h4>${label(q)} · ${esc(q.c)}</h4>
    <p>${last.skip?'You left this blank.':`You chose ${esc(last.ch)} in ${fmt(last.t)}.`} ${extra>90?`That’s ${fmt(extra)} beyond exam pace. Try stopping at 4:30 on the first pass. Here that would have freed ${fmt(extra-90)}.`:last.t>0?extra===0?'Right at exam pace.':`That’s ${fmt(Math.abs(extra))} ${extra>0?'over':'under'} the three-minute budget.`:''}</p>
    <div class="cue"></div>
    ${tagged?`<p>${ERR[tagged[0]]} was tagged on ${tagged[1].length} of ${misses.length} misses in this group. ${advice[tagged[0]]}</p>`:''}
    <div class="actions"><button class="btn go retry">Retry this problem</button><button class="btn similar">Practice this combination</button><a class="btn" href="#learn-${t}">Read the chapter</a></div>`;
    card.querySelector('.retry').onclick=()=>start([q.id]);
    card.querySelector('.similar').onclick=()=>drill(x=>x.t===t&&x.y===y,5);
    el.querySelector('#coaching').append(card);
    explanation(q).then(ex=>md(card.querySelector('.cue'),ex.setup)).catch(()=>{});
  }
}
function backups(el){
  el.insertAdjacentHTML('beforeend',`<div id="backup"><button class="btn" id="downloadData">Export progress</button><button class="btn" id="loadData">Import progress</button><input id="fromData" type="file" accept=".json" hidden><button class="btn" id="setExam">Exam time</button></div>`);
  $('#downloadData').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));
    a.download='fnet-progress-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('#loadData').onclick=()=>$('#fromData').click();
  $('#fromData').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      if(!Array.isArray(data.attempts)||!Array.isArray(data.sessions)||!data.notes||!data.saved)throw Error();
      const next=JSON.parse(JSON.stringify(S));
      const seen=new Set(S.attempts.map(a=>[a.s,a.q,a.at].join('/')));
      for(const a of data.attempts){
        if(!Object.hasOwn(DB.byId,a.q)|| !Number.isFinite(a.at)||!Number.isFinite(a.t)||a.t<0||typeof a.ok!=='boolean'||(a.ch!=null&&!/^[A-E]$/.test(a.ch))||(a.err&&!Object.hasOwn(ERR,a.err)))throw Error();
        const key=[a.s,a.q,a.at].join('/');
        if(!seen.has(key)){ next.attempts.push(a);seen.add(key); }
      }
      next.attempts.sort((a,b)=>a.at-b.at);
      for(const v of data.sessions)if(!next.sessions.some(x=>x.id===v.id))next.sessions.push(v);
      for(const [q,s] of Object.entries(data.notes))if(Object.hasOwn(DB.byId,q)&&typeof s==='string'&&s&&!next.notes[q]?.includes(s))next.notes[q]=[next.notes[q],s].filter(Boolean).join('\n\n');
      for(const [q,v] of Object.entries(data.drawings||{})){
        if(Object.hasOwn(DB.byId,q)&&typeof v==='string'&&/^data:image\/(webp|png);base64,/.test(v)){ next.drawings??={}; next.drawings[q]??=v; }
      }
      for(const [q,v] of Object.entries(data.saved))if(Object.hasOwn(DB.byId,q)&&v)next.saved[q]??=Number(v)||Date.now();
      if(Number.isFinite(data.startAt))next.startAt??=data.startAt;
      if(!next.active && data.active?.ids?.length && data.active.ids.every(id=>Object.hasOwn(DB.byId,id)) && Number.isInteger(data.active.i) && data.active.ids[data.active.i]){
        const a=data.active;
        if(a.ids.every(id=>!a.ans[id]||/^[A-E]$/.test(a.ans[id])))next.active=a;
      }
      if(data.cfg && !S.attempts.length){
        const c=data.cfg;
        if(['count','down'].includes(c.timer)&&['each','end'].includes(c.reveal)&&Array.isArray(c.topics)&&c.topics.every(t=>Object.hasOwn(TOPICS,t))&&[c.n,c.y0,c.y1].every(Number.isInteger))next.cfg=c;
      }
      localStorage.setItem('fnet.v1',JSON.stringify(next));Object.assign(S,next);location.reload();
    }catch{toast('Could not merge that file. Check the backup and available storage.');}
  };
}
