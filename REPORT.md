# Save the Zombies! — prototype report

**Deliverable:** `Save_the_Zombies.html` is a single self-contained file (about 100 KB). It has no dependencies, no network requests and no external assets, so it works offline. Open it in any modern browser.

## What is in the prototype

| Area | Implemented |
| --- | --- |
| Board | Pointy-top hex grid, axial coordinates, one shared edge object per tile pair, GDD edge numbering 0–5. |
| Input | Tap an edge to toggle a fence. Drag through corners to draw or erase several edges as one undo step. X mode button, right-click, or touch long-press for X marks. Undo, Reset (undoable), Hint, mouse hover preview, keyboard shortcuts (Z undo, X mode, H hint, Space play/pause, `.` step). |
| Energy display | Yellow bolts in fixed dice positions turn grey when used and yellow again when a fence is removed. Zero is a crossed-out bolt, distinct from an empty tile. An overfilled tile turns soft red. Optional used/required numbers. |
| Fences | Two states. A placed wire is a dark, unpowered cable, and any loose end crackles. The fence powers up only when the circuit is complete: one closed loop that uses every energy bolt exactly. Then each bolt flies from its tile into the wire, a pulse races around the loop lighting it cyan, and current keeps flowing one way round. A closed loop with the wrong energy fizzles out partway round. Removing an edge powers it down. Draw-in animation follows drag direction. X marks are free. |
| Errors | Branch corners get a red ring and red fences. A closed loop that is not a solution gets a specific message: extra loops, wrong clue counts, or a robot inside / baby outside. |
| Win | Exactly one loop with every clue and character satisfied. The fence powers up first, then the inside turns green, babies cheer with hearts, robots wobble, the villain says "Curses!", and a fanfare plays. The results card offers Replay or Next level. |
| Characters | Inline SVG baby zombie (mint skin, purple hair, crossed bandage, one tooth, torn shirt, purple shorts), lavender robots with angry yellow triangle eyes and a blinking red antenna, and Dr. Brainstein in his hover pod pinching a joystick, pinky raised. Sprites render above grid, fences and dots and are never hit-tested. |
| Audio | Fully synthesised with Web Audio, so there are no files. Each fence plays the next note of a rising ten-note pentatonic run. After the top note it alternates between the top two notes, and a pause of more than one second starts the climb again from the lowest note. Also spark crackle, chime when a clue completes, buzz on errors, baby giggles, villain laugh, win flourish. Sound toggle is saved. |
| Hints | The Hint button applies its own suggestion: it places the fences, or removes a wrong fence or X, one edge at a time with the usual sounds, as a single undoable step. The reason stays in the tip bar. On the moving level, hints auto-fill every fence except the gaps on a walker’s path, and they save those gaps for last. A gap is only highlighted, so the player closes it at the right moment, and so does the final timing hint. Mistakes are fixed first. Each X-mark deduction, such as two babies side by side or a zero tile, is taught once, and that is remembered across levels. After that, hints skip X marks and point at the next fence to connect, with its named rule and reason. Faint X marks show only the edges that explain it, so players never have to mark every X. If no named rule applies, the hint is labelled "Solver reveal" so it is never passed off as a deduction. |
| Movement (P1) | Authored routes drawn as dotted paths, 1 s per step by default (adjustable 0.4–2 s), Pause/Play and single Step. Fences block crossing both ways. A walker never bumps into a fence. If its next step is fenced, it quietly turns back along its previous route edge when that is open; if not, it stays where it is until a gap opens. Fences cannot be added on an edge someone is crossing. Undo restores the full simulation snapshot and pauses for 1.2 s. Reset restores positions, directions and fences. |
| Debug (P1) | Developer mode (settings toggle, backtick key, or `#dev` in the URL) shows solution count, the full deduction trace (click a step to highlight it), an optional solution overlay (off by default), live state, and JSON snapshot export/import including level ID and simulation state. Developer mode also opens the bonus level. |
| Progress | Completed levels and settings are saved in browser storage. A Reset progress button in the menu asks for a second tap, then clears completed levels, unlocks and the once-only hint lessons, and keeps sound, numbers and speed settings. Levels unlock in order, and the menu has an "Unlock all levels (playtest)" toggle. The game still works if storage is blocked. |

## Levels

| # | Name | Board | Teaches | Rule-based solve |
| --- | --- | --- | --- | --- |
| 1 | Fence Them In (tutorial) | 3 cells | Draw one closed fence around a baby; a 1-bolt tile powers it | 4 steps |
| 2 | Power Up (tutorial) | 4 cells | Bolts count fences inside or outside: a 5-bolt tile joins the baby | 7 steps |
| 3 | No Power Here (tutorial) | 7 cells | Zero tiles: no fence may touch them; two babies side by side | 22 steps |
| 4 | First Rescue | 11 cells | One fence around two babies far apart, through empty tiles | 38 steps |
| 5 | Mind the Corners | 14 cells | Corners: no dead ends, no branches | 40 steps |
| 6 | Zero Power | 19 cells | Zero clues, X marks, corner continuity, completed clues | 53 steps |
| 7 | Power Grid | 25 cells, tall | Shared fences count twice, a 2 next to a 1, a zero inside the fence, no premature loop | 74 steps |
| 8 | Little Wanderer (moving) | 17 cells | One wandering baby: close the gap when it is inside | 66 steps, then timing |
| 9 | Patrol Panic (moving) | 19 cells | A wandering baby and a patrolling robot | 79 steps, then timing |
| 10 | Robot Parade (moving) | 19 cells | Two robots that start inside and must be let out | 75 steps, then timing |
| 11 | Rush Hour (moving) | 37 cells | Two wandering babies and two patrolling robots at once | 135 steps, then timing |
| Bonus | Brainstein’s Lair (Insane, moving) | 61 cells | The GDD's hard board, plus 2 wandering babies and 2 patrolling robots | Stalls: may need trial and error, then timing |

