// §010 — Captain Interaction Contract. Governed, scripted; architecture ready for
// future governed AI. Live AI provider: BLOCKED_EXTERNAL. AI output would NOT be canon (§073).
'use strict';
const crypto = require('node:crypto');
const CAPABILITIES = ['GREETING','GUIDANCE','MISSION_BRIEF','ENCOURAGEMENT','SAFETY_COMPANION'];
const SCRIPTS = {
  GREETING: { EARLY:'Hello, little lion! I am Captain Commander. Welcome to Lion Land!', MIDDLE:'Welcome, brave lion! I am Captain Commander — ready to explore Lion Land?', OLDER:'Welcome to Lion Land! I am Captain Commander. Big adventures are waiting for you.' },
  GUIDANCE: { EARLY:'Let us go to Captain Square and see what we can do!', MIDDLE:'Captain Square is our home base. From there you can pick an adventure!', OLDER:'Head to Captain Square — the world map shows everything that is open today.' },
  MISSION_BRIEF: { EARLY:'Can you help me count the stars on Math Mountain?', MIDDLE:'Math Mountain has a star puzzle waiting. Ready for your first mission?', OLDER:'First mission: the Star Bridge on Math Mountain. Solve it and earn your explorer badge.' },
  ENCOURAGEMENT: { EARLY:'You did it! I am so proud of you!', MIDDLE:'Fantastic work! You are a real Lion Land explorer now!', OLDER:'Excellent! That badge is well earned. More adventures await.' },
  SAFETY_COMPANION: { EARLY:'If anything feels wrong, press the paw button and I will help.', MIDDLE:'Remember: the paw button is always there if you need help.', OLDER:'The paw button gets you help any time — blocking, reporting, or a grown-up.' }
};
function interact(store, session_id, capability) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  if (!CAPABILITIES.includes(capability)) throw new Error('UNKNOWN_CAPABILITY');
  const band = store.state.subjects[ses.subject_id].band;
  const text = SCRIPTS[capability][band === 'UNKNOWN' ? 'EARLY' : band]; // conservative for UNKNOWN
  const interaction = {
    interaction_id: `cap_${crypto.randomUUID()}`, context: { zone: ses.zone_id ?? null },
    capability, authority: 'SCRIPTED_CATALOG', input_provenance: 'SYSTEM',
    policy_result: 'ALLOWED', response_type: 'TEXT', safety_state: 'NORMAL', version: 1
  };
  store.emit('CAPTAIN_INTERACTION', session_id, 'captain', { interaction_id: interaction.interaction_id, capability }); // minimized evidence
  return { ...interaction, text };
}
module.exports = { interact, CAPABILITIES };
