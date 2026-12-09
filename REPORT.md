# Save the Baby Zombies! — prototype report

**Deliverable:** `Save_the_Baby_Zombies.html` is a single self-contained file (about 350 KB with the character art and font built in). It has no dependencies, no network requests and no external assets, so it works offline. Open it in any modern browser.

## December 2026 redesign

On 5 December 2026 the game was rebuilt to the designer's design guide (`design/DESIGN.md`, kept out of the public repository). What changed:

- **Look:** green night lawn while playing, purple for menus, Fredoka font, the designer's character art, blue fences and bolts, and no boxes or bars on the play screen.
- **Play screen:** level number, Restart and Menu at the top; Undo, a Fence / X switch and Hint at the bottom. Nothing else.
- **Dr. Brainstein** is off screen until he taunts: he zooms up from the bottom, his bubble types out with a gibberish voice, and he leaves again.
- **Tips:** each level has one short tip, hidden at first. It drops down in a card at the top of the screen only when the player is stuck (no input for 15 seconds, or 6 seconds on tutorial levels). "Not quite" messages use the same card. It is not Dr. Brainstein talking.
- **Turn-based walking:** walkers take one turn for every fence placed or removed. X marks are free. A walker at the end of its path, or facing a fence, spends one turn turning around. Undo walks them back and counts as one move.
- **Closed but wrong fence:** the power runs halfway, stalls and flickers, the board shakes, smoke rises, and the card says what kind of mistake it is ("Not enough energy! Use up all the bolts.", "Too much energy!…", "It has to be one fence!", a robot inside, or a baby left outside), never where. It never shows where the mistake is.
- **Stars:** 1 for saving the zombies, 2 for doing it without hints, 3 for no hints and within the level's move and time targets (moves: 1.3 x the fences in the answer, plus 2, or plus 6 on walker levels; time: 20 s plus 6 s per fence).
- **Reset progress:** a small clock-and-arrow button in the title screen's top-left corner asks "Start over from level 1?" in a pop-up (Keep / Start over). Settings still has its own Reset.
- **New screens:** title, pause menu, How to play, between-levels animation, and plain Levels and Settings screens. The Music button is there but has nothing to play yet.
- **How to play** shows only what the next level needs: the goal and bolts before level 1, the crossed-out bolt before its first level, and walkers before the first walker level. The menu's How to play shows the pages seen so far.
- **Animated lessons (9 December 2026):** How to play is now a pop-up card over the board. The level loads first, with its clock paused while the card is open. Each page loops a short animation and plays sounds on the first loop only.
  - **Goal:** two tiles, a robot right next to a zombie. First without a fence: the robot reaches the zombie, the zombie cries and a cross pops up under the two of them with a "dun dun". Then with a fence: the robot gets zapped, the zombie cheers and a tick pops up in the same place.
  - **Bolts:** on one board, a hand taps two fences next to a 2 bolt and a tick pops up. The tick goes, the hand taps a third: the extra fence turns pink, the bolts shake and a big cross appears.
  - **Crossed-out bolt:** the hand taps a fence next to it (cross), then holds two edges to mark X's (tick).
  - **Walkers:** still a still picture.
  - **Level 1 guide:** as soon as Dr. Brainstein leaves, the hand shows the fence between the zombie and the robot; once that is built, the fence between the zombie and the bolt. Then it stops, and the player finds the rest. After 15 idle seconds the hand taps the Hint button, as on other levels. The guide does not start if the player has already done anything (built a fence or X, pressed Undo, or flipped the switch). This also fixed a rare clash where the guide flipped a player's switch back to fence mode just as they tapped.
  - The zombie uses the same face for every mood for now. Happy and sad faces are used automatically once `src/assets/zombie_face_happy.webp` and `zombie_face_sad.webp` exist and the game is rebuilt.
- **Hand hints:** a hint shows one edge at a time. The edge glows, a dashed ring marks the tile or corner the reason comes from, and a cartoon hand taps the edge. The player makes the move.

The tables below describe the current build. Still open from the design guide: sideways phone and the 960 x 600 itch.io window (the game shows a phone-shaped column for now), final level select, settings and home page designs, and face animations.

## What is in the prototype

