"""Check released bytes, empty seeds and inline script hashes without a network connection."""
from pathlib import Path
import base64
import hashlib
import json
import os
import re

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
version = json.loads((ROOT / 'version.json').read_text(encoding='utf-8'))
files = ['latest.json', 'web/index.html', f"offline/cv-service-profile-{version['version']}.html"]
hashes = {name: digest for digest, name in (line.split(None, 1) for line in
          (ROOT / 'release.sha256').read_text(encoding='ascii').splitlines())}

if json.loads((DIST / 'latest.json').read_bytes()) != version:
    raise SystemExit('Wrong build metadata')
for name in files:
    data = (DIST / name).read_bytes()
    key = 'web/site.html' if name == 'web/index.html' and os.environ.get('CV_SITE_FOOTER') else name
    if hashlib.sha256(data).hexdigest() != hashes[key]:
        raise SystemExit('Release checksum mismatch: ' + key)
    if name.endswith('.html'):
        page = data.decode('utf-8')
        seed, = re.findall(r'<script [^>]+id="data"[^>]*>(.*?)</script>', page, re.S)
        if json.loads(seed) != dict(owner='', position='', contacts='', about='', education='', views=[], rows=[]):
            raise SystemExit('Expected empty profile')
        csp, = re.findall(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">', page)
        actual = {base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
                  for code in re.findall(r'<script>(.*?)</script>', page, re.S)}
        if not actual or actual != set(re.findall(r"'sha256-([^']+)'", csp)):
            raise SystemExit('Inline script mismatch: ' + name)
    print(key, 'OK')
