// F-010 / LL-COUCH-001 — LOCAL COUCH CO-OP. Two children, one television, one
// controller each. The whole point of this file is that SHARING A SCREEN MUST
// NOT SHARE AUTHORITY: each seat holds its own governed child, its own world
// session and its own parent policy, and an input from one controller can never
// act for the other child. Mechanics: CREATIVE_PROPOSAL (F-010).
'use strict';
const MAX_SEATS = 2;                  // a sofa, not a server
const SEAT_ROLES = ['PLAYER','SPECTATOR','EMPTY'];
const input = require('./input');

function createCouch(){ return { seats: [seat(0), seat(1)], version:1 }; }
function seat(index){ return { index, role:'EMPTY', device_id:null, subject_id:null, player_id:null,
  session_id:null, input: input.createInput() }; }

// A controller claims a seat. A device can hold exactly one seat, and a seat
// exactly one device — so "which child is this input from?" always has one answer.
function claimSeat(couch, { device_id, device = 'controller' }){
  if (!device_id) throw new Error('UNKNOWN_DEVICE_ID');
  if (couch.seats.some(s=>s.device_id === device_id)) throw new Error('DEVICE_ALREADY_SEATED');
  const free = couch.seats.find(s=>s.role === 'EMPTY');
  if (!free) throw new Error('COUCH_FULL');
  const seats = couch.seats.map(s => s.index === free.index
    ? { ...s, role:'SPECTATOR', device_id, input: input.connect(input.createInput(), device) } : s);
  return { couch:{ ...couch, seats }, seat_index:free.index,
    note:'Seated as a spectator. A grown-up chooses which lion plays here.' };
}
// Only a linked guardian may put a child in a seat — the console user is not a
// parent, and picking a profile on a TV is not authorization.
function seatChild(couch, store, { seat_index, actor_parent_id, subject_id, session_id, player_id }){
  const s = couch.seats[seat_index];
  if (!s) throw new Error('UNKNOWN_SEAT');
  if (s.role === 'EMPTY') throw new Error('NO_CONTROLLER_IN_SEAT');
  const link = store.state.links[subject_id];
  if (!link || link.parent_id !== actor_parent_id) throw new Error('UNAUTHORIZED: not the linked guardian');
  if (couch.seats.some(x => x.subject_id === subject_id && x.index !== seat_index))
    throw new Error('CHILD_ALREADY_SEATED'); // one lion cannot be driven from two chairs
  const seats = couch.seats.map(x => x.index === seat_index
    ? { ...x, role:'PLAYER', subject_id, session_id, player_id } : x);
  return { ...couch, seats };
}
function leaveSeat(couch, seat_index){
  const s = couch.seats[seat_index]; if (!s) throw new Error('UNKNOWN_SEAT');
  const seats = couch.seats.map(x => x.index === seat_index ? seat(seat_index) : x);
  return { ...couch, seats };
}
function seatOfDevice(couch, device_id){ return couch.seats.find(s=>s.device_id === device_id) ?? null; }

// THE LAW OF THE COUCH. Every input arrives with the device that produced it,
// and the seat decides whose session it may touch. There is no code path that
// accepts an action without resolving the device to a seat first.
function routeInput(couch, { device_id, signal }, now = Date.now()){
  const s = seatOfDevice(couch, device_id);
  if (!s) return { couch, accepted:false, reason:'UNSEATED_DEVICE' };
  if (s.role !== 'PLAYER') return { couch, accepted:false, reason:'SPECTATOR_CANNOT_ACT',
    child_line:'You are watching this one! Ask a grown-up to pick your lion.' };
  const r = input.resolve(s.input, signal, now);
  const seats = couch.seats.map(x => x.index === s.index ? { ...x, input:r.state } : x);
  if (!r.action) return { couch:{ ...couch, seats }, accepted:false, reason:r.reason };
  return { couch:{ ...couch, seats }, accepted:true, action:r.action, vector:r.vector,
    session_id:s.session_id, player_id:s.player_id, subject_id:s.subject_id, seat_index:s.index };
}
// A seat may only ever be handed the session it holds. Callers pass the routed
// result, so a mistyped session id cannot slip through from the other chair.
function assertSeatOwns(couch, seat_index, session_id){
  const s = couch.seats[seat_index];
  if (!s || s.session_id !== session_id) throw new Error('WRONG_SEAT_FOR_SESSION');
  return true;
}
// Spectating is a real, kind state: you can watch your sibling play without
// being able to touch their world.
function view(couch){
  return couch.seats.map(s=>({ index:s.index, role:s.role, has_controller: !!s.device_id,
    playing: s.role === 'PLAYER', can_act: s.role === 'PLAYER' && s.input.connected }));
}
module.exports = { MAX_SEATS, SEAT_ROLES, createCouch, claimSeat, seatChild, leaveSeat,
  seatOfDevice, routeInput, assertSeatOwns, view };
