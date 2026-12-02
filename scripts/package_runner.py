"""Build the procedural runner draft; building is not Capafy approval."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
folder = root / 'procedural-runner'
files = ['SKILL.md', 'requirements.txt', 'scripts/render.py', 'examples/spirit-journey.json']
out = root / 'procedural-runner-draft.zip'
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for name in files:
        z.write(folder / name, name)
with ZipFile(out) as z:
    assert z.testzip() is None and set(z.namelist()) == set(files)
print(f'{out.name} is a draft: real local animation; Capafy runtime untested.')
