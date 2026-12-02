"""Package the planning-only Skill for a Capafy web draft, without other repo files."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
skill = root / 'cinematic-character-video'
out = root / 'cinematic-character-video-planning-draft.zip'
files = [skill / 'SKILL.md', skill / 'references/creative-template.md', skill / 'references/safety-privacy.md']
with ZipFile(out, 'w', ZIP_DEFLATED) as package:
    for path in files:
        package.write(path, path.relative_to(skill))
print(f'Created {out.name}: planning-only draft; no video-generation integration.')
