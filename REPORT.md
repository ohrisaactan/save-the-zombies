# Save the Zombies! — prototype report

**Deliverable:** `Save_the_Zombies.html` is a single self-contained file (about 350 KB with the character art and font built in). It has no dependencies, no network requests and no external assets, so it works offline. Open it in any modern browser.

## December 2026 redesign

On 5 December 2026 the game was rebuilt to the designer's design guide (`design/DESIGN.md`, kept out of the public repository). What changed:

- **Look:** green night lawn while playing, purple for menus, Fredoka font, the designer's character art, blue fences and bolts, and no boxes or bars on the play screen.
- **Play screen:** level number, Restart and Menu at the top; Undo, a Fence / X switch and Hint at the bottom. Nothing else.
- **Dr. Brainstein** is off screen until he taunts: he zooms up from the bottom, his bubble types out with a gibberish voice, and he leaves again.
- **Tips:** each level has one short tip, hidden at first. It drops down in a card at the top of the screen only when the player is stuck (no input for 15 seconds, or 6 seconds on tutorial levels). "Not quite" messages use the same card. It is not Dr. Brainstein talking.
- **Turn-based walking:** walkers take one turn for every fence placed or removed. X marks are free. A walker at the end of its path, or facing a fence, spends one turn turning around. Undo walks them back and counts as one move.
- **Closed but wrong fence:** the power runs halfway, stalls and flickers, the board shakes, smoke rises, and the card says "Not quite. Try again!". It never shows where the mistake is.
- **Stars:** 1 for saving the zombies, 2 for doing it without hints, 3 for no hints and within the level's move and time targets (moves: 1.3 x the fences in the answer, plus 2, or plus 6 on walker levels; time: 20 s plus 6 s per fence).
- **New screens:** title, pause menu, How to play, between-levels animation, and plain Levels and Settings screens. The Music button is there but has nothing to play yet.
- **How to play** shows only what the next level needs: the goal and bolts before level 1, the crossed-out bolt before its first level, and walkers before the first walker level. The menu's How to play shows the pages seen so far.
- **Hand hints:** a hint shows one edge at a time. The edge glows, a dashed ring marks the tile or corner the reason comes from, and a cartoon hand taps the edge. The player makes the move.

The tables below describe the current build. Still open from the design guide: sideways phone and the 960 x 600 itch.io window (the game shows a phone-shaped column for now), final level select, settings and home page designs, and face animations.

## What is in the prototype

| Area | Implemented |
| --- | --- |
| Board | Pointy-top hex grid, axial coordinates, one shared edge object per tile pair, GDD edge numbering 0–5. |
| Input | Tap an edge to toggle a fence. Drag through corners to draw or erase several edges as one undo step. X mode button, right-click, or touch long-press for X marks. Undo, Reset (undoable), Hint, mouse hover preview, keyboard shortcuts (Z undo, X mode, H hint, Esc menu). In fence mode a tap on an X removes it. |
| Energy display | Blue bolts with a white core and a soft glow, dark outline, no plate behind them. A used bolt turns plain grey with no glow, and blue again when a fence is removed. Zero is a grey bolt in a red "no" ring. An overfilled tile shakes its bolts and buzzes. Optional used/required numbers (Settings). |
| Fences | While drawing: a solid blue line with a dark outline and soft glow, a joint dot at each corner and a spark star on each loose end. When solved: thicker and brighter with a pale centre line, a big glow, four soft lights running around the wire (one lap in 6 s) and lit grass inside. Draw-in animation follows drag direction. X marks are pale pink with a dark outline and are free. |
| Errors | Fences that meet three at a corner turn pink and dashed. A closed loop that is not the answer runs the "not quite" animation (power stalls halfway, flicker, small shake, smoke) and says "Not quite. Try again!" without showing where it is wrong. The fence stays. |
| Win | Exactly one loop with every clue and character satisfied, checked after the walkers' turn. The solved board shows for about a second, then the purple screen drops down: "Zombies saved!", stars, the zombie zooming in, time / moves / hints, then Replay, Menu and Next. |
| Characters | The designer's art: zombie and robot faces on the board (head only, soft shadow), full zombie, robot and Dr. Brainstein on the title and between-levels screens. Walkers are mirrored to face the way they are heading. Sprites are never hit-tested. |
| Audio | Fully synthesised with Web Audio, so there are no files. Each fence plays the next note of a rising ten-note pentatonic run. After the top note it alternates between the top two notes, and a pause of more than one second starts the climb again from the lowest note. Also spark crackle, chime when a clue completes, buzz on errors, baby giggles, villain laugh, win flourish. Sound toggle is saved. |
| Hints | One edge per hint, shown with a glowing highlight, a dashed ghost fence (red dots for a fence or X to take away), a dashed ring on the bolt tile or corner the reason comes from, and a hand that taps the edge. The hint never places anything: the player taps, and the hand goes once that edge is changed. The Fence / X switch flips to fence so one plain tap works. Mistakes are pointed out first. Then the next fence the deductions find from the player's board, preferring one that carries on a loose end; X-only deductions are skipped. On walker levels, gaps on a walker's path are saved for last; once the rest of the fence is right, the game searches every order of moves (including placing and removing one spare fence for two extra walker steps) and points at the first move of the quickest finish. Every level, including the bonus, can be finished by following only the hand, and no hint wastes a move. On tutorial levels a free hand (not counted as a hint) shows the next fence on level 1 at the start and whenever the player is idle for 6 seconds. |
| Movement (P1) | Turn-based. Each fence placed or removed gives every walker one turn: a step to the next tile of its route, or a turn-around on the spot at the end of a back-and-forth route or when a fence blocks the way. A cream arrow and dashed ring show the next step; a small U-turn mark shows a turn-around. X marks move nobody. Undo and Restart restore positions and directions. |
| Debug (P1) | Developer mode (settings toggle, backtick key, or `#dev` in the URL) shows solution count, the full deduction trace (click a step to highlight it), an optional solution overlay (off by default), live state, and JSON snapshot export/import including level ID and simulation state. Developer mode also opens the bonus level. |
| Progress | Finished levels, best stars and settings are saved in browser storage. Reset (Settings) asks for a second tap, then clears finished levels, stars, unlocks and the once-only lessons. Levels unlock in order; "Unlock all levels" shows in developer mode. The game still works if storage is blocked. |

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
| 8 | Little Wanderer (moving) | 17 cells | One wandering baby: close the gap when it is inside | 66 steps, then move order |
| 9 | Patrol Panic (moving) | 19 cells | A wandering baby and a patrolling robot | 79 steps, then move order |
| 10 | Robot Parade (moving) | 19 cells | Two robots that start inside and must be let out | 75 steps, then move order |
| 11 | Rush Hour (moving) | 37 cells | Two wandering babies and two patrolling robots at once | 135 steps, then move order |
| Bonus | Brainstein’s Lair (Insane, moving) | 61 cells | The GDD's hard board, plus 2 wandering babies and 2 patrolling robots | Stalls: may need trial and error, then move order |

