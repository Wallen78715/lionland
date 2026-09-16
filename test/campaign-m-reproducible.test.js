// CAMPAIGN M — BUILD REPRODUCIBILITY.
//
// Every SHA published in this programme assumes the same source produces the
// same artifact. If it does not, the evidence chain is weaker than claimed and
// nobody would notice, because a differing hash looks like an ordinary change.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const ARTIFACTS = ['dist/lionland-first-playable.html','dist/lionland-engine.js','dist/first-playable-app.js'];

test('BUILDING TWICE FROM THE SAME SOURCE PRODUCES IDENTICAL BYTES', () => {
  execFileSync(process.execPath, ['tools/lionland.js','build'], { stdio:'ignore' });
  const first = Object.fromEntries(ARTIFACTS.map(a => [a, sha(a)]));
  execFileSync(process.execPath, ['tools/lionland.js','build'], { stdio:'ignore' });
  const second = Object.fromEntries(ARTIFACTS.map(a => [a, sha(a)]));
  for (const a of ARTIFACTS)
    assert.equal(second[a], first[a], a+' differs between two builds of the same source');
});

test('THE ARTIFACT EMBEDS NO BUILD TIME, HOSTNAME OR WRITER PATH', () => {
  // These are the usual reasons a build stops being reproducible, and each would
  // also leak something about the machine that made it.
  for (const a of ARTIFACTS){
    const text = fs.readFileSync(a,'utf8');
    assert.ok(!/\/home\/[a-z]+\//.test(text), a+' embeds a writer path');
    assert.ok(!/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(text), a+' embeds a build timestamp');
    assert.ok(!/BUILD_ID|__BUILD__|buildHash/.test(text), a+' embeds a build id');
  }
});

test('THE MANIFEST IS THE SAME FOR THE SAME COMMIT', () => {
  // A package is a tar, so its bytes legitimately differ (mtimes). What must NOT
  // differ is the manifest: the identities it records are the evidence.
  const outputs = '/mnt/user-data/outputs';
  const before = new Set(fs.readdirSync(outputs).filter(f => /^LIONLAND-PLUG-/.test(f)));
  const packAndRead = () => {
    execFileSync(process.execPath, ['tools/lionland.js','package'], { stdio:'ignore' });
    const made = fs.readdirSync(outputs).filter(f => /^LIONLAND-PLUG-/.test(f) && !before.has(f));
    assert.ok(made.length, 'packaging produced nothing');
    const tmp = fs.mkdtempSync('/tmp/pkg-');
    execFileSync('tar', ['-xzf', outputs+'/'+made[0], '-C', tmp]);
    const manifest = fs.readFileSync(tmp+'/MANIFEST.sha256','utf8');
    fs.rmSync(outputs+'/'+made[0], { force:true });
    fs.rmSync(tmp, { recursive:true, force:true });
    return manifest;
  };
  assert.equal(packAndRead(), packAndRead(), 'the manifest differs between two packages of one commit');
});

test('NEGATIVE CONTROL: a changed source really does change the hash', () => {
  // Proves the reproducibility assertion is measuring something. Without this,
  // a build that ignored its input would pass every test above.
  const p = 'dist/first-playable-app.js';
  const original = fs.readFileSync(p,'utf8');
  const before = sha('dist/lionland-first-playable.html');
  try {
    fs.writeFileSync(p, original + '\n// campaign M control\n');
    execFileSync(process.execPath, ['tools/lionland.js','build'], { stdio:'ignore' });
    assert.notEqual(sha('dist/lionland-first-playable.html'), before,
      'the build ignored a change to its input');
  } finally {
    fs.writeFileSync(p, original);
    execFileSync(process.execPath, ['tools/lionland.js','build'], { stdio:'ignore' });
  }
  assert.equal(sha('dist/lionland-first-playable.html'), before, 'the fixture was not restored');
});
