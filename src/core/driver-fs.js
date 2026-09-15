// File persistence driver (Node) — JSONL log + writer lock file (§082).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
class FsDriver {
  constructor(dataDir){ this.dataDir=dataDir; this.logPath=path.join(dataDir,'events.jsonl'); this.lockPath=path.join(dataDir,'WRITER.lock'); fs.mkdirSync(dataDir,{recursive:true}); }
  init(){ if(!fs.existsSync(this.logPath)) return []; return fs.readFileSync(this.logPath,'utf8').split('\n').filter(l=>l.trim()); }
  append(line){ fs.appendFileSync(this.logPath, line+'\n'); }
  acquireLock(id){ if(fs.existsSync(this.lockPath)){ const owner=fs.readFileSync(this.lockPath,'utf8'); throw new Error(`OWNERSHIP_CONFLICT: another writer holds this store (${owner})`);} fs.writeFileSync(this.lockPath,id); }
  releaseLock(){ try{ fs.unlinkSync(this.lockPath); }catch{} }
}
module.exports = { FsDriver };
