// Bitburner-only bounded exploration. No external networking or persistent secrets.
export const EXPLORER='Worker/Darknet/explorer.js';
export function cacheFiles(files){return [...new Set(files.filter(f=>typeof f==='string'&&f.endsWith('.cache')))].sort();}
export function explorationTargets(neighbors,trail){return [...new Set(neighbors)].filter(x=>typeof x==='string'&&!trail.includes(x)).sort();}
export async function collectLocal(ns,host,report){let collected=0;for(const file of cacheFiles(ns.ls(host))){try{const result=await ns.dnet.openCache(file);if(result?.success===true){collected++;report(`Cache collected: ${host}/${file}`);}else report(`Cache result unverified: ${host}/${file}`);}catch(e){report(`Cache unavailable: ${host}/${file}: ${String(e)}`);}}return collected;}
export async function explore(ns,{depth=2,trail=[],deadline=Date.now()+180000}={},report=s=>ns.tprint(s)){
 const host=ns.getHostname();if(Date.now()>=deadline||trail.includes(host))return;
 const visited=[...trail,host];
 if(ns.dnet.isDarknetServer(host))await collectLocal(ns,host,report);
 if(depth<=0)return;
 let launched=0;
 for(const target of explorationTargets(ns.dnet.probe(),visited)){
  if(launched>=2||Date.now()>=deadline)break;
  try{
   const d=ns.dnet.getServerDetails(target);
   if(d.isOnline!==true||d.isConnectedToCurrentServer!==true)continue;
   if(!d.hasSession){
    // Only the explicitly empty-password game puzzle is solved automatically.
    if(d.passwordLength!==0){report(`${target}: unsupported puzzle model ${d.modelId??'unknown'}; manual access needed`);continue;}
    const result=await ns.dnet.authenticate(target,'');if(result?.success!==true){report(`${target}: authentication unsuccessful`);continue;}
   }
   if(Date.now()>=deadline)break;
   if(!await ns.scp(EXPLORER,target,host)){report(`${target}: worker copy failed`);continue;}
   const child=ns.exec(EXPLORER,target,1,depth-1,JSON.stringify(visited),deadline);
   if(!child){report(`${target}: worker launch failed (RAM or session)`);continue;}
   launched++;report(`${target}: exploration worker started`);
   while(Date.now()<deadline&&ns.isRunning(child))await ns.sleep(250);
   if(ns.isRunning(child)){ns.kill(child);report(`${target}: exploration deadline reached`);}
  }catch(e){report(`${target}: exploration deferred: ${String(e)}`);}
 }
}
export async function main(ns){const [depth,raw,deadline]=ns.args;let trail;try{trail=JSON.parse(raw);}catch{return ns.tprint('Invalid explorer trail');}if(!Number.isSafeInteger(depth)||depth<0||depth>2||!Array.isArray(trail)||trail.length>3||trail.some(x=>typeof x!=='string')||!Number.isFinite(deadline)||deadline>Date.now()+180000)return ns.tprint('Invalid explorer parameters');try{await explore(ns,{depth,trail,deadline});}catch(e){ns.tprint(`Darknet exploration stopped: ${String(e)}`);}}
