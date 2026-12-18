#!/usr/bin/env python3
"""Check the current invitation's production assets and separate guest/admin budgets."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
if not (dist / 'index.html').is_file():
    raise SystemExit('Run npm run build first')

errors = []
data = json.loads((root / 'src/data/saumya-animesh.json').read_text())
photos = {photo['file'] for photo in data['photos']}
files = [file for file in dist.rglob('*') if file.is_file()]
text = '\n'.join(file.read_text() for file in files if file.suffix in {'.css', '.js', '.html'})
assets = set(re.findall(r'(?<!\.)/assets/[\w./-]+\.(?:webp|jpg|svg|woff2?|ics|mp3)', text))
for path in photos | assets:
    output = dist / path.lstrip('/')
    if not output.is_file() or not output.stat().st_size:
        errors.append(f'Missing or empty asset: {path}')
    elif path in photos and output.read_bytes() != (root / 'public' / path.lstrip('/')).read_bytes():
        errors.append(f'Portrait changed during build: {path}')

for file in files:
    path = '/' + file.relative_to(dist).as_posix()
    if file.suffix in {'.jpg', '.jpeg', '.png', '.webp', '.mp3', '.svg'} and path not in assets:
        errors.append(f'Unused public media: {path}')
    if file.suffix == '.css' and re.search(r'@import\s+(?:url\()?\s*[\'\"]?https?:', file.read_text()):
        errors.append(f'Remote stylesheet in {path}')
if re.search(r'paperlovedigitalco|canva-embed|tickcounter\.com', text, re.I):
    errors.append('Unexpected reference-site dependency')
if not any('lora-400.woff2' in path for path in assets):
    errors.append('Missing local Lora font')

# Supabase and PDF export load separately and are not part of the guest entry bundle.
for name, group, limit in [
    ('Guest entry and shared runtime', [f for f in files if re.match(r'(invitation|Artwork|index|rolldown-runtime)-.*\.js$', f.name)], 410),
    ('All routes including admin exports', files, 8192),
]:
    size = sum(f.stat().st_size for f in group) / 1024
    print(f'{name}: {size:.0f} KiB')
    if not group or size > limit:
        errors.append(f'{name}: missing or over {limit} KiB budget')
if errors:
    raise SystemExit('\n'.join(errors))
