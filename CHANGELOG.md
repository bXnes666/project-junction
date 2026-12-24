# Changelog

## 0.1.2
- One Start watching button does it all: the first press installs the logger and loads headshots, then watches. Stop watching pauses AND removes the logger and puts its log files away, so the game is ready for online play; Start watching brings it all back. The logger (now version 3) goes quiet by itself if it is removed while the game is open. The setup guide now starts by asking Manual or Automatic.
- Logger toggle: install or remove the logger in the game from Options (and the setup guide). Switching off also moves the log and roster files out of the game folder into the app's own storage; switching on puts them back. History is never lost.
- The logger now creates the empty log when the game starts, so Start watching works before the first fight.
- Friendlier wording when no fights are logged yet.

## 0.1.1
- The logger (`bjus-tracker/bjus_logger.lua`) is now included in the repo and the download zip.
- A Browse button next to the log file and chars folder boxes (setup guide and Options), so nobody has to type a path.
- README corrected for automatic mode.

## 0.1.0
- First public release as Project Junction.
- Standalone Windows program with the same page as the Claude artifact.
- Options and Save & load tabs, theme switcher with custom themes, more fonts.
- Standings "at a glance" tiles, affiliations lists, profile cleanup, move list dialog.
- Bulk AI profile import, whole-roster view, backups folder.
- Rename tool can merge a stray name into a real roster entry.
- Headshots fill in automatically when the chars folder loads.
