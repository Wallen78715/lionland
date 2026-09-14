// §022/§023 — moderation events first-class; reporting makes NO false promises.
'use strict';
const crypto = require('node:crypto');
function fileReport(store, session_id, reporter_player, { category, target_player = null }) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const report_id = `rep_${crypto.randomUUID()}`;
  store.emit('REPORT_FILED', report_id, reporter_player, {
    report_id, category, target_player,
    detection:'CHILD_REPORT', classification:'UNCLASSIFIED', policy:'PENDING',
    action:'QUEUED_FOR_REVIEW', human_review:'NOT_YET_OCCURRED', appeal:'AVAILABLE_LATER'
  });
  // Child-facing truth (§023): no claims of police/parents/humans unless they occurred.
  return { report_id, child_message: 'Thank you for telling Captain. Your report is saved and will be looked at.' };
}
module.exports = { fileReport };
