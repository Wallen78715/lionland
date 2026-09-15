// CAMPAIGN A — CLIENT TRANSITION / AUTHORITY COVERAGE CENSUS.
//
// DETECTION POWER != PATH COVERAGE. A perfect invariant is useless against a
// state the harness never reaches. This instrument names the client's meaningful
// identity/authority states, classifies the live client into one of them, and
// records which transitions a campaign ACTUALLY entered.
//
// IT CLAIMS NOTHING ABOUT EXHAUSTIVENESS. The declared set is the set we have
// chosen to care about; anything outside it classifies as UNCLASSIFIED and is
// reported as such rather than silently folded into a neighbour.
'use strict';

const STATES = [
  'NO_CHILD',            // opening screen, no identity, no session
  'STUDIO_CREATING',     // making a lion, identity not yet minted
  'CREATION_REFUSED',    // a name or detail was rejected; still no identity
  'PROFILE_SELECTED',    // a returning lion chosen, not yet entered
  'IN_WORLD_ACTIVE',     // identity and an ACTIVE session, coherent
  'IN_WORLD_BLOCKED',    // coherent, but the guardian has switched play off
  'SOCIAL_BLOCKED',      // coherent and playing, but communication is OFF
  'SESSION_ENDED',       // the session exists and is not ACTIVE
  'INCOHERENT_AUTHORITY',// identity and session disagree — must be unreachable
  'UNCLASSIFIED'
];

// The transitions worth watching. Each is a door between two states where
// authority changes hands; these are where isolation defects have lived.
const TRANSITIONS = [
  { id:'t_none_to_studio',      from:'NO_CHILD',         to:'STUDIO_CREATING',  why:'a family starts a lion' },
  { id:'t_studio_to_world',     from:'STUDIO_CREATING',  to:'IN_WORLD_ACTIVE',  why:'the lion is made and enters' },
  { id:'t_studio_refused',      from:'STUDIO_CREATING',  to:'CREATION_REFUSED', why:'a name was not allowed' },
  { id:'t_refused_to_world',    from:'CREATION_REFUSED', to:'IN_WORLD_ACTIVE',  why:'they tried again and it worked' },
  { id:'t_world_to_studio',     from:'IN_WORLD_ACTIVE',  to:'STUDIO_CREATING',  why:'FINDING 17 LIVED HERE: a new lion while one is live' },
  { id:'t_world_to_none',       from:'IN_WORLD_ACTIVE',  to:'NO_CHILD',         why:'switching explorers' },
  { id:'t_world_to_ended',      from:'IN_WORLD_ACTIVE',  to:'SESSION_ENDED',    why:'a guardian ends play' },
  { id:'t_world_to_blocked',    from:'IN_WORLD_ACTIVE',  to:'IN_WORLD_BLOCKED', why:'a guardian switches play off mid-play' },
  { id:'t_blocked_to_world',    from:'IN_WORLD_BLOCKED', to:'IN_WORLD_ACTIVE',  why:'and switches it back on' },
  { id:'t_world_to_social_off', from:'IN_WORLD_ACTIVE',  to:'SOCIAL_BLOCKED',   why:'communication turned off during play' },
  { id:'t_social_off_to_world', from:'SOCIAL_BLOCKED',   to:'IN_WORLD_ACTIVE',  why:'communication restored' },
  { id:'t_ended_to_none',       from:'SESSION_ENDED',    to:'NO_CHILD',         why:'leaving after play ended' },
  { id:'t_ended_to_studio',     from:'SESSION_ENDED',    to:'STUDIO_CREATING',  why:'a sibling starts after play ended' },
  { id:'t_none_to_profile',     from:'NO_CHILD',         to:'PROFILE_SELECTED', why:'a returning lion is chosen' },
  { id:'t_profile_to_world',    from:'PROFILE_SELECTED', to:'IN_WORLD_ACTIVE',  why:'the returning lion enters' }
];

// Classify the LIVE client from what is observable, never from what it intends.
function classify(app, store){
  const hasIdentity = !!(app.subject_id && app.player_id);
  const ses = app.session_id ? store.state.sessions[app.session_id] : null;
  if (app.session_id && (!ses || (hasIdentity && (ses.player_id !== app.player_id || ses.subject_id !== app.subject_id))))
    return 'INCOHERENT_AUTHORITY';
  if (app.session_id && !hasIdentity) return 'INCOHERENT_AUTHORITY';
  if (ses && hasIdentity){
    if (ses.state !== 'ACTIVE') return 'SESSION_ENDED';
    const pol = store.state.links[app.subject_id]?.policy ?? {};
    if (pol.play === false) return 'IN_WORLD_BLOCKED';
    if (pol.communication === 'OFF') return 'SOCIAL_BLOCKED';
    return 'IN_WORLD_ACTIVE';
  }
  if (app.screen === 'studio') return app.nameNote ? 'CREATION_REFUSED' : 'STUDIO_CREATING';
  if (app.screen === 'returning' && app.activeSubject) return 'PROFILE_SELECTED';
  if (app.screen === 'opening') return 'NO_CHILD';
  if (!hasIdentity && !app.session_id) return 'NO_CHILD';
  return 'UNCLASSIFIED';
}

// Watch a client and record where it has been.
function recorder(c){
  const seenStates = new Set();
  const seenTransitions = new Set();
  let last = classify(c.app, c.app.store);
  seenStates.add(last);
  return {
    note(){
      const now = classify(c.app, c.app.store);
      seenStates.add(now);
      if (now !== last){
        const t = TRANSITIONS.find(x => x.from === last && x.to === now);
        seenTransitions.add(t ? t.id : 'undeclared:'+last+'->'+now);
        last = now;
      }
      return now;
    },
    report(){
      const declared = TRANSITIONS.map(t => t.id);
      const visited = [...seenTransitions].filter(x => !x.startsWith('undeclared:'));
      return {
        states_declared:STATES.length, states_visited:[...seenStates].sort(),
        states_never_visited:STATES.filter(s => !seenStates.has(s)),
        transitions_declared:declared.length,
        transitions_visited:visited.sort(),
        transitions_never_visited:declared.filter(d => !visited.includes(d)),
        undeclared_transitions:[...seenTransitions].filter(x => x.startsWith('undeclared:')).sort(),
        coverage: visited.length + '/' + declared.length,
        exhaustive:false,
        note:'Declared transitions only. This is not a claim about the whole state space.'
      };
    }
  };
}
module.exports = { STATES, TRANSITIONS, classify, recorder };
