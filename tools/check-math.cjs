// Run with node tools/check-math.cjs. Use the exact KaTeX build shipped to students.
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const read = file => readFileSync(join(__dirname,'..',file),'utf8');
const context = {};
vm.runInNewContext(read('math.js'),context);
const errors = [];
let count = 0;
function check(value,path) {
  if (value && typeof value === 'object') {
    for (const [key,item] of Object.entries(value)) check(item,path+'.'+key);
    return;
  }
  if (typeof value !== 'string') return;
  const prose = value.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(
    /\$\$([^$]+)\$\$|\$([^$\n]+)\$|\\\((.+?)\\\)|\\\[([\s\S]+?)\\\]/g,
    (match,block,inline,paren,bracket) => {
      const tex = block || inline || paren || bracket;
      try {
        context.katex.renderToString(tex, {throwOnError:true, strict:'error',displayMode:!!(block||bracket)});
        count++;
      } catch (e) {errors.push(path+' '+tex+' '+e.message);}
      return '';
    });
  if (/[$\\_^]|(?:sqrt|frac)\(/.test(prose)) errors.push(path+' unrendered notation '+prose);
}
check(JSON.parse(read('data/learn.json')),'learn');
const db = JSON.parse(read('data/index.json'));
for (const {id} of db.exams) check(JSON.parse(read('data/ex/'+id+'.json')),id);
for (const q of db.q) check(q.caption ?? q.c,q.id+'.caption');
const reference=read('js/practice.js').split('const FORMULAS = String.raw'+String.fromCharCode(96))[1]?.split(String.fromCharCode(96))[0];
if(!reference) throw Error('Formula drawer not found');
check(reference,'formulas');
if(errors.length) throw Error(errors.join('\n'));
console.log('Validated '+count+' math expressions with KaTeX '+context.katex.version);
