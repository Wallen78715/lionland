// Shared headless client harness: the smallest browser that lets the real
// shipped client run, so batteries can press its buttons.
'use strict';
const assert=require('node:assert');
const fs=require('node:fs');
const path=require('node:path');
function loadClient(){
  const els = {};
  const el = id => (els[id] ??= { id, value:'', textContent:'', innerHTML:'',
    _cls:new Set(), classList:{ add(c){ els[id]._cls.add(c); }, remove(c){ els[id]._cls.delete(c); },
      contains:c=>els[id]._cls.has(c) },
    setAttribute(){}, getAttribute(){ return null; }, focus(){}, addEventListener(){} });
  const document = { getElementById:el, querySelector:()=>el('q'), querySelectorAll:()=>[],
    createElement:()=>el('tmp'), body:el('body'), addEventListener(){} };
  // Timers are STUBBED and COUNTED. A real setInterval here would keep the test
  // process alive forever instead of failing, which is how an uncleared client
  // timer hid: it looked like a slow test rather than a leak.
  const timers = { live:new Set(), nextId:1 };
  const sandbox = { document, window:{ addEventListener(){}, matchMedia:()=>({ matches:false }) },
    setTimeout:(f)=>0, clearTimeout:()=>{},
    setInterval:(f, ms)=>{ const id = timers.nextId++; timers.live.add(id); return id; },
    clearInterval:(id)=>{ timers.live.delete(id); },
    requestAnimationFrame:(f)=>0, console };
  // the engine bundle, loaded exactly as the page loads it
  const engineSrc = fs.readFileSync(path.join(path.join(__dirname,'..'),'..','dist','lionland-engine.js'),'utf8');
  const g = { crypto:require('node:crypto').webcrypto ?? require('node:crypto') };
  new Function('globalThis', engineSrc)(g);
  assert.ok(g.LionLand, 'the engine bundle must publish LionLand');
  const appSrc = fs.readFileSync(path.join(path.join(__dirname,'..'),'..','dist','first-playable-app.js'),'utf8');
  const toasts = [];
  const runner = new Function('globalThis','document','window','setTimeout','clearTimeout',
    'setInterval','clearInterval','requestAnimationFrame','__toasts',
    appSrc.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
      .replace(/^\s*render\(\);\s*$/m, '')
    + '\n;return { ui, app, L, render };');
  const out = runner(g, document, sandbox.window, sandbox.setTimeout, sandbox.clearTimeout,
    sandbox.setInterval, sandbox.clearInterval, sandbox.requestAnimationFrame, toasts);
  return { ...out, toasts, els, document, timers };
}
module.exports={loadClient};
