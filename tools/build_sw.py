"""Writes sw.js: the list of the game's files with their hashes. Run it after every change: python3 tools/build_sw.py"""
import hashlib, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
EXT = {'.html', '.js', '.json', '.jpg', '.png', '.webp', '.mp3', '.ogg', '.webmanifest', '.txt', '.bin', '.wav', '.m4a'}
files = {}
for p in sorted(R.rglob('*')):
    n = p.relative_to(R).as_posix()
    if p.is_file() and p.suffix in EXT and not n.startswith(('.', 'tools/', 'tests/', 'dk89/')) and n not in ('sw.js', 'og.jpg'):
        files[n] = hashlib.sha256(p.read_bytes()).hexdigest()[:12]
J = json.dumps(files, separators=(',', ':'), ensure_ascii=False)
v = hashlib.sha256((J + (R / 'tools/sw.template.js').read_text()).encode()).hexdigest()[:10]
(R / 'sw.js').write_text((R / 'tools/sw.template.js').read_text().replace('/*VERSION*/', v).replace('/*FILES*/', J))
print(v, len(files), 'files')
