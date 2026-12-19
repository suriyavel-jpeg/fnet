// Browser-only edition. Papers never leave the device and are checked against the crop index.
import {DB} from './store.js';
export const web=!!globalThis.fnetWeb;
export const have=new Set();
let cache, files=new Map();
const request=op=>new Promise((resolve,reject)=>{
  op.onsuccess=()=>resolve(op.result);
  op.onerror=()=>reject(op.error);
});
export async function init(){
  if(!web){DB.exams.forEach(e=>have.add(e.id));return;}
  try{
    const open=indexedDB.open('fnet.papers.v1',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('papers');
    cache=await request(open);
    const keys=await request(cache.transaction('papers').objectStore('papers').getAllKeys());
    DB.exams.forEach(e=>{if(keys.includes(e.sha256))have.add(e.id);});
  }catch{cache=null;}
}
// Request only a fixed exam ID. No progress, cookies, notes or uploads are sent.
const reader='https://fnet-exam-reader.d-wakar.chatgpt.site/exam/';
export async function paper(id){
  const exam=DB.exam[id];
  let buffer=files.get(id);
  if(!buffer && cache && have.has(id)){
    try {buffer=await request(cache.transaction('papers').objectStore('papers').get(exam.sha256));}catch{}
  }
  if(buffer)return buffer.slice(0);
  have.delete(id);
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),20000);
  try{
    const response=await fetch(reader+encodeURIComponent(id),{credentials:'omit',referrerPolicy:'no-referrer',signal:ac.signal});
    if(!response.ok)throw Error('Paper unavailable');
    buffer=await response.arrayBuffer();
    if(buffer.byteLength!==exam.bytes || !await add(buffer,exam))throw Error('Unrecognized paper');
    return buffer.slice(0);
  }finally{clearTimeout(timer);}
}
async function add(buffer,expected){
  const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');
  const exam=DB.exams.find(e=>e.sha256===sum);
  if(!exam || (expected && exam!==expected))return false;
  if(cache){
    try{
      await new Promise((resolve,reject)=>{
        const tx=cache.transaction('papers','readwrite');
        tx.oncomplete=resolve;tx.onabort=tx.onerror=reject;
        tx.objectStore('papers').put(buffer,sum);
      });
    }catch{cache=null;}
  }
  if(!cache)files.set(exam.id,buffer);
  have.add(exam.id);
  return true;
}
async function readFile(file){
  if(file.size>25000000)throw Error('Choose a single exam PDF or the original fnet.html.');
  const bytes=await file.arrayBuffer();
  if(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')return await add(bytes)?1:0;
  // Read the JSON resource table as text only. Do not load or execute imported HTML.
  const html=new TextDecoder().decode(bytes), tag='<script>const resources=';
  const start=html.indexOf(tag), end=html.indexOf(';\n    globalThis.fnetFetch=',start);
  if(start===-1||end===-1)return 0;
  const resources=JSON.parse(html.slice(start+tag.length,end));
  let count=0;
  for(const e of DB.exams){
    const raw=resources['exams/'+e.file];
    if(typeof raw!=='string'||raw.length!==Math.ceil(e.bytes/3)*4)continue;
    const data=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));
    if(await add(data.buffer))count++;
  }
  return count;
}
export function library(el){
  if(!web)return;
  const panel=document.createElement('section');
  panel.className='paperLibrary';
  panel.innerHTML=`<details><summary>Local copies <span></span></summary>
    <p>Questions load automatically from AAPT through the fnet reader. You can also use a saved exam PDF or fnet.html here.</p>
    <div class="paperImport"><button type="button" class="btn go" id="pickFiles">Choose files</button>
    <input id="fileInput" type="file" multiple hidden>
    <output id="fileStatus" role="status"></output></div>
    <details class="sources"><summary>Download a paper from AAPT</summary><div>${[...DB.exams].reverse().map(e=>`<a target="_blank" rel="noopener noreferrer" data-exam="${e.id}" href="${e.url}">${e.label}</a>`).join('')}</div></details>
  </details>`;
  el.append(panel);
  const input=panel.querySelector('input'),pick=panel.querySelector('button'),msg=panel.querySelector('output');
  function refresh(){
    panel.querySelector('span').textContent=have.size?'Saved on this device':'Optional';
    panel.querySelectorAll('[data-exam]').forEach(a=>a.classList.toggle('loaded',have.has(a.dataset.exam)));
  }
  pick.onclick=()=>input.click();
  input.onchange=async()=>{
    if(!input.files.length)return;
    pick.disabled=true;msg.textContent='Checking papers…';
    let found=0,bad=0;
    for(const file of input.files){
      try{const n=await readFile(file); found+=n;if(!n)bad++;}catch{bad++;}
    }
    refresh();
    msg.textContent=(found?'Ready for practice. '+(cache?'':'Storage unavailable. Keep this tab open. '):'')+
      (bad?'Some files did not match the official papers. Choose the original PDF or fnet.html.':'');
    pick.disabled=false;input.value='';
  };
  refresh();
}
