// CAMPAIGN J — WHAT THE WORLD SAYS TO A CHILD.
//
// Every other campaign asked whether the world BEHAVES correctly. This one asks
// what it SAYS: does it praise a child's traits, claim things about them, or
// promise outcomes it cannot deliver?
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const DIRS = ['src/core','xlab','story','creation'];
function sentences(){
  const out = [];
  for (const d of DIRS){
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).filter(x => x.endsWith('.js'))){
      const src = fs.readFileSync(path.join(d,f),'utf8')
        .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l => l.replace(/\/\/.*$/,'')).join('\n');
      for (const m of src.matchAll(/'((?:[^'\\]|\\.){18,220})'/g)){
        const s = m[1];
        if (/^[A-Z_]+$/.test(s) || !/[a-z]/.test(s) || /^[a-z_]+$/.test(s) || !/ /.test(s)) continue;
        out.push({ file:d+'/'+f, s });
      }
    }
  }
  return out;
}

test('THE WORLD NEVER PRAISES A CHILD FOR WHAT THEY ARE', () => {
  // Praise effort and action; never traits. "Clever lion" tells a child that
  // failing next time means they stopped being clever.
  const TRAIT = /\b(you are (so )?(clever|smart|brilliant|talented|gifted|the best)|you're (so )?(clever|smart|brilliant|talented|gifted)|what a (clever|smart) lion|good (boy|girl))\b/i;
  const all = sentences();
  assert.ok(all.length > 1500, 'the harvest reaches the whole world: '+all.length);
  const hits = all.filter(x => TRAIT.test(x.s));
  assert.deepEqual(hits.map(h => h.file+': '+h.s), [], 'trait praise found');
});

test('THE WORLD MAKES NO CLAIM ABOUT THE CHILD THEMSELVES', () => {
  const CLAIM = /\byou (usually|often|tend to|always get|struggle|are bad at|are good at)\b/i;
  const hits = sentences().filter(x => CLAIM.test(x.s));
  assert.deepEqual(hits.map(h => h.file+': '+h.s), [], 'a claim about the child found');
});

test('THE WORLD PROMISES NO OUTCOME IT CANNOT DELIVER', () => {
  const PROMISE = /\b(you will (always|never)|will always (work|win|be)|never (lose|fail|break)|guarantee|promise you)\b/i;
  const hits = sentences().filter(x => PROMISE.test(x.s));
  assert.deepEqual(hits.map(h => h.file+': '+h.s), [], 'an outcome promise found');
});

test('AND IT IS ALLOWED — REQUIRED — TO SAY IT DOES NOT KNOW', () => {
  // The inverse check: a world scrubbed of every absolute would have lost
  // something. Epistemic honesty must still be present and reachable.
  const HONEST = /\bnobody (knows|agrees|can name)|not going to pretend|we do not know\b/i;
  const honest = sentences().filter(x => HONEST.test(x.s));
  assert.ok(honest.length >= 4, 'the world must be able to say it does not know: '+honest.length);
  assert.ok(honest.some(h => /History/i.test(h.file) || /history/.test(h.file)),
    'the History Hall in particular must say it');
});

test('NEGATIVE CONTROL: these checks can actually detect what they forbid', () => {
  const TRAIT = /\b(you are (so )?(clever|smart|brilliant|talented|gifted|the best))\b/i;
  const CLAIM = /\byou (usually|often|tend to|struggle)\b/i;
  const PROMISE = /\b(you will (always|never)|guarantee|promise you)\b/i;
  assert.ok(TRAIT.test('Captain says: you are so clever, little lion!'));
  assert.ok(CLAIM.test('You often struggle with counting, so here is an easier one.'));
  assert.ok(PROMISE.test('We guarantee you will always win at the bridge.'));
  // and they do not fire on the world's real, acceptable language
  assert.ok(!TRAIT.test('Nobody knows. I am not going to pretend otherwise.'));
  assert.ok(!PROMISE.test('Remember: the paw button is always there if you need help.'));
  assert.ok(!CLAIM.test('You set them back on the shelf.'));
});
