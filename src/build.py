"""Builds ../index.html from the readable source in this folder.

Run from anywhere:  python3 src/build.py
The template has placeholders (__SETS__, __DEX__, __POCKET__, __SEEDBLOCK__) that are
filled with the data files and startup code next to this script. __CSP__ becomes the
Content-Security-Policy, with a hash for each inline <script> so no other script can run.
"""
import base64, hashlib, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
read = lambda n: open(os.path.join(HERE, n), encoding='utf8').read()
t = read('app.template.html')
for key, val in [('__SEEDBLOCK__', read('startup.js').rstrip('\n') + '\n'), ('__SETS__', read('sets.json').strip()),
                 ('__DEX__', read('dex.json').strip()), ('__POCKET__', read('pocket.json').strip())]:
    t = t.replace(key, val)

hashes = ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
                  for s in re.findall(r'<script>(.*?)</script>', t, re.S))
JSD = 'https://cdn.jsdelivr.net'  # the on-phone card reader (Tesseract), loaded only when scanning
IMG = 'https://assets.tcgdex.net https://images.pokemontcg.io'
csp = '; '.join([
    "default-src 'self'",
    f"script-src 'self' {hashes} {JSD} 'wasm-unsafe-eval'",
    f"worker-src 'self' blob: {JSD}",
    f"connect-src 'self' https://api.tcgdex.net https://api.frankfurter.dev https://api.anthropic.com {JSD} {IMG}",
    f"img-src 'self' data: blob: {IMG}",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "object-src 'none'", "base-uri 'none'",
])
assert t.count('__CSP__') == 1
t = t.replace('__CSP__', csp)
open(os.path.join(HERE, '..', 'index.html'), 'w', encoding='utf8').write(t)
print('index.html', len(t.encode()), 'bytes')
