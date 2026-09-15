// Founding activity catalog. Factual content carries provenance and an honest
// validation status (§033, §077 — builder-authored, NOT externally validated).
'use strict';
const { registerActivity } = require('./education');
const PROV = { author:'OPUS builder', reviewed:'NOT_EXTERNALLY_VALIDATED', version:1 };

registerActivity({
  activity_id:'act_star_bridge', domain:'MATHEMATICS', concept:'addition_multiplication_foundations',
  age_bands:['EARLY','MIDDLE','OLDER'], difficulty:1,
  learning_objective:'Compose and decompose small quantities in a story context',
  interaction_model:'story_problem', completion_rule:'correct_answer', version:1,
  prompt_by_band:{ EARLY:'Captain sees 2 stars, then 1 more star lands. How many stars light the bridge?', MIDDLE:'The bridge needs 7 stars. 4 are shining. How many more stars do we need?', OLDER:'Each arch holds 3 stars and there are 4 arches. How many stars light the whole bridge?' },
  answer_by_band:{ EARLY:3, MIDDLE:3, OLDER:12 }
});

const COUNTRIES = [
  { id:'JP', name:'Japan', continent:'Asia', hello:'Konnichiwa', animal:'red-crowned crane', flag:'🇯🇵' },
  { id:'KE', name:'Kenya', continent:'Africa', hello:'Jambo', animal:'lion', flag:'🇰🇪' },
  { id:'BR', name:'Brazil', continent:'South America', hello:'Olá', animal:'toucan', flag:'🇧🇷' },
  { id:'SE', name:'Sweden', continent:'Europe', hello:'Hej', animal:'moose', flag:'🇸🇪' },
  { id:'EG', name:'Egypt', continent:'Africa', hello:'Ahlan', animal:'fennec fox', flag:'🇪🇬' },
  { id:'MX', name:'Mexico', continent:'North America', hello:'Hola', animal:'jaguar', flag:'🇲🇽' }
];
const CONTINENTS = ['Africa','Asia','Europe','North America','South America','Oceania'];
for (const c of COUNTRIES){
  registerActivity({
    activity_id:`act_explorer_${c.id}`, domain:'GEOGRAPHY', concept:'countries_and_continents',
    age_bands:['EARLY','MIDDLE','OLDER'], difficulty:1,
    learning_objective:`Locate ${c.name} on the continent map and meet its culture`,
    interaction_model:'country_card', completion_rule:'correct_answer', version:1,
    factual:true, provenance:{ ...PROV, claims:['continent membership','common greeting','notable animal'] },
    country:c,
    prompt_by_band:{
      EARLY:`This is ${c.name} ${c.flag}! People can say hello with “${c.hello}”. Which big land is ${c.name} part of?`,
      MIDDLE:`${c.name} ${c.flag} — home of the ${c.animal}. Say hello: “${c.hello}”. Which continent is ${c.name} on?`,
      OLDER:`${c.name} ${c.flag}: greeting “${c.hello}”, famous animal the ${c.animal}. Name its continent.`
    },
    answer: c.continent
  });
}
module.exports = { COUNTRIES, CONTINENTS };
