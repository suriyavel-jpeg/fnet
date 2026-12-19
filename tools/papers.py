"""Retrieve original papers from AAPT for the reader's local copy only."""
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile
import threading
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
PAPERS = {e['file']:e for e in json.loads((ROOT/'data/index.json').read_text(encoding='utf8'))['exams']}
locks = {name:threading.Lock() for name in PAPERS}


def local_paper(name):
    entry = PAPERS[name]
    dest = ROOT/'exams'/name
    with locks[name]:
        if dest.is_file():
            return dest
        if not entry['url'].startswith('https://www.aapt.org/'):
            raise ValueError('Unsupported exam URL')
        with urlopen(entry['url'], timeout=25) as result:
            contents = result.read(entry['bytes'] + 1)
        if hashlib.sha256(contents).hexdigest() != entry['sha256']:
            raise ValueError('The source paper has changed. Verify the page layout before using it.')
        dest.parent.mkdir(exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as out:
            out.write(contents)
        os.replace(out.name,dest)
        return dest


if __name__=='__main__':
    for name in sys.argv[1:] or PAPERS:
        print(local_paper(name))