The menu groups them as Tutorial, Campaign, On the move (experimental) and Bonus. Levels unlock in order, and any level a player has already finished stays open, so earlier saves keep working. The bonus level only appears once all eleven are complete, or when "Unlock all levels" is on. Finishing the last one announces it on the results card. It is labelled Insane and its tips warn that it may need trial and error, and that hints there sometimes reveal answers.

**Idle nudge:** after 5 seconds without input, the Hint button pulses with a "Stuck? Tap here!" bubble, and any tap or key hides it. It waits 15 seconds on the bonus level. It never appears on the title screen or in menus. On moving levels it also stays quiet while the only thing left is waiting to close a walker's gap.

Tutorials 1 and 2 were designed by hand; levels 3–5 came from `tools/genstatic.js`, which seeds the concept to teach (a zero tile, two babies, corner logic) and checks the step count fits the ramp. Every level has at least one energy tile, since that is where the fence’s power comes from, and the validator fails any level without one. Levels 6, 7 and 9 were found with `tools/generate.js`, and moving levels 8, 10 and 11 with `tools/genmoving.js`, which places walker routes that cross the target fence. Both pick a target loop, add clues and characters until the rule-based solver finishes from an empty board, remove anything redundant, then confirm uniqueness with the exhaustive solver.

## Validation

Run these with Node from the project folder:

```
node tools/validate.js --md VALIDATION.md
node tools/selftest.js
node tools/build.js
```

- **Uniqueness:** the exhaustive solver searches inside/outside assignments with clue and connectivity pruning, capped at 2 solutions. Each level returns exactly one, with the search complete.
- **Solver correctness:** a self-test compares it against brute force over all inside sets on 40 random radius-2 puzzles, with solution counts from 0 to 993. There were no mismatches.
- **No guessing:** the rule-based solver completes levels 1–3 from an empty board using only that level's allowed rules. Its result equals the exhaustive solution. The full forced-move sequences are in `VALIDATION.md`.
- **Movement:** for each moving level, the validator explores every reachable combination of walker positions, directions and route fences, up to 221,184 states for Rush Hour. The rescue is reachable, no state is a soft-lock, no transition crosses an active fence, and once the loop is closed correctly everyone stays on the right side. The fence shape is unique from clues and sitting characters alone; walkers are ignored by the static solver.
- **Bonus level (GDD 61-cell board):** confirmed unique in about 20 ms. Its four walkers sit on empty tiles and cross that fence; the movement search covers 221,184 states with no soft-locks. The rule-based solver stalls with 164 edges unknown, which matches the GDD's note that it felt guess-heavy.

## Browser testing done

Tested in the Chromium-based browser pane of the Claude desktop app at 1280×720 and in 375×812 phone emulation:

- Tapping, multi-corner drags, erase drags, right-click X, touch long-press X, and a straight drag across a tile interior, which correctly placed nothing.
- Undo and reset, live pip updates, overfill and branch errors, and the closed-but-wrong message.
- The win flow on all four levels. Levels 1 to 3 were each solved by following only the in-game Hint button and never marking an X, with no solver reveals.
- Movement timing: a robot shut inside gets a clear message and stays inside, and closing the gap after it steps out wins. Also crossing refusal and snapshot undo.
- Developer panel, snapshot export and import, and the phone layout. A horizontal overflow bug at phone width was found and fixed.

## Limitations and open points

- **Not yet tested** on real phones, iOS Safari or Firefox. Audio was triggered but not listened to. Please do a quick hands-on pass on target devices.
- The unpowered and powered fence states are an addition to the GDD, which describes only the glowing cyan fence.
- When a tab is hidden, browsers pause animation frames, so walkers freeze until the tab is visible again. That is acceptable for a game, but worth knowing.
- One deduction rule was added beyond the GDD list: "Clue picks a side". If a clue tile's neighbours are known, only one side of the fence may fit its number. Level 1 needs it once.
- Hints may use every named rule. On level 3 they can therefore reach the answer without the 1+2 pair rule that the level is built to teach.
- The experimental level unlocks after level 3. It is listed separately as "Experimental lab", as the GDD asks.

## Files

| File | Purpose |
| --- | --- |
| `Save_the_Zombies.html` | The built game: open this. |
| `src/engine.js` | Geometry, win analysis, exhaustive solver, rule-based solver, movement step. Shared by the game and the tools. |
| `src/levels.js` | Level data in the GDD's suggested format, plus the debug-only solutions. |
| `src/game.html` | Page template: art, styles, UI, input, audio. |
| `tools/build.js` | Inlines the engine and levels into the single HTML file. |
| `tools/validate.js` | Uniqueness, rule-based solvability, forced-move traces and movement reachability. |
| `tools/selftest.js` | Checks the solver against brute force. |
| `tools/generate.js`, `tools/try.js` | Level design helpers. |
| `tools/serve.js` | Tiny local server for playtesting. It is optional, since the HTML file opens directly. |
| `VALIDATION.md` | Latest validator output with full traces. |
