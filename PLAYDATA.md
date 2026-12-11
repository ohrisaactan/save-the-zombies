# Play data: seeing where players get stuck

The live game can send a short, anonymous record of every level try to **your own Google Sheet**. The page `Play_Results.html` turns those rows into a per-level summary.

## What is sent

Each try at a level sends one row when it ends, or when the player's phone hides the game:

- whether they **won, left** the level, or **closed** the game, and which try this was
- **time**, **moves**, **undos**, **restarts**, **hints**, **wrong fences** (and why they were wrong), **stars**
- the **longest pause** (thinking time) and the time to the first move
- the kind of **device** (phone, tablet or computer, and iOS, Android, Windows or Mac)
- whether **sound** and **music** are switched on
- a **random player code** made in that browser (like `n59bn4jpny`), so you can tell when the same player comes back
- a **tester nickname**, only if they opened a tester link (see below); players on itch.io get the tester name **itch.io** instead
- the list of taps, so a try can be replayed in detail later

Game **errors** (bugs) are sent too, up to five per visit.

Nothing personal is sent: no names, emails or locations, and nothing that follows players to other sites. Players can switch it off under **Settings → Share play data**. Nothing is sent while you play on your own computer through the local server (that goes to `playtests/` as before), in developer mode, or from the Level Maker's "Play it".

## One-time set-up (about 10 minutes)

You do this in your own Google account. Claude can't do it for you, because Google asks you to approve the script.

1. Go to **sheets.google.com** and create a blank spreadsheet. Name it something like *Baby Zombies play data*.
2. In the spreadsheet menu, choose **Extensions → Apps Script**. A code editor opens in a new tab.
3. Delete everything in the editor. Open `playtests/google-sheet-script.gs` from this project folder (it already contains your secret key), copy all of it, and paste it into the editor. Click the **save** icon.
4. Click **Deploy → New deployment**. Click the gear icon next to "Select type" and choose **Web app**. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone

   Click **Deploy**. Google asks you to **Authorize access**: choose your account. If it says "Google hasn't verified this app", click **Advanced → Go to (project name)**. That's normal for your own script. Then click **Allow**.
5. Copy the **Web app URL** (it ends in `/exec`) and send it to Claude. Claude runs `node tools/sheetsetup.js <that URL>`, which puts the address into the game and writes your private results link to `playtests/results-link.txt`.
6. Publish the game. Play data starts arriving from the live site.

If you ever change the script, use **Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy**, so the web address stays the same.

## Tester links

Give each playtester their own link with a nickname at the end:

- `https://ohrisaactan.github.io/save-the-zombies/?t=friend1`
- `https://ohrisaactan.github.io/save-the-zombies/?t=sam`

The game remembers the nickname on that phone, so it only needs to be opened from the link once. Nicknames can use letters, numbers, `-` and `_`. Pick nicknames rather than real full names.

## Reading the results

Open `Play_Results.html` (from this folder, or on the live site at `…/save-the-zombies/Play_Results.html`). Paste your results link from `playtests/results-link.txt` once, and that browser remembers it. You'll see:

- **Overview:** players, how many came back on another day, tries, finished levels and errors.
- **Levels table:** how many players reached each level, what share finished it, how many stopped there for good, the typical time, moves and longest think, how many needed a hint, wrong fences and stars. Levels where fewer than 70% finished or more than 40% needed a hint get a **⚠ look at this** label. Hover over a row to see the most common wrong fence.
- **Devices and switches**, and the latest **game errors**.

Use **Players** to look at one tester, only itch.io players, or only the anonymous public on the GitHub link, and **From** to ignore older data after you change a level.

You can also open the Google Sheet itself to see every row.

## Keep the results link private

The results link contains your secret key. Anyone with it can read the play data, which is anonymous, but keep it to yourself anyway. The web address the game sends to is public (it's inside the game), so in theory someone could send junk rows. If that ever happens, make a new key (delete `playtests/google-sheet-script.gs`, run `node tools/sheetsetup.js`, paste the new script and deploy a new version).

## For developers

- Sending lives in `Rec` in `src/game.js` (`SHEET_URL`, `send`). The receiving script is `tools/google-sheet-script.gs`.
- `node tools/fakesheet.js` tests the sheet script with a pretend Google Sheet.
- `tools/serve.js` serves a pretend sheet at `/mock-sheet` (read key `test`). To try the whole chain, open `http://test.localhost:<port>/?t=me`, set `localStorage['stz:sheetUrl'] = '"http://test.localhost:<port>/mock-sheet"'`, reload and play, then open `Play_Results.html` with the link `http://test.localhost:<port>/mock-sheet?key=test`.
