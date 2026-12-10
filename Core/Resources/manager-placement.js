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
  const ambiguous=processes.some(p=>typeof p.filename==='string'&&p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&!starterOwned(p));
  const costs=own.map(p=>ns.getScriptRam(p.filename,host));
  const reclaim=new Set(own.map(p=>p.pid)).size!==own.length||costs.some(r=>!Number.isFinite(r)||r<=0)?NaN:ambiguous?0:own.reduce((sum,p,i)=>sum+p.threads*costs[i],0);
  return {host,rooted,cloud:false,max,used,reclaim,own};
 });
}
// Revalidate the host and ownership before each synchronous mutation.
// The caller supplies its live lease and policy guard.
export function prepareRemoteCapacity(ns,host,required,{allowed,cloudHosts}){
 const eligible=()=>allowed()&&!cloudHosts().includes(host)&&ns.serverExists(host)&&ns.hasRootAccess(host);
 if(!eligible())return {ok:false,reason:'blocked'};
 const live=managerPlacement(remoteHostRows(ns,[host],cloudHosts()),required)[0];
 if(!live)return {ok:false,reason:'capacity'};
 let reclaimed=0;
 const fresh=()=>{if(!eligible())return null;return managerPlacement(remoteHostRows(ns,[host],cloudHosts()),required)[0]??null;};
 for(const p of live.own){
  const current=fresh();
  if(!current)return {ok:false,reason:'capacity changed',reclaimed};
  if(current.max-current.used>=required)break;
  if(current.reclaim<=0||current.own.filter(x=>sameWorker(x,p)).length!==1||!eligible()||!ns.kill(p.pid))return {ok:false,reason:'ownership changed',reclaimed};
  reclaimed++;
 }
 const final=fresh();
 if(!final||final.max-final.used<required)return {ok:false,reason:'capacity changed',reclaimed};
 return {ok:true,reclaimed};
}
