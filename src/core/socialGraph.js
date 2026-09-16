// §020 — governed social graph. Same space ≠ friends. Parent approval enforced.
'use strict';
const STATES = ['NONE','REQUEST_PENDING','APPROVED','BLOCKED','RESTRICTED','REVOKED'];
const key = (a,b) => [a,b].sort().join('|');

function relationship(store, a, b) { return store.state.social[key(a,b)]?.state ?? 'NONE'; }
function requestFriend(store, from_player, to_player) {
  if (from_player === to_player) throw new Error('SELF_FRIEND_FORBIDDEN');
  // FINDING 27 — if the receiver's guardian forbids friends, no request stands.
  const rcv = store.state.players?.[to_player];
  const rule = rcv ? (store.state.links?.[rcv.subject_id]?.policy?.friends ?? 'PARENT_APPROVAL') : 'PARENT_APPROVAL';
  if (rule !== 'PARENT_APPROVAL' && rule !== 'OPEN') throw new Error('FRIENDS_NOT_PERMITTED');
  const k = key(from_player,to_player);
  const cur = store.state.social[k]?.state ?? 'NONE';
  if (cur === 'BLOCKED') throw new Error('BLOCKED_RELATIONSHIP');
  if (cur !== 'NONE') return cur; // idempotent-ish: no duplicate pending states (§057)
  store.emit('SOCIAL_EVENT', k, from_player, { pair_key:k, state:'REQUEST_PENDING', requested_by: from_player });
  return 'REQUEST_PENDING';
}
// Approval authority depends on the RECEIVER's parent policy (§007).
function approveFriend(store, approving_actor, receiver_player, requester_player) {
  const k = key(receiver_player, requester_player);
  if ((store.state.social[k]?.state ?? 'NONE') !== 'REQUEST_PENDING') throw new Error('NO_PENDING_REQUEST');
  const receiver = store.state.players[receiver_player];
  const link = store.state.links[receiver.subject_id];
  // FINDING 27 — this handled only PARENT_APPROVAL, so 'NONE' fell through to a
  // branch that let the CHILD approve. A guardian tightening the control made it
  // looser. Every declared value now maps, and anything unrecognised is NONE:
  // an unknown safety setting must narrow authority, never widen it.
  const rule = link?.policy?.friends ?? 'PARENT_APPROVAL';
  if (rule === 'NONE') throw new Error('FRIENDS_NOT_PERMITTED');
  if (rule === 'PARENT_APPROVAL') {
    if (approving_actor !== link.parent_id) throw new Error('UNAUTHORIZED: parent approval required'); // §051
  } else if (rule === 'OPEN') {
    if (approving_actor !== receiver.subject_id && approving_actor !== link?.parent_id) {
      throw new Error('UNAUTHORIZED');
    }
  } else {
    throw new Error('FRIENDS_NOT_PERMITTED'); // unrecognised value fails closed
  }
  store.emit('SOCIAL_EVENT', k, approving_actor, { pair_key:k, state:'APPROVED' });
  return 'APPROVED';
}
function block(store, actor_player, other_player) {
  const k = key(actor_player, other_player);
  store.emit('SOCIAL_EVENT', k, actor_player, { pair_key:k, state:'BLOCKED', blocked_by: actor_player });
  return 'BLOCKED';
}
function revoke(store, actor_player, other_player){ // an approved friendship can end; deterministic precedence: block > revoke > approve
  if (relationship(store, actor_player, other_player) !== 'APPROVED') throw new Error('NOTHING_TO_REVOKE');
  store.emit('SOCIAL_EVENT', key(actor_player, other_player), actor_player, { pair_key:key(actor_player, other_player), state:'REVOKED' });
  return { state:'REVOKED' };
}
module.exports = { STATES, relationship, requestFriend, approveFriend, block, revoke };
