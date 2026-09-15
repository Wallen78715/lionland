// In-memory persistence driver — browser demo runtime + fast tests.
'use strict';
class MemoryDriver {
  constructor(){ this.lines=[]; this.lockOwner=null; }
  init(){ return [...this.lines]; }
  append(line){ this.lines.push(line); }
  acquireLock(id){ if(this.lockOwner) throw new Error(`OWNERSHIP_CONFLICT: another writer holds this store (${this.lockOwner})`); this.lockOwner=id; }
  releaseLock(){ this.lockOwner=null; }
}
module.exports = { MemoryDriver };
