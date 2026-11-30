# Save the Zombies!

A charming hexagonal logic puzzle prototype: build one closed electric fence to keep the baby zombies inside and Dr. Brainstein's robots outside.

**Play:** open `Save_the_Zombies.html` in any modern browser (desktop or mobile). It is a single offline file with no dependencies.

## Develop

```
node tools/build.js                       # inline src/ into Save_the_Zombies.html
node tools/validate.js --md VALIDATION.md # uniqueness, no-guess traces, movement reachability
node tools/selftest.js                    # solver vs brute force
```

See `REPORT.md` for the implementation and validation report.
