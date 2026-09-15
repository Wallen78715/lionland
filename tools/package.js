// LL-PLUG-001 §26/§39 — clean-room archive + SHA-256 manifest + manifests.
'use strict';
const { execFileSync } = require('node:child_process'); const fs=require('node:fs'); const path=require('node:path');
const ROOT = path.join(__dirname,'..'); const OUT = process.env.LIONLAND_OUT || '/mnt/user-data/outputs';
const stage = fs.mkdtempSync('/tmp/ll-pkg-');
execFileSync('git',['bundle','create',path.join(stage,'lionland.bundle'),'--all'],{cwd:ROOT});
for (const f of ['docs/WORLD-BOOK.md','docs/CAPABILITY-REGISTRY.md','docs/PRIVACY-CENSUS.md','docs/FUTURE-CONTRACTS.md',
  'docs/LIMITATIONS.md','docs/ARCHITECTURE.md','docs/QUICKSTART.md','docs/RUNBOOK.md','docs/DEPLOYMENT-TRUTH-MATRIX.md',
  'handoff/RESTORE.md','handoff/verify.sh','.env.example','dist/lionland-first-playable.html'])
  { const p=path.join(ROOT,f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(stage, path.basename(f))); }
for (const m of fs.existsSync(path.join(ROOT,'manifests')) ? fs.readdirSync(path.join(ROOT,'manifests')) : [])
  fs.copyFileSync(path.join(ROOT,'manifests',m), path.join(stage,'manifest-'+m));
for (const d of fs.readdirSync(path.join(ROOT,'docs')).filter(f=>f.startsWith('MUTATION')))
  fs.copyFileSync(path.join(ROOT,'docs',d), path.join(stage,d));
const files = fs.readdirSync(stage).sort();
const crypto = require('node:crypto');
fs.writeFileSync(path.join(stage,'MANIFEST.sha256'), files.map(f=>
  crypto.createHash('sha256').update(fs.readFileSync(path.join(stage,f))).digest('hex')+'  '+f).join('\n')+'\n');
const sha = execFileSync('git',['rev-parse','--short','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
const tar = path.join(OUT, `LIONLAND-PLUG-${sha}.tar.gz`);
execFileSync('tar',['-czf',tar,'.'],{cwd:stage});
console.log(tar); console.log(crypto.createHash('sha256').update(fs.readFileSync(tar)).digest('hex')+'  '+path.basename(tar));
