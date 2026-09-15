// LL-F-002A INTERACTION ENGINE — one governed flow for every world object:
// intent → target → context → capability → authority/policy → state transition
// → event → world response. Presentation is downstream of authority.
'use strict';
const { objectDef, objectState } = require('./objects');
const { position } = require('./movement');
const mission = require('./mission');

function interact(store, session_id, object_id, verb, args = {}){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE');   // authority first
  require('./session').assertPlayable(store, session_id); // §16 live parent policy
  const def = objectDef(object_id);                                            // target
  if (ses.zone_id !== def.zone_id) throw new Error('OBJECT_NOT_IN_THIS_ZONE'); // context
  if (position(store, session_id) !== def.spot) throw new Error('TOO_FAR_AWAY: walk closer first'); // proximity
  if (!def.interaction_capabilities.includes(verb)) throw new Error('VERB_NOT_SUPPORTED'); // capability
  const cur = objectState(store, ses.player_id, object_id);

  let result = { object_id, verb, state_before: cur };
  if (object_id === 'obj_star_bridge' && verb === 'PLACE_STARS'){
    if (cur === 'REPAIRED') return { ...result, state_after:'REPAIRED', already:true,
      world_response:{ animation:'bridge_light_up', line:'The bridge already shines with your stars.' } };
    const started = store.state.missions[`${ses.player_id}:msn_first_adventure`];
    if (!started || started.status!=='ACTIVE') mission.startMission(store, session_id, 'msn_first_adventure');
    const a = mission.answer(store, session_id, 'msn_first_adventure', args.value); // reward authority stays in mission engine
    if (!a.correct) return { ...result, state_after: cur, correct:false,
      world_response:{ animation:'stars_fizzle', sound:'soft_puff', line:a.feedback } };
    setObjectState(store, ses.player_id, def, 'REPAIRED');
    return { ...result, state_after:'REPAIRED', correct:true, reward:a.reward,
      world_response:{ animation:def.animation_hook, sound:def.sound_hook,
        captain_reaction:'CELEBRATES', line:'The Star Bridge blazes to life!' } };
  }
  if (object_id === 'obj_gate_doors' && verb === 'OPEN'){
    if (cur !== 'CLOSED') return { ...result, state_after:cur, already:true,
      world_response:{ line:'The gates stand open for you.' } };
    setObjectState(store, ses.player_id, def, 'OPEN');
    return { ...result, state_after:'OPEN',
      world_response:{ animation:def.animation_hook, sound:def.sound_hook, line:'The great doors swing wide!' } };
  }
  if (object_id === 'obj_square_telescope' && verb === 'LOOK'){
    store.emit('OBJECT_EVENT', object_id, ses.player_id, { key:`${ses.player_id}:${object_id}`, state:'IDLE', looked:true });
    return { ...result, state_after:'IDLE',
      world_response:{ animation:def.animation_hook, sound:def.sound_hook,
        line:'Far above Knowledge Tower... something twinkles. Just a story for now.' } };
  }
  if (object_id === 'obj_square_fountain' && verb === 'TOUCH'){
    const n = Object.keys(store.state.objects).length + (store.state.worldEvents?.length ?? 0);
    const lines = ['Ripples ring out — and one drop leaps up to catch the light!',
                   'The water shivers into circles. A tiny rainbow blinks and is gone.'];
    return { ...result, state_after:'IDLE',
      world_response:{ animation:'ripple_ring', sound:'water_plip', line: lines[n % 2] } }; // fun is the reward
  }
  if (object_id === 'obj_harbor_water' && verb === 'SPLASH'){
    const n = Object.keys(store.state.objects).length + (store.state.worldEvents?.length ?? 0);
    const lines = ['Splash! Cold and bright. A gull complains loudly.',
                   'Splash! The ripples race each other to the ships.'];
    return { ...result, state_after:'IDLE',
      world_response:{ animation:'splash_ring', sound:'soft_splash', line: lines[n % 2] } };
  }
  if (object_id === 'obj_cafe_chair' && verb === 'SIT_ON'){
    try{ require('./expression').setPose(store, session_id, 'SITTING'); }catch(e){}
    return { ...result, state_after:'IDLE', world_response:{ animation:'settle_in', sound:'soft_creak', line:'You curl up in the big soft chair. Perfect lion-sized.' } };
  }
  if (object_id === 'obj_ship_ropes' && verb === 'TUG'){
    return { ...result, state_after:'IDLE', world_response:{ animation:'rope_sway', sound:'rope_creak', line:'The rope creaks; The Wavesong sways hello.' } };
  }
  if (object_id === 'obj_garden_tree' && verb === 'SHAKE'){
    const n = Object.keys(store.state.objects).length;
    const lines = ['You shake the trunk — one leaf spirals down and lands on your nose.','A shower of leaves! Somewhere above, a bird complains.'];
    return { ...result, state_after:'IDLE', world_response:{ animation:'leaf_shower', sound:'rustle', line: lines[n % 2] } };
  }
  if (object_id === 'obj_lab_prism' && verb === 'TURN'){
    return { ...result, state_after:'IDLE',
      world_response:{ animation:def.animation_hook, sound:def.sound_hook,
        line:'You turn the prism — white light fans into gold, blue and red across the wall! (Simplified science — the real story is even stranger.)' } };
  }
  if (object_id === 'obj_wonder_machine' && verb === 'ACTIVATE'){
    if (cur === 'AWAKE') return { ...result, state_after:'AWAKE', already:true,
      world_response:{ animation:'machine_glow', line:'The machine hums warmly, wide awake, still pointing at the Starlight Door.' } };
    return { ...result, state_after:'ASLEEP',
      world_response:{ line:'The machine sleeps. Three empty color slots blink slowly... it wants a pattern.' } };
  }
  if (object_id === 'obj_cafe_drum' && verb === 'PLAY'){
    return { ...result, state_after:'IDLE',
      world_response:{ animation:def.animation_hook, sound:def.sound_hook,
        captain_reaction:'DANCES', line:'Boom-ta-ta! The whole cafe taps along.' } };
  }
  throw new Error('INTERACTION_NOT_IMPLEMENTED');
}
function setObjectState(store, player_id, def, next){
  const allowed = def.required_state[objectState(store, player_id, def.object_id)];
  if (allowed !== next) throw new Error(`ILLEGAL_OBJECT_TRANSITION`);
  store.emit('OBJECT_EVENT', def.object_id, player_id, { key:`${player_id}:${def.object_id}`, state:next });
}
module.exports = { interact };
