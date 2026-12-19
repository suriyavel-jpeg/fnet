// The launcher retrieves official AAPT exam PDFs into a local cache, and this module crops one question out of them.
import { DB } from './store.js';

import * as pdfjs from '../pdf.min.mjs';
if (pdfjs) pdfjs.GlobalWorkerOptions.workerSrc = new URL('../pdf.worker.min.mjs', import.meta.url).href;

const docs = {};                 // exam id -> Promise<PDFDocumentProxy>
import {have, init, web, paper, library} from './papers.js';
export {have, init, web, library};

function doc(eid) {
  docs[eid] ??= (web ? paper(eid) : fetch(new URL(`../exams/${eid}_exam.pdf`, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(`The ${DB.exam[eid]?.label} exam could not be loaded. Run the fnet launcher with internet access to retrieve the paper from AAPT.`); return r.arrayBuffer(); }))
    .then(b => pdfjs.getDocument({ data: new Uint8Array(b), isEvalSupported:false, useSystemFonts:true }).promise)
    .catch(e => { delete docs[eid]; throw e; });
  return docs[eid];
}

const cache = new Map(); // `${id}@${scale}` -> canvas (small LRU)
/** Render a question's regions (PDF points, top-left origin) stacked into one canvas. */
export async function crop(q, scale = 2.4) {
  const key = `${q.id}@${scale}`;
  if (cache.has(key)) { const c = cache.get(key); cache.delete(key); cache.set(key, c); return c; }
  const d = await doc(q.e), gap = 10;
  const parts = [];
  for (const [p, x0, y0, x1, y1] of q.r) {
    // This PDF.js version shares page bounds across loaded documents. Restore the
    // current paper's size before each synchronous bounds check, including split questions.
    if (pdfjs.PagesMapper) pdfjs.PagesMapper.instance.pagesNumber=d.numPages;
    const page = await d.getPage(p + 1);
    const vp = page.getViewport({ scale, offsetX: -x0 * scale, offsetY: -y0 * scale });
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * scale); c.height = Math.ceil((y1 - y0) * scale);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    parts.push(c);
  }
  const out = document.createElement('canvas');
  out.width = Math.max(...parts.map(c => c.width));
  out.height = parts.reduce((s, c) => s + c.height, 0) + gap * scale * (parts.length - 1);
  const ctx = out.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.width, out.height);
  let y = 0; for (const c of parts) { ctx.drawImage(c, 0, y); y += c.height + gap * scale; }
  cache.set(key, out); if (cache.size > 14) cache.delete(cache.keys().next().value);
  return out;
}

/** Draw a question into a visible canvas sized for CSS width `w`. */
export async function show(q, target, scale = 2.4) {
  const src = await crop(q, scale);
  target.width = src.width; target.height = src.height;
  target.getContext('2d').drawImage(src, 0, 0);
  target.style.width = `${Math.min(src.width / scale * 1.5, target.parentElement.clientWidth)}px`;
}

// Display a single question, with a direct official page link if the network fails.
export async function question(q,box,factor=1.3) {
  const name=DB.exam[q.e].label;
  const pages=[...new Set(q.r.map(r=>r[0]+1))];
  const link=document.createElement('a');
  link.href=DB.exam[q.e].url+'#page='+pages[0];link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=`Open ${name} on AAPT · ${pages.length>1?'pp.':'p.'} ${pages.join(', ')}`;
  link.className='paperSource';
  const msg=document.createElement('div');
  msg.className='paperStatus';msg.setAttribute('role','status');
  const note=document.createElement('span');
  note.textContent=have.has(q.e)?'Opening question…':'Loading the '+name+' paper…';
  msg.append(note,link);box.replaceChildren(msg);
  try{
    const src=await crop(q);
    if(!msg.isConnected)return;
    const cv=document.createElement('canvas');
    enableZoom(cv,q);
    cv.width=src.width;cv.height=src.height;
    cv.getContext('2d').drawImage(src,0,0);
    cv.style.width=Math.min(src.width/2.4*factor,box.clientWidth||800)+'px';
    box.replaceChildren(cv);
  } catch{
    note.textContent='Couldn’t open question '+q.n+' here.';
    const retry=document.createElement('button');
    retry.type='button';retry.className='btn sm';retry.textContent='Try again';
    retry.onclick=()=>question(q,box,factor);msg.append(retry);
  }
}

