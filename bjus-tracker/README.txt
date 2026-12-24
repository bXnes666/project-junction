Project Junction logger (optional)
==================================
This is only for AUTOMATIC tracking of local CPU tournaments.
Manual mode (typing results in) needs none of this.

Install
1. Copy bjus_logger.lua into your game's  external/mods/  folder
   (create the mods folder if it is not there).
2. Start the game and play. After each fight the game writes a line to
   bjus-log.jsonl in the folder the game runs from.
   Once per launch it also writes bjus-roster.jsonl (the game's character names).
3. In Project Junction: Options > Live from the game. Point it at
   bjus-log.jsonl, then press Start watching.

Uninstall: delete bjus_logger.lua from external/mods/.
The logger only appends text lines to those two files. It changes nothing else.
