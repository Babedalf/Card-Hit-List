# Hit List Binder

A Pokémon card hit list and binder app for phones: https://babedalf.github.io/Card-Hit-List/

## Files

- `index.html` is the app (built; don't edit by hand)
- `src/app.template.html` is the readable source; `src/startup.js` is the startup code
- `src/sets.json`, `src/dex.json`, `src/pocket.json` are built-in data (sets, Pokémon names, TCG Pocket set ids)
- `starters.json` holds hand-checked card lists with cameos for a few Pokémon, loaded only by the binder builder
- `privacy.html` is the privacy policy (linked from Lists → About and privacy)
- `sw.js` keeps the app working offline; `manifest.webmanifest` and the icons make it installable

To change the app, edit the files in `src/`, then run `python3 src/build.py` and commit `index.html` with them. The build also writes the Content-Security-Policy: a new outside host the app talks to must be added in `build.py`.
