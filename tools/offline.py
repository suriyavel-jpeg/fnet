"""Generate the standalone, double-clickable edition from this site's sources."""
import json,base64,subprocess,tempfile,sys,re,shutil,os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
output=Path(sys.argv[1] if len(sys.argv)>1 else 'fnet.html').resolve()
from papers import PAPERS, local_paper
for name in PAPERS:
    local_paper(name)
b64=lambda p:base64.b64encode(p.read_bytes()).decode('ascii')
def embed(s):
    return s.replace('</script','<\\/script')
with tempfile.TemporaryDirectory() as tmp:
    temp=Path(tmp)
    shutil.copytree(root/'js',temp/'js')
    for f in ['pdf.min.mjs','pdf.worker.min.mjs']:
        shutil.copyfile(root/f,temp/f)
    js=temp/'js'
    lib=js/'lib.js'
    s=lib.read_text()
    s=re.sub(r'if \(pdfjs\).*',"""import * as worker from '../pdf.worker.min.mjs';
globalThis.pdfjsWorker=worker;""",s)
    s=re.sub(r'fetch\(new URL\(.*?import.meta.url\)\)',r'fetch(`exams/${eid}_exam.pdf`)',s)
    lib.write_text(s)
    for src in js.glob('*.js'):
        s=src.read_text().replace('fetch(', 'globalThis.fnetFetch(')
        s=s.replace('src="img/${q.id}.svg"','src="${globalThis.fnetImage(q.id)}"')
        src.write_text(s)
    subprocess.run([os.getenv('ESBUILD','esbuild'),'js/app.js','--bundle','--format=esm','--target=es2022','--outfile=fnet.js','--minify'],cwd=temp,check=True)
    assets=[f for folder,ext in [('data','*.json'),('img','*.svg')] for f in (root/folder).rglob(ext)]
    assets.extend(root/'exams'/name for name in PAPERS)
    files={f.relative_to(root).as_posix():b64(f) for f in assets}
    html=(root/'index.html').read_text(encoding='utf-8')
    html=re.sub('<link rel="(preload|stylesheet)".*?>','',html)
    css=(root/'math.css').read_text()
    html=html.replace('</head>','<style>'+css+'\n'+(root/'fnet.css').read_text(encoding='utf-8')+'</style></head>')
    html=html[:html.index('<script src=')]
    html+='<script>'+embed((root/'math.js').read_text(encoding='utf-8'))+'</script>\n'
    html+='<script>const resources='+json.dumps(files)+''';
    globalThis.fnetFetch=async path=>new Response(Uint8Array.from(atob(resources[path]),c=>c.charCodeAt(0)));
    globalThis.fnetImage=id=>'data:image/svg+xml;base64,'+resources['img/'+id+'.svg'];
    </script><script type="module">'''+embed((temp/'fnet.js').read_text())+'</script>\n'
    html+='<script type="text/plain">'+embed((root/'LICENSES.txt').read_text(encoding='utf-8'))+'</script>'
    output.write_text(html+'</body></html>',encoding='utf-8')
