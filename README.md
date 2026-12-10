# Save the Baby Zombies!

A charming hexagonal logic puzzle prototype: build one closed electric fence to keep the baby zombies inside and Dr. Brainstein's robots outside.

**Play online:** https://ohrisaactan.github.io/save-the-zombies/

Or open `Save_the_Baby_Zombies.html` in any modern desktop or Android browser. It is a single offline file with no dependencies. On iPhone, use the online link: chat apps and the Files app preview HTML without running it.

## Make levels

Open `Level_Maker.html` (next to the game file). The strip at the top has 31 level slots in the planned order (three chapters of 10 with a boss at 10, 20 and 30, then the Genius bonus); the game's current levels start in their planned slots and the rest hold a single baby until they are made. Open it through the local server (`node tools/serve.js`, then http://localhost:8765/Level_Maker.html) and every change is saved to **`maker-levels.json`** in this folder, which the maker reads back when it opens; the first save each day also leaves a copy in `drafts/backups/`. Opened straight from disk, it can only keep levels in that browser. **Copy all levels** gives all 31 at once. To put the maker's levels into the game, run `node tools/importlevels.js` (it rewrites `src/levels.js` from `maker-levels.json`), then `node tools/validate.js` and `node tools/build.js`. Paint tiles, place babies, robots, bolts and walkers, and paint the answer (the inside tiles); bolt numbers are counted from the answer. It checks as you go: one answer only, no guessing, walkers winnable, and how hard it is (fences known at a glance, stop-and-think moments, tricks, and which current level it feels closest to). **Play it** opens the level in the game, **Save a copy** keeps an extra copy in My levels, and **Copy code** gives the level in `src/levels.js` format.

**Play-test recording:** when the game is played from the local server (`node tools/serve.js`, then http://localhost:8765), every try at a level is recorded on this computer in `playtests/playlog.jsonl` (fences, X marks, Undo, Restart, hints, wrong closed fences, pauses, the win). Nothing is sent anywhere else, and `playtests/` stays out of git. `node tools/playreport.js` turns it into `playtests/report.md`, one row per try, marking which levels the player already knew.

`node tools/levelreport.js` writes `LEVELS.md` and `level-report.html`: the same numbers for every level in the game.

## Develop

```
node tools/build.js                       # inline src/ (styles, font, art, code) into Save_the_Baby_Zombies.html
node tools/validate.js --md VALIDATION.md # uniqueness, no-guess traces, turn-based movement reachability
node tools/selftest.js                    # solver vs brute force
node tools/browsertest.js                 # plays the built game in Firefox and WebKit (Safari's engine)
```

The browser test needs a one-time setup: `npm install`, then `node tools/browsertest.js --install`, which downloads the test browsers into `node_modules`. It clicks through How to play, taps through level 1, checks X marks and the "not quite" reaction, follows the hint hand to solve level 2, checks turn-based walking and the menus, and saves screenshots to `browser-test-shots/`. Pass `firefox`, `webkit` or `iphone` to run just one. WebKit on Windows is close to Safari but is not Safari, and it has no sound, so a real iPhone check is still worth doing.

The game code is in `src/` (`game.html` page, `style.css`, `game.js`, `engine.js`, `levels.js`, `assets/`). The character art in `src/assets/` is WebP, shrunk from the designer's PNGs with ffmpeg, for example `ffmpeg -i zombie_face.png -vf scale=280:-1 -c:v libwebp -q:v 86 zombie_face.webp`. The font is Fredoka (Open Font License) and the icons follow Tabler Icons (MIT); both licences are in `src/assets/`.

See `REPORT.md` for the implementation and validation report.
