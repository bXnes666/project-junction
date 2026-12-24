# Project Junction

**A title tracker and fighter encyclopedia for CPU-vs-CPU tournaments in Beyond Jump Ultimate Stars (MUGEN / Ikemen GO).**

Run a winner-stays tournament and Project Junction keeps the record: who the champion is, how long each reign lasted, who defended, who upset whom, and how every fighter stacks up. It ships with a profile for every character in the roster, and it can turn itself into a clean overlay for your stream.

> Unofficial fan tool. It is not affiliated with or endorsed by the makers of Beyond Jump Ultimate Stars, MUGEN or Ikemen GO. No game files are included.

## Screenshots
| | |
|---|---|
| ![Fight](docs/screenshots/fight.png) | ![Standings](docs/screenshots/standings.png) |
| ![Profile](docs/screenshots/profile.png) | ![Stream view](docs/screenshots/stream.png) |

---

## Two ways to use it

You choose how much to set up. Both give you the same tracker.

### 1. Manual: nothing to install in the game
Open Project Junction, type who is fighting, press who won. That is the whole thing.

- No logger, no mod, no Lua, no file added to the game folder, nothing changed in the game at all.
- Because your game stays completely untouched, this is the way to use it if you play online or on a server with rules about mods.
- Everything below still works: champion, reigns, defenses, history, standings, profiles, themes, backups and the stream view.
- Headshots are the one thing that needs a little extra in this mode. Without the game's chars folder, fighters show a letter tile. You can pick art for any fighter yourself (**Options → Headshots**), or point the tracker at your chars folder (read-only, **Options → Live from the game**) and it fills in every headshot for you.

### 2. Automatic: the tracker records fights for you
For local CPU tournaments. A small logger in the game writes a line after each fight, and Project Junction reads it and records the result as it happens.

- On the **Fight** screen, press **Start watching**. That is the only button you need. The first time, it asks you to choose your game folder (the one with the game and its `chars` folder). Then it copies the logger into the game's `external/mods/` folder, loads your headshots and starts watching. The setup guide offers the same thing the first time you open the program.
- If the game was already open, restart it once. Then play: fights fill in by themselves. (The game creates `bjus-log.jsonl` when it starts.)
- **Stop watching** pauses the tracker and also removes the logger. The logger file is deleted, and the two files it writes (`bjus-log.jsonl` and `bjus-roster.jsonl`) are moved out of the game folder into Project Junction's own storage, so the game folder is back to how it was and ready for online play. Your fight history is kept safe, and **Start watching** puts everything back. If the game happens to be open when you press Stop, the logger already loaded in it goes quiet by itself and won't recreate any files; restart the game before going online to be safe.
- Closing Project Junction while it is watching leaves the logger installed. Before playing online, open the program and press Stop watching.
- Fights played while you were stopped (with the logger off) are not recorded, so type those in or add them later.
- Prefer to do it by hand? Copy `bjus-tracker/bjus_logger.lua` (it is in the download zip and in this repo) into `external/mods/`. The same on/off switch is also in **Options → Live from the game**.

---

## Getting started

1. Download `ProjectJunction-win32-x64.zip` from the [Releases](../../releases) page and unzip it anywhere.
2. Run `ProjectJunction.exe`. A short setup guide opens the first time. You can skip every step and do it later (**Options → Run the setup guide again**).
3. On the **Fight** tab, type the two fighters. The winner becomes champion and stays on.
4. Press **Fighter 1 wins** or **Fighter 2 wins**. The winner stays on as champion; a challenger who wins takes the belt.

Windows may show a "Windows protected your PC" (SmartScreen) message the first time, because the program is not code-signed. Choose **More info → Run anyway**.

### Updating
The program checks GitHub when it starts. If there is a newer version a banner appears at the top: press **Update now** and it downloads the update, saves a backup, restarts and carries on with all your fights and settings. You can switch the automatic check off, or check by hand, in **Options → Updates**. The program must sit in a folder you own (not `Program Files`) so it can replace itself.

