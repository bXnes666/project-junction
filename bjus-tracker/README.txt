Project Junction logger (optional)
==================================
This is only for AUTOMATIC tracking of local CPU tournaments.
Manual mode (typing results in) needs none of this.

Easiest: in Project Junction, Options > Live from the game, switch on
"Logger installed in the game". It copies this file for you, and the same
switch removes it again and moves bjus-log.jsonl and bjus-roster.jsonl
out of the game folder (kept safe by the app, put back when you switch on).

By hand
1. Copy bjus_logger.lua into your game's  external/mods/  folder
   (create the mods folder if it is not there).
2. Start the game and play. After each fight the game writes a line to
   bjus-log.jsonl in the folder the game runs from.
   Once per launch it also writes bjus-roster.jsonl (the game's character names).
3. In Project Junction: Options > Live from the game. Point it at
   bjus-log.jsonl, then press Start watching.

Uninstall: delete bjus_logger.lua from external/mods/.
The logger only appends text lines to those two files. It changes nothing else.
