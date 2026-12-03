"""Build only the experimental local Skill; this is not a Capafy submission."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root=Path(__file__).resolve().parents[1]
folder=root/'world-studio'
files=['SKILL.md','requirements.txt','ASSET_SOURCES.md','scripts/render.py',
       'examples/enchanted.json','examples/daylight-dance.json','examples/mage-spell.json','examples/traveler-walk.json','examples/spirit-story.json',
       'assets/robot/RobotExpressive.glb','assets/robot/LICENSE.txt',
       'assets/mage/Mage.glb','assets/mage/LICENSE.txt',
       'assets/traveler/survivor.glb','assets/traveler/LICENSE.txt',
       'assets/nature/tree_pineTallA.glb','assets/nature/tree_oak.glb',
       'assets/nature/rock_largeA.glb','assets/nature/mushroom_redGroup.glb','assets/nature/LICENSE.txt']
out=root/'world-studio-draft.zip'
with ZipFile(out,'w',ZIP_DEFLATED) as archive:
    for file in files: archive.write(folder/file,file)
with ZipFile(out) as archive:
    assert archive.testzip() is None and set(archive.namelist())==set(files)
print('Experimental draft built; not approved or tested on Capafy.')
