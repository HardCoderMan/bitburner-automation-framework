// Bitburner-only bounded exploration. No external networking or persistent secrets.
export const EXPLORER='Worker/Darknet/explorer.js';
export function cacheFiles(files){return [...new Set(files.filter(f=>typeof f==='string'&&f.endsWith('.cache')))].sort();}
export function explorationTargets(neighbors,trail){return [...new Set(neighbors)].filter(x=>typeof x==='string'&&!trail.includes(x)).sort();}
export function rotatedTargets(neighbors,trail,round=0){const list=explorationTargets(neighbors,trail);const offset=list.length?round%list.length:0;return [...list.slice(offset),...list.slice(0,offset)];}
export function connectedDetails(d){return d?.isConnectedToCurrentServer===true&&d.isOnline!==false;}
// Bitburner 3.0.2 game API response codes, not external network requests.
export function authOutcome(result){
 if(result?.success===true)return 'ok';
 if(result?.code===408)return 'auth-timeout';
 if([351,404,503].includes(result?.code))return 'disconnected';
 return 'auth-failed';
}
export function sessionReady(details){return connectedDetails(details)&&details.hasSession===true;}
export const MAX_NEIGHBOR_ATTEMPTS=8;
export const MAX_CACHE_ATTEMPTS=16;
// Exploration rotates through bounded local work; explicit manual collection
// keeps its existing all-cache behavior. Do not persist cache names or secrets.
export function cacheTargets(files,round,limit=MAX_CACHE_ATTEMPTS){
 const sorted=cacheFiles(files);
 if(!Number.isSafeInteger(round)||round<0||!Number.isSafeInteger(limit)||limit<=0||!sorted.length)return [];
 const offset=(round%sorted.length)*(limit%sorted.length)%sorted.length;
 return [...sorted.slice(offset),...sorted.slice(0,offset)].slice(0,limit);
}
export async function collectLocal(ns,host,report,permitted=()=>true,round=null){let collected=0;if(!permitted())return collected;const files=ns.ls(host);for(const file of round===null?cacheFiles(files):cacheTargets(files,round)){if(!permitted())break;try{const result=await ns.dnet.openCache(file);if(result?.success===true){collected++;report(`Cache collected: ${host}/${file}`);}else report(`Cache result unverified: ${host}/${file}`);}catch(e){report(`Cache unavailable: ${host}/${file}: ${String(e)}`);}}return collected;}
export async function explore(ns,{depth=2,trail=[],deadline=Date.now()+180000,round=0,parentPid=null}={},report=s=>ns.tprint(s),permitted=()=>true,observation={}){
 const allowed=()=>Date.now()<deadline&&permitted()&&(parentPid===null||ns.isRunning(parentPid));
 const host=ns.getHostname();if(trail.includes(host)||!allowed())return;
 const visited=[...trail,host];
 if(ns.dnet.isDarknetServer(host))await collectLocal(ns,host,report,allowed,round);
 if(depth<=0||!allowed())return;
 let launched=0,attempted=0;
 for(const target of rotatedTargets(ns.dnet.probe(),visited,round)){
  if(observation.eligible&&!observation.eligible(target))continue;
  if(launched>=2||attempted>=MAX_NEIGHBOR_ATTEMPTS||!allowed())break;
  attempted++;
  try{
   const d=ns.dnet.getServerDetails(target);
   if(!allowed())break;
   if(!connectedDetails(d)){observation.note?.(target,'disconnected');continue;}
   if(!d.hasSession){
    // Only the explicitly empty-password game puzzle is solved automatically.
    if(d.passwordLength!==0){report(`${target}: unsupported puzzle model ${d.modelId??'unknown'}; manual access needed`);observation.note?.(target,'unsupported');continue;}
    const result=await ns.dnet.authenticate(target,'');const outcome=authOutcome(result);if(outcome!=='ok'){report(`${target}: ${outcome}`);observation.note?.(target,outcome);continue;}
   }
   if(!allowed())break;
   const beforeCopy=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeCopy)){const reason=connectedDetails(beforeCopy)?'session-lost':'disconnected';report(`${target}: ${reason}; deferred`);observation.note?.(target,reason);continue;}
   if(!await ns.scp(EXPLORER,target,host)){report(`${target}: worker copy failed`);observation.note?.(target,'copy-failed');continue;}
   if(!allowed())break;
   const beforeLaunch=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeLaunch)){const reason=connectedDetails(beforeLaunch)?'session-lost':'disconnected';observation.note?.(target,reason);report(`${target}: ${reason}; worker not launched`);continue;}
   if(!allowed())break;
   const args=[depth-1,JSON.stringify(visited),deadline,round,ns.pid];
   if(observation.beforeLaunch)await observation.beforeLaunch(target,args);
   if(!allowed()||(observation.beforeLaunch&&!sessionReady(ns.dnet.getServerDetails(target)))){if(observation.afterExit)await observation.afterExit();break;}
   const child=ns.exec(EXPLORER,target,1,...args);
   if(!child){if(observation.afterExit)await observation.afterExit();report(`${target}: worker launch failed (RAM or session)`);observation.note?.(target,'launch-failed');continue;}
   launched++;observation.note?.(target,'launched');report(`${target}: exploration worker started`);
   let cleanupFailed=false;
   try{while(allowed()&&ns.isRunning(child))await ns.sleep(250);}
   finally{
    try{if(ns.isRunning(child)){
     ns.kill(child);
     cleanupFailed=ns.isRunning(child);
     observation.note?.(target,'deferred');
     report(`${target}: ${cleanupFailed?'worker stop unverified; ending this pass':'exploration worker stopped at deadline or interruption'}`);
    }}catch{cleanupFailed=true;observation.note?.(target,'deferred');report(`${target}: worker cleanup unavailable; ending this pass`);}
    if(cleanupFailed)return {status:'cleanup-unverified',childPid:child};
    if(observation.afterExit)await observation.afterExit();
   }
  }catch(e){observation.note?.(target,'deferred');report(`${target}: exploration deferred: ${String(e)}`);if(observation.beforeLaunch)throw e;}
 }
}
export async function main(ns){const [depth,raw,deadline,round=0,parentPid=null]=ns.args;let trail;try{trail=JSON.parse(raw);}catch{return ns.tprint('Invalid explorer trail');}if((parentPid!==null&&(!Number.isSafeInteger(parentPid)||parentPid<=0))||!Number.isSafeInteger(depth)||depth<0||depth>4||!Array.isArray(trail)||trail.length>5||trail.some(x=>typeof x!=='string')||!Number.isSafeInteger(round)||round<0||round>1000||!Number.isFinite(deadline)||deadline>Date.now()+180000)return ns.tprint('Invalid explorer parameters');try{await explore(ns,{depth,trail,deadline,round,parentPid});}catch(e){ns.tprint(`Darknet exploration stopped: ${String(e)}`);}}
