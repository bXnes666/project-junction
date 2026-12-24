-- BJUS Title Tracker logger v1 -- Project: Junction
-- bjus_logger version 3
-- Writes bjus-log.jsonl (in the folder Ikemen GO runs from). One JSON object per line:
--   fight_start {p1,p2}
--   round_end   {round,winnerSide,winner,p1,p2}     winnerSide 1/2, or 0 for a draw
--   fight_end   {p1,p2,winnerSide,winner,loser,rounds,p1Rounds,p2Rounds}
--   roster      {char,name,displayname,def}   (in bjus-roster.jsonl, rewritten once per launch: the game's names for every character)
-- "rounds" is a string from the WINNER's view: w = winner took the round, l = loser took it, d = draw.
local LOG = 'bjus-log.jsonl'
-- Create the (empty) log as soon as the game starts, so the tracker can find it before the first fight.
do local f0 = io.open(LOG, 'a'); if f0 then f0:close() end end

-- Off switch: Project Junction removes this file to turn logging off. A copy already loaded in a running game then
-- goes quiet by itself (it never writes or re-creates the log files once its own file is gone).
local SELF = nil
do
	local ok, src = pcall(function() return debug.getinfo(1, 'S').source end)
	if ok and type(src) == 'string' and src:sub(1, 1) == '@' then SELF = src:sub(2) end
end
local function alive()
	if not SELF then return true end
	local f = io.open(SELF, 'r')
	if f then f:close() return true end
	return false
end
if not alive() then SELF = nil end -- cannot see our own file from here: never switch ourselves off
local names = {'?','?'}
local lastRS, lastState = false, -1
local results = {}      -- per-round winner side for the fight in progress
local ended = false

local function esc(s) return (tostring(s):gsub('[%c"\\]', function(c) return string.format('\\u%04x', c:byte()) end)) end
local function val(v)
	if type(v) == 'number' or type(v) == 'boolean' then return tostring(v) end
	return '"' .. esc(v) .. '"'
end
local function write(t, order)
	if not alive() then return end
	local parts = {}
	for _, k in ipairs(order) do parts[#parts+1] = '"' .. k .. '":' .. val(t[k]) end
	local f = io.open(LOG, 'a')
	if not f then return end
	f:write('{', table.concat(parts, ','), '}\n')
	f:close()
end

local function grabNames()
	local old = id()
	for s = 1, 2 do
		if player(s) then names[s] = name() end
	end
	playerId(old)
end

local function finishFight()
	local p1, p2 = 0, 0
	for _, w in ipairs(results) do
		if w == 1 then p1 = p1 + 1 elseif w == 2 then p2 = p2 + 1 end
	end
	local ws = getWinnerTeam()
	if ws ~= 1 and ws ~= 2 then ws = (p1 > p2) and 1 or ((p2 > p1) and 2 or 0) end
	local r = {}
	for i, w in ipairs(results) do
		r[i] = (w == 0) and 'd' or ((w == ws) and 'w' or 'l')
	end
	write({ev = 'fight_end', p1 = names[1], p2 = names[2], winnerSide = ws,
		winner = names[ws] or '?', loser = names[3 - ws] or '?',
		rounds = table.concat(r), p1Rounds = p1, p2Rounds = p2},
		{'ev','p1','p2','winnerSide','winner','loser','rounds','p1Rounds','p2Rounds'})
	ended = true
end


-- One-off roster dump: the game's own names for every character, so the tracker can use them everywhere.
local rosterDone = false
local function dumpRoster()
	if rosterDone then return end
	if not alive() then return end
	if type(main) ~= 'table' or type(main.t_selChars) ~= 'table' or #main.t_selChars == 0 then return end
	rosterDone = true
	local f = io.open('bjus-roster.jsonl', 'w')
	if not f then return end
	for _, c in ipairs(main.t_selChars) do
		if type(c) == 'table' and type(c.char) == 'string' and c.char ~= ''
			and c.char:lower() ~= 'randomselect' and c.char:lower() ~= 'skipslot' and ((type(c.name) == 'string' and c.name ~= '') or (type(c.displayname) == 'string' and c.displayname ~= '')) then
			local nm = (type(c.name) == 'string' and c.name ~= '') and c.name or c.displayname
			f:write('{"ev":"roster","char":"', esc(c.char), '","name":"', esc(nm), '","displayname":"',
				esc(type(c.displayname) == 'string' and c.displayname or nm), '","def":"', esc(type(c.def) == 'string' and c.def or ''), '"}\n')
		end
	end
	f:close()
end
hook.add('loop', 'bjusLogger', function()
	pcall(dumpRoster)
	local rs = roundStart()
	if rs and not lastRS then
		grabNames()
		if roundNo() == 1 then
			results, ended = {}, false
			write({ev = 'fight_start', p1 = names[1], p2 = names[2]}, {'ev','p1','p2'})
		end
	end
	lastRS = rs
	local st = roundState()
	if st == 3 and lastState ~= 3 and not ended then
		local w = getWinnerTeam()
		if w ~= 1 and w ~= 2 then w = 0 end
		results[#results + 1] = w
		write({ev = 'round_end', round = roundNo(), winnerSide = w, winner = names[w] or 'draw',
			p1 = names[1], p2 = names[2]}, {'ev','round','winnerSide','winner','p1','p2'})
		if matchOver() then finishFight() end
	end
	lastState = st
end)
