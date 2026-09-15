// LL-F-002H §2/§7 — WORLD TIME + WEATHER. A shared, deterministic, inspectable
// world rhythm derived purely from the clock. Nothing is stored; nothing is
// gated: no content, zone, mission, adventure or reward ever depends on phase
// or weather (§ mutation-tested). Cosmetic truth only.
'use strict';
const CYCLE_MS = 24 * 60 * 1000;          // one world day = 24 real minutes (demo rhythm, documented)
const PHASES = ['MORNING','DAY','EVENING','NIGHT'];
function phase(now = Date.now()){
  const p = ((now % CYCLE_MS) + CYCLE_MS) % CYCLE_MS / CYCLE_MS;
  if (p < 0.20) return 'MORNING';
  if (p < 0.55) return 'DAY';
  if (p < 0.75) return 'EVENING';
  return 'NIGHT';
}
const WEATHERS = ['CLEAR','BREEZY','MISTY'];
function weather(now = Date.now()){       // rotates per world-day, deterministic, cosmetic
  const day = Math.floor(now / CYCLE_MS);
  return WEATHERS[((day % 3) + 3) % 3];
}
function worldClock(now = Date.now()){ return { phase: phase(now), weather: weather(now), cycle_ms: CYCLE_MS }; }
module.exports = { phase, weather, worldClock, PHASES, WEATHERS, CYCLE_MS };
