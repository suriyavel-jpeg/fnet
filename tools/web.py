"""Refresh the browser bundle in the GitHub Pages root or write a clean static export."""
from pathlib import Path
import os, shutil, subprocess, sys, tempfile

root = Path(__file__).resolve().parents[1]
dest = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root
if dest!=root:
    dest.mkdir(exist_ok=True, parents=True)
    if any(dest.iterdir()):
        sys.exit("Choose an empty output directory.")
with tempfile.TemporaryDirectory() as folder:
    temp=Path(folder)
    shutil.copytree(root/'js',temp/'js')
    shutil.copy(root/'pdf.min.mjs',temp)
    lib=temp/'js/lib.js'
    # The bundle lives one level above the editable modules.
    lib.write_text(lib.read_text(encoding='utf8').replace('../pdf.worker.min.mjs','./pdf.worker.min.mjs'),encoding='utf8')
    subprocess.run([os.getenv('ESBUILD','esbuild'),'js/app.js','--define:globalThis.fnetWeb=true',
                    '--bundle','--format=esm','--target=es2022','--outfile=app.js','--minify'],cwd=temp,check=True)
    shutil.copyfile(temp/'app.js',dest/'app.js')
if dest!=root:
    for f in ['index.html','fnet.css','math.css','math.js','pdf.worker.min.mjs','LICENSES.txt','.nojekyll']:
        shutil.copyfile(root/f,dest/f)
    for name,ext in [('data','*.json'),('img','*.svg')]:
        for src in (root/name).rglob(ext):
            out=dest/src.relative_to(root)
            out.parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(src,out)
