# Save the Baby Zombies!

A charming hexagonal logic puzzle prototype: build one closed electric fence to keep the baby zombies inside and Dr. Brainstein's robots outside.

**Play online:** https://ohrisaactan.github.io/save-the-zombies/

Or open `Save_the_Baby_Zombies.html` in any modern desktop or Android browser. It is a single offline file with no dependencies. On iPhone, use the online link: chat apps and the Files app preview HTML without running it.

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
