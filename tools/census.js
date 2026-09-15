// §080 — machine census. Derives truth from the machine, not prompt expectations.
'use strict';
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const crypto = require('node:crypto');
const sh = c => execSync(c, { encoding:'utf8' }).trim();
const files = sh("git ls-files").split('\n');
const census = {
  derived_at: new Date().toISOString(),
  head: sh('git rev-parse HEAD'),
  tree: sh('git rev-parse HEAD^{tree}'),
  branch: sh('git branch --show-current'),
  dirty: sh('git status --porcelain') === '' ? 'CLEAN_EXPECTED' : 'DIRTY_UNEXPLAINED',
  file_count: files.length,
  modules: files.filter(f=>f.startsWith('src/')&&f.endsWith('.js')),
  tests: files.filter(f=>f.startsWith('test/')),
  zones: JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones.length,
  capabilities: JSON.parse(fs.readFileSync('registry/capabilities.json','utf8')).capabilities.length,
  stores: JSON.parse(fs.readFileSync('registry/stores.json','utf8')).stores.length,
  file_hashes: Object.fromEntries(files.map(f=>[f, crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,16)]))
};
fs.mkdirSync('evidence',{recursive:true});
const out = process.argv[2] || 'evidence/census.json';
fs.writeFileSync(out, JSON.stringify(census,null,2));
console.log(JSON.stringify({head:census.head, dirty:census.dirty, files:census.file_count, modules:census.modules.length, tests:census.tests.length, zones:census.zones, capabilities:census.capabilities, stores:census.stores}, null, 2));