| Area | Implemented |
| --- | --- |
| Board | Pointy-top hex grid, axial coordinates, one shared edge object per tile pair, GDD edge numbering 0–5. |
| Input | Tap an edge to toggle a fence. Drag through corners to draw or erase several edges as one undo step. X mode button, right-click, or touch long-press for X marks. Undo, Reset (undoable), Hint, mouse hover preview, keyboard shortcuts (Z undo, X mode, H hint, Esc menu). In fence mode a tap on an X removes it. |
| Energy display | Blue bolts with a white core and a soft glow, dark outline, no plate behind them. A used bolt turns plain grey with no glow, and blue again when a fence is removed. Zero is a grey bolt in a red "no" ring. An overfilled tile shakes its bolts and buzzes. Optional used/required numbers (Settings). |
| Fences | While drawing: a solid blue line with a dark outline and soft glow, a joint dot at each corner and a spark star on each loose end. When solved: thicker and brighter with a pale centre line, a big glow, four soft lights running around the wire (one lap in 6 s) and lit grass inside. Draw-in animation follows drag direction. X marks are pale pink with a dark outline and are free. |
| Errors | Fences that meet three at a corner turn pink and dashed. A closed loop that is not the answer runs the "wrong fence" animation (power stalls halfway, flicker, small shake, smoke) and says "Not quite. Try again!" without showing where it is wrong. The fence stays. |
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
| `Save_the_Baby_Zombies.html` | The built game: open this. |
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


## Home page scene (2026-12-09)

- New home page art from the designer: a wide hill background and bigger cut-outs of the baby zombie, a robot and Dr. Brainstein (in src/assets/home_*.webp; the in-game pictures are unchanged).
- One background works on every screen: it is pinned to the bottom and a phone shows its middle; the sky above it is filled with the picture's own top colour.
- The zombie waddles at the front left, three robots hover behind him with shadows on the grass and bob up and down, and Dr. Brainstein floats top right with a swaying trail. Characters glide apart smoothly as the screen gets wider and closer together as it narrows (from a width/height of 0.6 to 1.4), with no jumps. Dr. Brainstein's trail is three soft brush swooshes (pointed ends, fading out) that curve down behind him, like the GPT reference. The middle robot sits further left on phones. The three red alarm marks above each robot's siren were cut into their own picture (home_robot_alarm.webp) and flash on and off about once a second, each robot at a different moment.
- The hill is bent rounder in the game as one fixed curve tied to the picture, like the top of a planet (HILL_ROUND in game.js; 0 = as drawn). A wide screen shows more of the curve; a tall phone shows only its gentle middle. On tall screens the hill picture is also zoomed out to 55% (gliding back to 100% on wide screens) so a phone sees the tufts and edges of the hill; the soil colour fills in below it. Characters move down with the ground under them.
- The pause menu has a Home button (under How to play) that goes back to the home page. Before this, the only way home was the Menu button after winning a level.
- Checked on a phone (375x812), a phone turned sideways (844x390), a tablet (768x1024) and a computer (1280x800). The game file grew from 368 KB to 614 KB.

## New character heads (2026-12-09)

- The zombie and robot heads on the tiles are the designer's new, sharper crops (zombie_face.webp, robot_face.webp, 400 px wide; the old ones were 280 px). They are drawn at the same size as before.
- The robot head's three red alarm marks are a separate picture (robot_face_alarm.webp) laid above the siren, and they flash about once a second in every level and lesson, each robot at a random moment.
- Dr. Brainstein's new head is cleaned up and saved as src/assets/dr_brainstein_face.webp for later. It is not in the game yet (build.js does not include it).
- The game file is now 665 KB.

## Hint button and shortcuts (2026-12-09)

