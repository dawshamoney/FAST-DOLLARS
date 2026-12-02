"""Simple structural checks; not a safety, runtime or provider integration test."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
skill = root / 'cinematic-character-video' / 'SKILL.md'
text = skill.read_text(encoding='utf-8')
assert text.startswith('---\n'), 'Missing frontmatter'
parts = text.split('---\n', 2)
assert len(parts) == 3, 'Frontmatter is not closed'
frontmatter = parts[1]
assert re.search(r'^name: cinematic-character-video$', frontmatter, re.MULTILINE)
assert re.search(r'^description: .+', frontmatter, re.MULTILINE)
for file in ('creative-template.md', 'safety-privacy.md'):
    assert (skill.parent / 'references' / file).is_file(), f'Missing reference: {file}'
for file in ('AGENT_CARD.md', 'TEST_CASES.md', 'PUBLISHING_AR.md'):
    assert (root / 'docs' / file).is_file(), f'Missing document: {file}'
print('Package structure OK. This does not test agent behavior or video generation.')
