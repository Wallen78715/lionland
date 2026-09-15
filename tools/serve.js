// LL-PLUG-001 §7 — one-command local world. Zero dependencies (node:http).
// Binds loopback by default. Health endpoints are read-only. Second start
// detects the port/lock conflict instead of corrupting state.
'use strict';
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const schema = require('../config/schema'); const { diagnose } = require('./diagnose');
function serve(input = {}){
  const { cfg, errors, ok, warnings } = schema.validate(input, { strict:false });
  if (!ok){ console.error('CONFIG_INVALID:\n  ' + errors.join('\n  ')); process.exit(2); }
  if (!['local','test','demo'].includes(cfg.profile)){
    console.error(`PROFILE_NOT_SERVABLE: '${cfg.profile}' describes a contract, not a running product. Use local|test|demo.`);
    process.exit(2);
  }
  if (Number(process.versions.node.split('.')[0]) < 20){
    console.error(`UNSUPPORTED_NODE: found ${process.versions.node}, need >= 20. Install a newer Node and retry.`); process.exit(2);
  }
  const page = path.join(__dirname,'..','dist','lionland-first-playable.html');
  if (!fs.existsSync(page)){ console.error('NOT_BUILT: run `node tools/lionland.js build` first.'); process.exit(2); }
  const server = http.createServer((req,res)=>{
    const send=(code,body,type='application/json')=>{ res.writeHead(code,{'content-type':type,'cache-control':'no-store',
      'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}); res.end(body); };
    if (req.method !== 'GET'){ return send(405, JSON.stringify({ error:'METHOD_NOT_ALLOWED' })); }
    if (req.url === '/healthz') return send(200, JSON.stringify({ liveness:true }));           // process alive
    if (req.url === '/readyz'){ const d = diagnose(input);                                     // product ready
      return send(d.readiness?200:503, JSON.stringify({ readiness:d.readiness, reasons:d.readiness_reasons })); }
    if (req.url === '/diagnostics') return send(200, JSON.stringify(diagnose(input), null, 2));
    if (req.url === '/' || req.url === '/index.html') return send(200, fs.readFileSync(page), 'text/html; charset=utf-8');
    return send(404, JSON.stringify({ error:'NOT_FOUND' }));
  });
  server.on('error', (e)=>{
    if (e.code === 'EADDRINUSE'){ console.error(`PORT_IN_USE: ${cfg.host}:${cfg.port} is already serving. Another Lion Land is running; not starting a second writer.`); process.exit(3); }
    console.error('SERVER_ERROR: '+e.code); process.exit(3);
  });
  server.listen(cfg.port, cfg.host, ()=>{
    const caps = Object.entries(cfg).filter(([k])=>k.startsWith('cap_'));
    console.log(`Lion Land (${cfg.profile}) on http://${cfg.host}:${cfg.port}`);
    console.log(`  storage : ${cfg.data_dir}  (synthetic data only)`);
    console.log(`  enabled : ${caps.filter(([,v])=>v==='ON').map(([k])=>k).join(', ') || 'none \u2014 every external capability is off'}`);
    console.log(`  blocked : ${caps.filter(([,v])=>v!=='ON').length} external capabilities (see /diagnostics)`);
    for (const w of warnings) console.log(`  warning : ${w}`);
    console.log('  health  : /healthz (liveness)  /readyz (readiness)  /diagnostics (machine-readable)');
  });
  const stop = ()=>{ console.log('\nshutting down cleanly'); server.close(()=>process.exit(0)); setTimeout(()=>process.exit(0),2000).unref(); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  return server;
}
if (require.main === module) serve({ profile:process.env.LIONLAND_PROFILE||'local', host:process.env.LIONLAND_HOST||'127.0.0.1',
  port:Number(process.env.LIONLAND_PORT||4173), data_dir:process.env.LIONLAND_DATA_DIR||'./.lionland-data' });
module.exports = { serve };
