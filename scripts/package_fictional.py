"""Build a small draft Skill archive; this does not validate Capafy approval."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
skill = root / 'fictional-motion-poster'
files = ['SKILL.md', 'requirements.txt', 'scripts/render.py', 'assets/sample-character.jpg']
out = root / 'fictional-motion-poster-draft.zip'
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for filename in files:
        z.write(skill / filename, filename)
with ZipFile(out) as z:
    assert z.testzip() is None and set(z.namelist()) == set(files)
print(f'Created {out.name}: locally tested draft; Capafy runtime not tested.')