// Use a separate modal so the review and the question beneath it stay intact.
export function closeZoom() {
  document.querySelector('.questionZoom[open]')?.close();
}
addEventListener('hashchange',closeZoom);
export function enableZoom(cv,q,whole=cv) {
  const title=DB.exam[q.e].label+' F=ma · Question '+q.n;
  cv.tabIndex=0;
  cv.setAttribute('role','button');
  cv.setAttribute('aria-label','Enlarge '+title);
  cv.setAttribute('aria-haspopup','dialog');
  cv.title='Enlarge question';
  cv.onclick=e=>openZoom(cv,q,title,e,whole);
  cv.onkeydown=e=>{
    if(e.key!=='Enter' && e.key!==' ')return;
    e.preventDefault();e.stopPropagation();cv.click();
  };
}
function openZoom(source,q,title,event,whole) {
  const dlg=document.createElement('dialog');
  dlg.className='questionZoom';
  dlg.setAttribute('aria-label',title);
  dlg.innerHTML=`<div class="zoomBar">
    <span></span>
    <button type="button" aria-label="Zoom out">−</button>
    <button type="button" class="btn sm" aria-label="Fit question to screen">Fit</button>
    <button type="button" aria-label="Zoom in">+</button>
    <button type="button" class="btn sm" autofocus>Close</button>
  </div><div class="zoomPane" tabindex="0"><canvas></canvas></div>`;
  dlg.querySelector('span').textContent=title;
  const [minus,fit,plus,close]=dlg.querySelectorAll('button');
  const pane=dlg.querySelector('.zoomPane'), cv=pane.firstElementChild;
  cv.setAttribute('role','img'); cv.setAttribute('aria-label',title);
  cv.style.filter=getComputedStyle(source).filter;
  function draw(img){
    cv.width=img.width;cv.height=img.height;
    cv.getContext('2d').drawImage(img,0,0);
  }
  draw(whole);
  const r=source.getBoundingClientRect();
  document.body.append(dlg);
  if(event.detail)source.blur();
  dlg.showModal();
  // Keep the tapped detail in view, including on narrow phones.
  function resize(width,x,y){
    const old=cv.getBoundingClientRect(), view=pane.getBoundingClientRect();
    x ??= (view.left+pane.clientWidth/2-old.left)/old.width;
    y ??= (view.top+pane.clientHeight/2-old.top)/old.height;
    const min=Math.min(pane.clientWidth,pane.clientHeight*cv.width/cv.height);
    const max=Math.max(min,3200);
    const w=Math.min(max,Math.max(min,width));
    cv.style.width=w+'px';
    pane.scrollLeft=x*w-pane.clientWidth/2;
    pane.scrollTop=y*cv.offsetHeight-pane.clientHeight/2;
    minus.disabled=w<=min;plus.disabled=w>=max;
  }
  const zoom=f=>resize(cv.getBoundingClientRect().width*f);
  minus.onclick=()=>zoom(1/1.35);
  plus.onclick=()=>zoom(1.35);
  fit.onclick=()=>resize(0);
  close.onclick=()=>dlg.close();
  // Touch uses native scrolling. Mouse users can drag the paper to pan.
  let drag, moved=false;
  pane.onpointerdown=e=>{
    moved=false;
    if(e.pointerType!=='mouse'||e.button!==0||e.target!==cv)return;
    drag={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop};
    cv.setPointerCapture(e.pointerId);
  };
  pane.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
    if(moved){pane.scrollLeft=drag.left-dx;pane.scrollTop=drag.top-dy;}
  };
  pane.onlostpointercapture=pane.onpointerup=pane.onpointercancel=()=>{drag=null;};
  pane.onclick=()=>{if(!moved)dlg.close();};
  dlg.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='=')zoom(1.35);
    if(e.key==='-')zoom(1/1.35);
    if(e.key==='0')resize(0);
    if(e.key.startsWith('Arrow'))pane.focus({preventScroll:true});
  };
  dlg.onclose=()=>dlg.remove();
  const point=event.detail && whole===source;
  const x=point ? (event.clientX-r.left)/r.width : 0;
  const y=point ? (event.clientY-r.top)/r.height : 0;
  // A central tap starts at the left margin. Tapping a detail on the
  // right, or low on a tall page, brings that part into view instead.
  resize(Math.max(r.width*1.8,Math.min(1350,pane.clientWidth)),
    x>0.55 ? x : 0, y>0.55 ? y : 0);
  // Paint the existing crop immediately, then sharpen it from the cached PDF.
  crop(q,4).then(img=>{if(dlg.open)draw(img);}).catch(()=>{});
}
