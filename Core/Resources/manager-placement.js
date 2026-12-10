import {remoteJobPath} from './module-placement.js';
// Only a managed starter worker with the exact existing two-argument protocol is reclaimable.
export const starterOwned=p=>typeof p?.filename==='string'&&p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&p.args?.length===2&&typeof p.args[0]==='string'&&p.args[1]===7&&Number.isSafeInteger(p.pid)&&p.pid>0&&Number.isSafeInteger(p.threads)&&p.threads>0;
export function managerPlacement(rows,required){
 if(!Number.isFinite(required)||required<=0)return [];
 const out=[],seen=new Set();
 for(const r of rows){
  if(!r||typeof r.host!=='string'||!r.host||seen.has(r.host))continue;
  seen.add(r.host);
  if(r.rooted!==true||r.host==='home'||r.cloud||![r.max,r.used,r.reclaim].every(Number.isFinite)||r.used<0||r.max<r.used||r.reclaim<0||r.reclaim>r.used||r.max-r.used+r.reclaim<required)continue;
  out.push({...r,needsReclaim:r.max-r.used<required});
 }
 return out.sort((a,b)=>Number(a.needsReclaim)-Number(b.needsReclaim)||(a.needsReclaim?a.reclaim-b.reclaim:0)||b.max-b.used-(a.max-a.used)||a.host.localeCompare(b.host));
}
export function sameWorker(a,b){return starterOwned(a)&&starterOwned(b)&&a.pid===b.pid&&a.threads===b.threads&&JSON.stringify(a.args)===JSON.stringify(b.args);}

// Shared remote placement adapter. Only exact scheduler-owned starter RAM
// is reclaimable; no arbitrary eviction or pooled multi-host RAM.
export function remoteHostRows(ns,hosts,cloudHosts){
 const cloud=new Set(cloudHosts);
 return [...new Set(hosts)].filter(h=>h!=='home'&&!cloud.has(h)).map(host=>{
  const rooted=ns.hasRootAccess(host),max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host);
  const processes=rooted?ns.ps(host):[];
  const own=processes.filter(starterOwned);
  const ambiguous=own.length>1||processes.some(p=>typeof p.filename==='string'&&p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&!starterOwned(p));
  const costs=own.map(p=>ns.getScriptRam(p.filename,host));
  const reclaim=new Set(own.map(p=>p.pid)).size!==own.length||costs.some(r=>!Number.isFinite(r)||r<=0)?NaN:ambiguous?0:own.reduce((sum,p,i)=>sum+p.threads*costs[i],0);
  return {host,rooted,cloud:false,max,used,reclaim,own};
 });
}
// Revalidate the host and ownership before each synchronous mutation.
// The caller supplies its live lease and policy guard.
export function prepareRemoteCapacity(ns,host,required,{allowed,cloudHosts,onRemoved=()=>{}}){
 const eligible=()=>allowed()&&!cloudHosts().includes(host)&&ns.serverExists(host)&&ns.hasRootAccess(host);
 if(!eligible()||ns.ps(host).some(p=>remoteJobPath(p.filename)))return {ok:false,reason:'blocked'};
 const live=managerPlacement(remoteHostRows(ns,[host],cloudHosts()),required)[0];
 if(!live)return {ok:false,reason:'capacity'};
 let reclaimed=0;
 const fresh=()=>{if(!eligible())return null;return managerPlacement(remoteHostRows(ns,[host],cloudHosts()),required)[0]??null;};
 for(const p of live.own){
  const current=fresh();
  if(!current)return {ok:false,reason:'capacity changed',reclaimed};
  if(current.max-current.used>=required)break;
  const cost=ns.getScriptRam(p.filename,host);
  if(current.reclaim<=0||current.own.filter(x=>sameWorker(x,p)).length!==1||!Number.isFinite(cost)||cost<=0||!eligible()||!ns.kill(p.pid))return {ok:false,reason:'ownership changed',reclaimed};
  if(ns.ps(host).some(x=>x.pid===p.pid))return {ok:false,reason:'stop unverified',reclaimed};
  onRemoved({worker:{...p,args:[...p.args]},cost});
  reclaimed++;
 }
 const final=fresh();
 if(!final||final.max-final.used<required)return {ok:false,reason:'capacity changed',reclaimed};
 return {ok:true,reclaimed};
}

const workerPath='Worker/Hacking/worker.js',jobPath='Worker/Contract/contract-job.js';
const canonical=p=>String(p?.filename??'').replace(/^\//,'');
// The Scheduler normally owns exactly one starter per host. Restore only one
// fully verified removed worker, with unchanged arguments and thread count.
// Ambiguous multi-worker cases or lost permission defer to the Scheduler.
export function restoreRemoteStarter(ns,host,removed,{allowed,cloudHosts,targetAllowed}){
 if(!Array.isArray(removed)||removed.length!==1)return {status:'deferred'};
 const {worker:p,cost}=removed[0]??{};
 if(!starterOwned(p)||!Number.isFinite(cost)||cost<=0)return {status:'deferred'};
 const eligible=()=>allowed()&&host!=='home'&&!cloudHosts().includes(host)&&ns.serverExists(host)&&ns.hasRootAccess(host)&&targetAllowed(p.args[0]);
 try{
  if(!eligible()||ns.ps(host).some(x=>(canonical(x)===workerPath||remoteJobPath(canonical(x)))))return {status:'deferred'};
  const max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host),remote=ns.getScriptRam(workerPath,host),home=ns.getScriptRam(workerPath,'home');
  if(![max,used,remote,home].every(Number.isFinite)||used<0||max<used||remote!==cost||home!==cost||p.threads*cost>max-used||!eligible())return {status:'deferred'};
  if(ns.ps(host).some(x=>(canonical(x)===workerPath||remoteJobPath(canonical(x)))))return {status:'deferred'};
  const pid=ns.exec(workerPath,host,p.threads,...p.args);
  if(!Number.isSafeInteger(pid)||pid<=0)return {status:'failed'};
  const actual=ns.ps(host).filter(x=>canonical(x)===workerPath);
  return actual.length===1&&sameWorker({...p,pid},actual[0])?{status:'restored',pid}:{status:'unverified',pid};
 }catch{return {status:'failed'};}
}
export function remoteJobMatches(p,pid,args){
 return Number.isSafeInteger(pid)&&pid>0&&p?.pid===pid&&canonical(p)===jobPath&&p.threads===1&&JSON.stringify(p.args)===JSON.stringify(args);
}
export function stopRemoteJob(ns,host,pid,args){
 const rows=ns.ps(host).filter(p=>p.pid===pid);
 if(!rows.length)return true;
 if(rows.length!==1||!remoteJobMatches(rows[0],pid,args))return false;
 return ns.kill(pid)===true&&!ns.ps(host).some(p=>p.pid===pid);
}
