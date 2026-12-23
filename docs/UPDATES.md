# How updates work (for the maintainer)

There are two kinds of update, and they are independent.

## 1. Program updates (a new version)
1. Put your repo name in `package.json`: `"junction": { "repo": "yourname/project-junction" }`.
2. Make a release with a tag like `v0.2.0`. The release workflow builds the locked Windows program, sets its version from the tag, and attaches `ProjectJunction-win32-x64.zip` and `app.asar`.
3. Every installed copy checks `releases/latest` at startup. If the tag is newer, it shows **Update now**. The program downloads `app.asar`, checks its size and SHA-256 (GitHub supplies the digest), backs up your data, then quits and a small script swaps the file and starts the program again.

Notes
- Only the locked release build updates itself. The author build never replaces itself, so your editable copy is safe.
- Downloads are accepted only from github.com addresses.
- The program has to be in a folder the user can write to.
- An update that changes the program itself (a new feature) needs this kind. A new fighter does not.

## 2. Content packs (new fighters and profiles, no new version)
Every program fetches `content/junction-content.json` from the repo's `main` branch at startup (and caches it, so it still works offline). It carries profiles and any new fighters.

To add a fighter:
1. Open the author build. Write the new profile (or fix an old one) as usual. If the fighter is new to the roster, link the chars folder once so the fighter is picked up.
2. **Options → Updates → Export content pack.** Save `junction-content.json`.
3. Upload it to the repo as `content/junction-content.json` (replace the old file) and commit to `main`.
4. Everyone's program shows "New content: ..." the next time it starts, with no download of a new version.

Headshots are not part of the pack on purpose. They are the game's own art, so the program reads them from each user's own chars folder (it fills in every missing headshot when the folder is linked).

## Folding the pack into the program
At each release you can bake the same profiles into the program itself so a fresh install has them with no network: save a file from **Save & load** in the author build and run `python3 tools/bake.py save.json src/tracker.html`.
