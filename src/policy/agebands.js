// §008 — data-driven age policy. Configuration, NOT legal determination (§078).
'use strict';
const BANDS = {
  EARLY:  { range:[4,6],  reading:'minimal', navigation:'guided',  communication:'PRESETS_ONLY',      missionComplexity:1, captainLanguage:'simple',  parentInvolvement:'high'  },
  MIDDLE: { range:[7,9],  reading:'basic',   navigation:'assisted',communication:'PRESETS_AND_PHRASES',missionComplexity:2, captainLanguage:'friendly',parentInvolvement:'medium'},
  OLDER:  { range:[10,12],reading:'full',    navigation:'free',    communication:'STRUCTURED_MESSAGES',missionComplexity:3, captainLanguage:'engaging',parentInvolvement:'standard'}
};
function bandForAge(age){
  if (!Number.isInteger(age)) return 'UNKNOWN';
  for (const [k,v] of Object.entries(BANDS)) if (age>=v.range[0]&&age<=v.range[1]) return k;
  return 'UNKNOWN'; // UNKNOWN must remain possible (§024, §098)
}
module.exports = { BANDS, bandForAge };
