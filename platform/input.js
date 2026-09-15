// LL-CONSOLE-001 §5/§6 — CONSOLE INPUT SYSTEM. Devices produce raw signals;
// the game core only ever sees CANONICAL ACTIONS. A controller cannot express
// anything a keyboard cannot, so no input path is privileged — and no input
// path carries authority: an action is a REQUEST, resolved by the engine.
'use strict';
const ACTIONS = ['CONFIRM','CANCEL','MOVE','CAMERA','MENU','MAP','HELP','NEXT_FOCUS','PREV_FOCUS','EMOTE_WHEEL','PAUSE'];
const DEVICES = ['controller','keyboard','touch'];
const DEADZONE = 0.25;              // §49 analog drift
const REPEAT_GUARD_MS = 180;        // §49 rapid repeated confirm
const MAP = {
  controller:{ a:'CONFIRM', b:'CANCEL', x:'MAP', y:'HELP', start:'PAUSE', select:'MENU',
               left_stick:'MOVE', right_stick:'CAMERA', rb:'NEXT_FOCUS', lb:'PREV_FOCUS', dpad_up:'EMOTE_WHEEL' },
  keyboard:{ Enter:'CONFIRM', ' ':'CONFIRM', Escape:'CANCEL', m:'MAP', h:'HELP', p:'PAUSE',
             Tab:'NEXT_FOCUS', ArrowUp:'MOVE', ArrowDown:'MOVE', ArrowLeft:'MOVE', ArrowRight:'MOVE', e:'EMOTE_WHEEL' },
  touch:{ tap:'CONFIRM', back:'CANCEL', swipe:'MOVE', long_press:'HELP' }
};
function createInput(){
  return { device:null, connected:false, last:{}, focusIndex:0, focusRing:[], pausedByDisconnect:false };
}
function connect(state, device){
  if (!DEVICES.includes(device)) throw new Error('UNKNOWN_DEVICE');
  return { ...state, device, connected:true, pausedByDisconnect:false, last:{} };
}
function disconnect(state){ // §11: losing a controller pauses; it never acts for you
  return { ...state, connected:false, pausedByDisconnect:true };
}
// Raw signal -> canonical action, or null. Returns the NEW state alongside, so
// duplicate-press suppression is explicit rather than hidden in a timer.
function resolve(state, signal, now = Date.now()){
  if (!state.connected) return { state, action:null, reason:'INPUT_DISCONNECTED' };
  if (signal.kind === 'axis'){
    const mag = Math.hypot(signal.x ?? 0, signal.y ?? 0);
    if (mag < DEADZONE) return { state, action:null, reason:'DEADZONE' }; // drift is not intent
    const action = MAP[state.device]?.[signal.id];
    return { state, action: action ?? null, vector:{ x:signal.x, y:signal.y }, reason: action ? null : 'UNMAPPED' };
  }
  const action = MAP[state.device]?.[signal.id];
  if (!action) return { state, action:null, reason:'UNMAPPED' };
  const prev = state.last[action] ?? 0;
  if (now - prev < REPEAT_GUARD_MS) return { state, action:null, reason:'REPEAT_SUPPRESSED' }; // §49 no double-fire
  return { state:{ ...state, last:{ ...state.last, [action]:now } }, action };
}
// §6 focus model: every screen is a ring of focusable items, keyboard/controller
// identical, never dependent on a pointer.
function setFocusRing(state, ids){ return { ...state, focusRing:[...ids], focusIndex:0 }; }
function moveFocus(state, dir){
  if (state.focusRing.length === 0) return { ...state, focusIndex:0 };
  const n = state.focusRing.length;
  return { ...state, focusIndex: ((state.focusIndex + (dir==='PREV'?-1:1)) % n + n) % n };
}
function focused(state){ return state.focusRing[state.focusIndex] ?? null; }
module.exports = { ACTIONS, DEVICES, MAP, DEADZONE, REPEAT_GUARD_MS, createInput, connect, disconnect, resolve, setFocusRing, moveFocus, focused };