New fighters and profiles arrive separately and sooner, as a small content pack, with no program update at all (see [docs/UPDATES.md](docs/UPDATES.md)).

Prefer to do it by hand? Each release also includes `app.asar`: close the program, replace `resources\app.asar` with it, and start it again.

---

## What it does

**Fight** The current champion against the next challenger, with an optional versus intro and a champion splash on title changes. Pick or type names; the tracker knows the whole roster.

**Standings** Champion and tournament tiles at a glance, with win percentage, streaks and round records for every fighter. Click a tile for the deeper stats.

**Fighters** The whole roster, searchable, whether or not a fighter has fought yet. Open anyone for their profile: nickname, franchise, affiliations, alignment, abilities and a written bio, plus their special-move list when the chars folder is linked.

**History** Every fight in order, with reigns and title defenses. Add fights by text, or fix a misspelled name, from **Options**.

**Save & load** Save everything to a file, load it back, and keep automatic backups. Backups are also written as files to a `backups` folder next to the program (the newest 30 are kept).

**Options** The versus intro and splash, headshots, the live game connection, character names, themes, language, and the setup guide.

### Stream view for OBS
Turns the tracker window into a compact champion card for your stream.

1. Press **Stream view for OBS** on the Fight tab.
2. In OBS add a **Window Capture** of the tracker and turn on **Client Area**.
3. Tick **Green background (for OBS Chroma Key)** if you want to key the background out, then add a Chroma Key filter.
4. Press **Esc** to go back to the normal view.

Turn the versus intro off first so it doesn't cover the card.

### Themes and languages
Seven built-in themes, plus your own: pick colors and fonts, or use the Advanced creator for radius, borders, shadow, text size and background patterns. Share a theme as a short code and import other people's. The interface is available in English, Español and Português (Brasil).

---

## FAQ

**Do I need the logger or any mod?**
No. The logger only exists to save you typing. Manual mode needs no files in the game folder.

**Will it affect online play?**
Manual mode changes nothing in the game, so there is nothing to detect or conflict. If you use the optional logger, switch it off before you play online (**Options → Live from the game**) and check the rules of the server you play on.

**Does it change or read my game?**
It never edits the game on its own. The one exception is the optional logger toggle: when you switch it on it copies a single file, `bjus_logger.lua`, into the game's `external/mods/` folder, and when you switch it off it removes that same file and moves the log and roster files it wrote out of the game folder into its own storage (switching on moves them back). It will not touch any other file. Otherwise the only things it reads, and only if you point it at them, are the logger's log file and the chars folder, both read-only. Everything it saves goes to its own storage and its own `backups` folder.

**My fighter has no headshot.**
Link the chars folder (**Options → Live from the game**) and they fill in automatically, or choose art for that fighter by hand in **Options → Headshots**.

**I typed a name wrong.**
**Options → Add fights by text or fix a name.** Enter the wrong name and the correct one; every fight is updated.

**Can I edit the built-in profiles?**
The release build has them locked so everyone sees the same lore. If you build your own copy (`npm run pack:author`) they stay editable.

---

## Build from source
```
npm ci
npm start           # run it
npm run pack:win    # the shared release (profiles locked)
npm run pack:author # the author build (profiles editable)
```
Needs Node 20 or newer. The whole app is one page, `src/tracker.html`, which `tools/build.js` copies into the program with the fonts bundled.

### Profiles
The character profiles are built into `src/tracker.html`. Write them in the author build, save a file from **Save & load**, then run `python3 tools/bake.py that-save.json src/tracker.html` to rebuild the built-in set. The release build hides every profile editing control.

## Contributing
Issues and pull requests are welcome. Please do not commit game files, sprites or personal save data.

## License
MIT. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md). Logo and brand files are in `brand/`.
