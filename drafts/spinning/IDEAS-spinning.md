# Spinning tiles, and other new ideas for levels 25–26

*Design draft, 11 December 2026. **Since the third pass (same day) spinning tiles are in the game, levels 26–31** (see "In the game" below). The mockup is `drafts/spinning/index.html` (open it through the local server: http://localhost:8766/drafts/spinning/index.html).*

## The short answer

**Spinning tiles: yes, build them.** Iron fences are normally stuck. A spinning tile carries **iron fence pieces you *can* turn**. Bolt tiles ask "how many fences?". A spinning tile asks "**which way round?**".

**Designer's decisions (11 Dec):**
- The pieces on a spinning tile are **iron fences**, the same as the old fences from level 11.
- **Walkers and spinning tiles stay apart.** No character sits or walks on a spinning tile. (Levels 26–31 do have walkers: the spinning tiles sit off their tracks.)
- **Look: Iron cog**, chosen from three. The tile is flat like the other tiles, with no 3D bottom layer, and keeps its dark outline so it still stands out.
- **Spin speed:** one spin takes 0.35 s (0.56 s at first, then 0.28 s, which felt a touch too fast). The lifted moment, when the hole underneath shows, was cut the most; the turn itself takes most of the time.

## How it plays

```
   before tap            lift            turn 60°           drop (clunk + dust)
     ⬡ ▪━▪               ⬡ ▪━▪ ↑          ⬡ ↻                 ⬡
         ┃                    ┃             ▪━▪                ▪━▪
         ▪                    ▪               ┃                  ┃
```

| Question | Answer |
|---|---|
| What is it? | A tile with **iron fence pieces** on some of its edges. You can't remove them, only turn them. |
| How do I spin it? | **Tap it.** One tap = one step (60°) clockwise. No dragging: dragging fights with drawing fences, and a small hex is hard to twist on a phone. |
| Backwards? | Use **Undo**. Turning back 1 step otherwise takes 5 taps. Quick taps queue up and play faster. |
| Bolt tiles | **Iron has no power**, the same rule as old fences. Bolt tiles only count the fences the player builds, so spinning never changes a bolt count. Good news: players can't "spin and watch the bolts light up" to find the answer by trial and error. |
| Its edges | The spinning tile **owns its six edges**. You can't draw or X on them. |
| One loop | The iron is real fence, so the one loop **must use it**, in exactly that shape. |
| Corners | At each corner of the spinning tile, 0 or 2 fences must meet, as everywhere else. That plus "which turns still fit?" does most of the solving. |
| Zero tiles | A crossed-out bolt next to it still works: the player can't build there, but the iron may face it (iron has no power), as with old fences. |
| Old fences | An old fence ending at a spinning tile's corner forces an iron piece to continue from it. Old fences never sit on a spinning tile's own edges. |
| Walkers | **Never on a spinning tile.** Kept separate on purpose. A tap on a spinning tile is a move, so the walkers step. |
| One answer, no guessing? | **Yes.** I checked the mockup puzzle with the game's own solver: it has exactly one answer, and the game's no-guessing rules plus the two rules above solve it. Without the spinning tile, the same clues allow 4 answers, so the iron shape carries real information. |

**Iron shapes:** keep two. **Corner** (two pieces side by side, 6 positions) and **Straight** (two opposite pieces, only 3 positions, so fewer taps). The mockup also has "Wide corner" and "One piece" to compare.

## The three looks (pick one in the mockup)

| Look | What it is | Why |
|---|---|---|
| **Iron cog** | A normal grass tile with a big riveted iron cog set into it. | It reads as "this turns" and matches the iron fences, and the tile still looks like ground. |
| **Iron plate** | The whole tile is a riveted steel tread plate with small turning arrows in the middle. | It is the most "machine". It stands out most from the grass. |
| **Grass turntable** | A grass tile with a dark ring cut into it and two yellow arrows chasing round. | It is the softest look. The arrows explain the tap without any text. |

All three lift out of a **dark socket**, so you can see the hole under the tile while it turns. The iron pieces use the same rods, rivets and square posts as the old fences.

## Fun or fiddly?

- **Fun:** the lift, turn and clunk feel physical, and it's the iron fences "coming alive" after levels 11–24 taught that iron never moves.
- **Fiddly risks:**
  1. Going back one step takes 5 taps. Fix: Undo, and the straight shape has only 3 positions.
  2. With one spinning tile, players can just try all 6 positions. Fix: from level 27, use two spinning tiles.
  3. It clashes with the "tile painting" notes idea (tap a tile to tint it). Pick one meaning for tapping a tile.

## In the game: gears (11 Dec, fourth pass, replaces the table below)

The designer reworked the idea: a **gear** is a cog on an ordinary tile, and it turns **only the iron on the tile's sides**. The tile, and any fence the player builds, stay put.

- The player can build on the gear tile's other sides. Iron that turns onto a player fence **knocks it off**: it pops off, and its bolt gets the power back. Iron onto an X mark removes the X. Undo brings everything back.
- The gear no longer shows the answer's shape. One iron piece could fit any of six sides, and the player has to work out which.
- No blue ring around the tile. The win glow on the gear's iron is soft now, like other iron (it used to show a hard pale strip).
- **Level Maker:** a gear's iron is the **old fences on its tile's sides** (the designer did this first in slot 26). Gear tool (key 9): click a tile for a gear; click the tile away from the cog to take it off. **Point at the cog** (any tool) to see the iron where it starts; **click the cog** to turn that start one step, like a tap in the game.
- **Step-by-step checker:** a new step, "try the gear". It tries each turn and remembers the turns that can't fit. A bolt next to an undecided gear uses a fewest-to-most fence range.

| Level | Gear iron | Taps |
|---|---|---|
| 26 Brain Teaser (designer's layout) | 3 pieces in a row; the player builds the 4th side | 3 |
| 27 Busy Lab | **one** piece | 3 |
| 28 Patrol Panic | corner (2 side by side) | 2 |
| 29 Robot Parade | 2 pieces with a gap | 3 |
| 30 Rush Hour (boss) | two gears: a corner, and 2 pieces with a gap | 2 + 3 |
| 31 Brainstein's Lair (bonus) | two gears: 2 opposite pieces, and one piece | 2 + 3 |

All have one answer and no guessing (31 keeps its planned guess). Backup before: `drafts/backups/maker-levels-2026-12-11-before-gear-rework.json`.

**Later ideas (designer, not built):** touching gears that pass iron from one to the next, and walls that block power so iron has to be carried over. These would make their own kind of level (like Hungarian Rings or Twiddle), so try them in a mockup first.

## In the game (11 Dec, third pass: first build, replaced)

The designer asked to introduce spinning tiles at level 26 and add them to 26–31. Each level kept its board, walkers and answer; a spinning tile went on a tile of the answer fence that no character uses, and every level still has one answer and no guessing (31 keeps its one planned guess).

| Level | Spinning tiles | Taps |
|---|---|---|
| 26 Brain Teaser (introduces it) | one tile with **4 iron pieces** (a "C" with a gap) | 3 |
| 27 Busy Lab | **2 pieces with a gap** between them | 2 |
| 28 Patrol Panic | **corner** (2 pieces side by side) | 2 |
| 29 Robot Parade | **corner**, on a tile *outside* the fence | 3 |
| 30 Rush Hour (boss) | **two** tiles: a corner and a **single rod** | 2 + 3 |
| 31 Brainstein's Lair (bonus) | **two** tiles: 4 pieces and a corner | 3 + 2 |

- **How to play page** "Tap a spinning tile to turn it. Turn its iron until it joins your fence!" pops up when level 26 starts: a baby fenced in on five sides, the hand taps the cog twice and the iron closes the gap.
- **Level 26:** Dr. Brainstein says "My spinning tiles will turn your head!", the Hint button shows the spinning tile first, and the tips explain tapping and that a tap is a move.
- **Level Maker:** a "Spinning tile" tool (key 9). Click a tile on your answer fence: its sides on the answer become the iron. Click again for more taps (1–5); once more after 5 makes it a normal tile. It refuses tiles with a bolt, a character or a walker path, and two spinning tiles that touch.
- **Rules as built:** the iron is the answer's own sides around that tile, so the maker never asks for a shape. Bolts never count the iron. Hints tap the cog when its turn is known. Undo and Restart turn it back.
- Backup before: `drafts/backups/maker-levels-2026-12-11-before-spinning-tiles.json`.

## Other ideas, ranked

Already in `IDEAS.md` and **not** re-pitched: old fences, rocks, sleepy baby, chomper robot, scanner robot, long patrols, tile painting, baby families, colour fences, hunter robot, mystery crates, mirror levels, pylons. The generator tile was dropped.

| # | Idea | What it is | Changes the solve? | Teach without text? | Walkers |
|---|---|---|---|---|---|
| 1 | **Burrows (tunnels)** 🕳️↔🕳️ | Two matching holes. A walker that steps into one pops out of the other. | **Yes.** Both holes must be on the **same side** of the fence. That gives a long-range clue (the mirror image of mystery crates, which are always on opposite sides). | Easy: you watch the baby dive in and pop out. | Built for walking levels. |
| 2 | **Track switch** 🔀 | A fork on a walker's track with an arrow. Tap to flip it, which costs one move. | A little. You choose the walker's path; the fence logic is the same. | Easy: a train-track arrow. | Walking levels only. |
| 3 | **Ice patch** 🧊 | A walker on ice slides until something stops it. | Timing only. | Easy: the slide animation. | Walking levels only. |
| 4 | **Room sign** 🪧5 | A sign shows how many tiles fit inside the pen. | Yes, but it is a dry counting clue, like "row scanners" (marked "probably not"). | Medium. | Neutral. |
| 5 | **Pressure plate** 🔘 | A walker steps on a button and a gate fence piece appears somewhere. | Yes, but fences change behind the player's back. | Hard. | Confusing. |

**Recommendation (second pass):** use **spinning tiles** for 25–26. They give the iron fences a new trick, change the solve, are easy to teach, and stay apart from walkers. If you later want something new for the walking levels, **burrows** are the best fit. Don't add both now.
