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
  const sandbox = { document, window:{ addEventListener(){}, matchMedia:()=>({ matches:false }) },
    setTimeout:(f)=>0, clearTimeout:()=>{}, requestAnimationFrame:(f)=>0, console };
  // the engine bundle, loaded exactly as the page loads it
  const engineSrc = fs.readFileSync(path.join(path.join(__dirname,'..'),'..','dist','lionland-engine.js'),'utf8');
  const g = { crypto:require('node:crypto').webcrypto ?? require('node:crypto') };
  new Function('globalThis', engineSrc)(g);
  assert.ok(g.LionLand, 'the engine bundle must publish LionLand');
  const appSrc = fs.readFileSync(path.join(path.join(__dirname,'..'),'..','dist','first-playable-app.js'),'utf8');
  const toasts = [];
  const runner = new Function('globalThis','document','window','setTimeout','clearTimeout',
    'requestAnimationFrame','__toasts',
    appSrc.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
      .replace(/^\s*render\(\);\s*$/m, '')
    + '\n;return { ui, app, L, render };');
  const out = runner(g, document, sandbox.window, sandbox.setTimeout, sandbox.clearTimeout,
    sandbox.requestAnimationFrame, toasts);
  return { ...out, toasts, els, document };
}
module.exports={loadClient};