- The lightbulb on the Hint button has its rays back (outline only, no yellow fill), so it reads as a lightbulb and sits centred. When the button nudges the player, it glows the same light blue as the lightning bolts (it had lost its rays and looked low). The same bulb shows in the win screen stats.
- The hand that nudges the Hint button now points straight down and taps straight down.
- The board area sits a little lower (top 12rem, bottom 21rem instead of 8.5rem and 22.5rem).
- Designer shortcut: hold I and Z together to unlock every level; do it again to lock them back. A note at the top confirms it, even over menus.
- A loose fence end now shows a crackling electric spark (glow, white-hot core and uneven zigzag crackles that flicker) instead of a white star.
- Dr. Brainstein's level-start lines are rewritten as one story: he sends his robots after the baby zombies, gets more desperate level by level, and ends in his lair. He no longer claims the lightning (the bolts are not his). See TAUNTS in game.js.
- The tip card sits under the top buttons again, placed in the middle of the space between the buttons and the board (as far from one as from the other) on every level and screen; the board area starts a little lower (15.5rem) so even the tallest boards leave room. It waits until Dr. Brainstein has gone before it shows.
- Hints only draw the dashed ring around a bolt tile, never around a zombie, robot or empty tile (a ring there looked like "fence this one tile in").
- How to play pictures use the same crackling spark on loose fence ends as the board (they had turned into black stars). The crossed-out bolt page now works like the bolt page: the hand puts one fence next to it, it turns pink, and a red cross pops up with the wrong-move sound. It no longer teaches holding an edge for an X. It pops up the first time a level with a crossed-out bolt starts (level 3).
- Fixed: on level 1, if the guide hand was showing and the player flipped the switch to X, the guide flipped it back to Fence, so the next tap placed a fence instead of an X. Flipping to X now counts as playing on your own: the guide and its hand go away. (This was also the cause of the play test failing now and then in Firefox.)
- The home page title is now the designer's "Save the Baby Zombies" logo picture (src/assets/home_logo.webp, cut out of its white background), a little bigger on wide screens. 
- The game is renamed "Save the Baby Zombies!" everywhere: browser tab, page text, README, notes and tools. The built file is now Save_the_Baby_Zombies.html; the old Save_the_Zombies.html is kept as a tiny page that forwards to it, so old links and bookmarks still work. The GitHub repo and its web address (save-the-zombies) and the saved-progress keys (stz:) keep their old names so links and progress survive.
- Level 1: once the player has placed both guided fences, the tip card says "Nice! Now join the sparks to close the fence around the baby."
- New baby zombie picture (the designer's glossy version with smooth arms) on the home page and the win screen.
- Win screen: the three stars are bigger (7rem), all the same size and spaced further apart. The middle button is now Levels (opens the level list; closing it goes to the home page) instead of Menu.
- Level 2 tip reworded: "The number of bolts shows how many fences a tile needs. Use them all!"
- Home page: each shadow (zombie and robots) now tilts to match the slope of the curved ground under it, so it lies along the hill (left side tilts one way, right side the other).
- Home page: the zombie's shadow slides a little with its rocking, in step with it: toward where it leans each time.
- The Fence side of the Fence/X switch now shows a lightning bolt instead of a line with two dots.
- Win screen: the zombie's shadow is narrower and moved left and down to sit under the new zombie's feet.
- New crying face for a caught baby zombie (in How to play), replacing the old sad face; it keeps its full colours and has its own tears.
- Wrong-fence messages: "Too many fences!" for a bolt with too many; "It has to be only one continuous fence!" for two closed rings; "Uh oh, a baby zombie is left outside!".
- Every Dr. Brainstein line now ends with "Mwahaha!"; level 2 is now "I'll lock you in my lab, little zombie!" and level 6 "You've got nowhere to hide this time!".
- Mistake card: solid red outline (same red as its ! icon) instead of the dashed purple one.
- Bigger victory: on the board the fence flashes, a shock ring rolls out, robots get zapped and babies sparkle (new boom and zap sounds). The win screen now has a fanfare, confetti cannons and rain, the title hopping in letter by letter, stars slamming in one at a time with sparkle bursts and rising dings, turning light rays behind the zombie, the zombie bouncing with a squash and stretch, white twinkling sparkles around it, floating hearts, and the time and moves counting up.
- Win screen fix: the waiting stars (drawn big before they slam in) and the light rays poked past the screen sides, which made a scroll bar flash at the bottom. The screen now clips at its sides, and stars slam in from 2x instead of 3x.
- Walkers: a gray track on the ground shows each walker's route (a line for back-and-forth, a closed shape for a loop). The dashed ring is gone; the arrow is drawn over the characters, and the turn-around mark sits at the walker's feet, pointing the way it will head after turning. Arrows disappear as walkers set off and reappear once they land.
- Buttons: the round buttons and the Fence / X switch have a solid lavender edge underneath; the Hint glow wraps the button and its edge.
- Win scene: after the power runs round the fence, every robot hops to the nearest fence at the same moment, flickers with the shock, and is left burnt near-black and smoking; the win screen waits for it. Character shadows are now drawn under the fence.
- How to play: the goal page robot gets the same shock and burn; the walker page is now an animation (step, turn at the end of the track, blocked by a fence).
