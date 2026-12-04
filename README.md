# Save the Zombies!

A charming hexagonal logic puzzle prototype: build one closed electric fence to keep the baby zombies inside and Dr. Brainstein's robots outside.

**Play online:** https://ohrisaactan.github.io/save-the-zombies/

Or open `Save_the_Zombies.html` in any modern desktop or Android browser. It is a single offline file with no dependencies. On iPhone, use the online link: chat apps and the Files app preview HTML without running it.

## Develop

```
node tools/build.js                       # inline src/ into Save_the_Zombies.html
node tools/validate.js --md VALIDATION.md # uniqueness, no-guess traces, movement reachability
node tools/selftest.js                    # solver vs brute force
node tools/browsertest.js                 # plays the built game in Firefox and WebKit (Safari's engine)
```

The browser test needs a one-time setup: `npm install`, then `node tools/browsertest.js --install`, which downloads the test browsers into `node_modules`. It taps through level 1, lets the Hint button solve level 2, watches a moving level, and saves screenshots to `browser-test-shots/`. Pass `firefox`, `webkit` or `iphone` to run just one. WebKit on Windows is close to Safari but is not Safari, and it has no sound, so a real iPhone check is still worth doing.

See `REPORT.md` for the implementation and validation report.
