"""Builds ../index.html from the readable source in this folder.

Run from anywhere:  python3 src/build.py
The template has placeholders (__SETS__, __DEX__, __POCKET__, __SEEDBLOCK__) that are
filled with the data files and startup code next to this script.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
read = lambda n: open(os.path.join(HERE, n), encoding='utf8').read()
t = read('app.template.html')
for key, val in [('__SEEDBLOCK__', read('startup.js').rstrip('\n') + '\n'), ('__SETS__', read('sets.json').strip()),
                 ('__DEX__', read('dex.json').strip()), ('__POCKET__', read('pocket.json').strip())]:
    t = t.replace(key, val)
open(os.path.join(HERE, '..', 'index.html'), 'w', encoding='utf8').write(t)
print('index.html', len(t.encode()), 'bytes')
