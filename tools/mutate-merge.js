#!/usr/bin/env node
// Merge sliced mutation runs into one authoritative report. Slicing exists only
// because a full population exceeds a single execution window; the merged result
// must be identical in content to an unsliced run.
'use strict';
const fs = require('node:fs');
const slices = fs.readdirSync('evidence').filter(f => /^mutation-slice-\d+-of-\d+\.json$/.test(f)).sort();
if (!slices.length){ console.error('no slices found'); process.exit(1); }
const parts = slices.map(f => JSON.parse(fs.readFileSync('evidence/'+f,'utf8')));
const n = Number(slices[0].match(/of-(\d+)/)[1]);
if (parts.length !== n){ console.error(`INCOMPLETE: ${parts.length} slices of ${n} — refusing to merge`); process.exit(1); }
const results = parts.flatMap(p => p.results);
const tally = {};
for (const r of results) tally[r.verdict] = (tally[r.verdict]||0)+1;
const survivors = results.filter(r => r.verdict === 'SURVIVED').map(r => `${r.target}#${r.operator}@${r.occurrence}`);
const report = {
  derived_at: new Date().toISOString(),
  baseline: parts.every(p => p.baseline === 'GREEN') ? 'GREEN' : 'NOT_GREEN',
  merged_from: slices, slices_expected: n, slices_present: parts.length,
  sandbox_excluded: parts[0].sandbox_excluded ?? {},
  targets_covered: [...new Set(parts.flatMap(p => p.slice_targets || []))].sort(),
  population: results.length, tally, survivors, results,
  supersedes: 'the 47-KILLED/4-SURVIVED tally derived before harness repair 1353ef4, in which batteries never ran'
};
fs.writeFileSync('evidence/mutation-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ population:report.population, tally, survivors, baseline:report.baseline,
  targets:report.targets_covered.length, slices:`${parts.length}/${n}` }, null, 2));
