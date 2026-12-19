"""Integrity checks for the static files, runnable with Python 3."""
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
read=lambda s:json.loads((root/s).read_text(encoding='utf8'))
db=read('data/index.json')
mods=read('data/learn.json')['mods']
assert len({q['id'] for q in db['q']})==len(db['q'])==575
assert len(mods)==14
for m in mods:
    assert (root/'js/fig'/f"{m['id']}.js").is_file()
for e in db['exams']:
    y=e['id']
    path=root/'exams'/e['file']
    assert e['url'].startswith('https://www.aapt.org/')
    if path.is_file():
        paper=path.read_bytes()
        assert len(paper)==e['bytes'] and paper.startswith(b'%PDF')
        assert hashlib.sha256(paper).hexdigest()==e['sha256']
    ex=read(f'data/ex/{y}.json')
    qs=[q for q in db['q'] if q['e']==y]
    assert [q['n'] for q in qs]==list(range(1,26))
    for q in qs:
        assert q['r'] and q['acc'] and set(q['acc']) <= set('ABCDE')
        for p,x,y0,z,y1 in q['r']:
            assert 0<=p<e['pages'] and x<z and y0<y1
        for key in ['setup','diagram','equations','answer',*'ABCDE']:
            assert ex[str(q['n'])][key].strip()
        if q.get('fig'):
            ElementTree.parse(root/'img'/f"{q['id']}.svg")
print('Verified local paper files, question records, explanation fields and diagram references.')
