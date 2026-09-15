// §6 — governed lion naming. World name ≠ legal identity. No hidden identity
// leakage through generated names. Unsafe names get calm policy handling.
'use strict';
const BLOCK = ['stupid','hate','kill','damn','sex','poop']; // dev blocklist; production list is external
const IDENTITY_PATTERNS = [
  /@/, /\d{4,}/,                             // emails, long digit runs (phones, birth years)
  /\b(street|road|avenue|school)\b/i
];
function checkLionName(name){
  const n = String(name||'').trim();
  if (n.length < 2) return { ok:false, reason:'TOO_SHORT', child_message:'Your lion needs a slightly longer name!' };
  if (n.length > 20) return { ok:false, reason:'TOO_LONG', child_message:'That name is too long for the gate scroll!' };
  if (!/^[\p{L} '\-]+$/u.test(n)) return { ok:false, reason:'CHARSET', child_message:'Lion names use letters only.' };
  const low = n.toLowerCase();
  if (BLOCK.some(w=>low.includes(w))) return { ok:false, reason:'POLICY', child_message:'Let\u2019s pick a kinder name for Lion Land.' };
  if (IDENTITY_PATTERNS.some(rx=>rx.test(n))) return { ok:false, reason:'IDENTITY_LEAK', child_message:'Names can\u2019t include private information.' };
  return { ok:true, name:n };
}
module.exports = { checkLionName };