The Levels screen shows them as a numbered grid with each level's best stars. Levels unlock in order, and any level a player has already finished stays open, so earlier saves keep working. The bonus level only appears once all eleven are complete, or when "Unlock all levels" is on. Finishing the last one announces it on the results card. It is labelled Insane and its tips warn that it may need trial and error, and that hints there sometimes reveal answers.

**Idle nudge:** after 15 seconds without input (30 on the bonus level), the Hint button glows and the hand taps it, and the level's tip drops down at the top. Any tap or key hides the hand. On tutorial levels the free board hand appears instead, after 6 seconds. It never appears on the title screen or in menus.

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
- **Movement (turn-based):** for each walker level, the validator first spends one move per fence that is not on a walker's route, then explores every order of route-fence moves and spare moves (spare moves come in pairs), up to 55,296 states for Rush Hour. The rescue is reachable and no state is a soft-lock. The fence shape is unique from clues and sitting characters alone; walkers are ignored by the static solver.
- **Bonus level (GDD 61-cell board):** confirmed unique in about 20 ms. Its four walkers sit on empty tiles and cross that fence; the movement search covers 55,296 states with no soft-locks. The rule-based solver stalls with 164 edges unknown, which matches the GDD's note that it felt guess-heavy.

## Browser testing done

Tested in the Chromium-based browser pane of the Claude desktop app at 1280×720 and in 375×812 phone emulation:

- Tapping, multi-corner drags, erase drags, right-click X, touch long-press X, and a straight drag across a tile interior, which correctly placed nothing.
- Undo and reset, live pip updates, overfill and branch errors, and the closed-but-wrong message.
- Every level, including the bonus, was finished by following only the hint hand (5 December 2026), and the walker levels were also rescued by the hand after closing every fence at the wrong moment.
- Movement timing: a robot shut inside gets a clear message and stays inside, and closing the gap after it steps out wins. Also crossing refusal and snapshot undo.
- Developer panel, snapshot export and import, and the phone layout. A horizontal overflow bug at phone width was found and fixed.

## Limitations and open points

- `node tools/browsertest.js` plays the built game in Firefox and in WebKit (Safari's engine) at desktop and iPhone size. **Not yet tested** on a real iPhone since the redesign, and the new sounds were triggered but not listened to. Please do a quick hands-on pass on target devices.
- One deduction rule was added beyond the GDD list: "Clue picks a side". If a clue tile's neighbours are known, only one side of the fence may fit its number. Level 1 needs it once.
- Hints may use every named rule. On level 3 they can therefore reach the answer without the 1+2 pair rule that the level is built to teach.
- Faint dots mark the tiles a walker visits. The design guide shows only the arrow and ring, so this is an addition to confirm with the designer.
- While Dr. Brainstein is up, the Fence / X switch fades out for a moment so it does not cover his face.

## Files

| File | Purpose |
| --- | --- |
| `Save_the_Zombies.html` | The built game: open this. |
| `src/engine.js` | Geometry, win analysis, exhaustive solver, rule-based solver, movement step. Shared by the game and the tools. |
| `src/levels.js` | Level data in the GDD's suggested format, plus the debug-only solutions. |
| `src/game.html` | Page template: the play screen and the menu screens. |
| `src/style.css` | All styles. Colours and sizes follow the design guide. |
| `src/game.js` | Drawing, input, audio, hints, walking, screens. |
| `src/assets/` | Character art (WebP, shrunk from the designer's PNGs with ffmpeg), the Fredoka font and the font and icon licences. |
| `tools/build.js` | Inlines styles, font, art, engine, levels and game code into the single HTML file. |
| `tools/browsertest.js` | Plays the built game in Firefox and WebKit and saves screenshots. |
| `tools/validate.js` | Uniqueness, rule-based solvability, forced-move traces and movement reachability. |
| `tools/selftest.js` | Checks the solver against brute force. |
| `tools/generate.js`, `tools/try.js` | Level design helpers. |
| `tools/serve.js` | Tiny local server for playtesting. It is optional, since the HTML file opens directly. |
| `VALIDATION.md` | Latest validator output with full traces. |
