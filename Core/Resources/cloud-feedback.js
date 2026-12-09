import {freshRate,migrationFeedbackReady} from './spending-roi.js';
const norm=p=>String(p.filename).replace(/^\//,'');
const parentPath='Worker/Batch/batch-loop.js';
const managerPath='Manager/Hacking/cloud-batch-manager.js';
// A whole-fleet rate must cover every purchased host with an exact batch
// parent, not a mixture of starter/normal/idle capacity. PID changes matter.
export function fleetFeedbackIdentity(hosts,ramFor,processes){
 if(!Array.isArray(hosts)||!hosts.length||new Set(hosts).size!==hosts.length)return null;
 const rows=[],targets=new Set();let ram=0;
 for(const host of [...hosts].sort()){
  if(typeof host!=='string'||!host||host==='home')return null;
  const capacity=ramFor(host),ps=processes(host);
  const parents=ps.filter(p=>[parentPath,'Worker/Hacking/worker.js','worker.js','batch-loop.js'].includes(norm(p)));
  if(!Number.isFinite(capacity)||capacity<=0||parents.length!==1)return null;
  const p=parents[0],a=p.args;
  if(norm(p)!==parentPath||!Number.isSafeInteger(p.pid)||p.pid<=0||p.threads!==1||a?.length!==3||typeof a[0]!=='string'||!a[0]||a[1]!==14||!Number.isSafeInteger(a[2])||a[2]<1||a[2]>128||targets.has(a[0]))return null;
  targets.add(a[0]);rows.push([host,capacity,p.pid,...a]);ram+=capacity;
 }
 return Number.isFinite(ram)?{signature:JSON.stringify(rows),ram}:null;
}
export function trustedCloudRate(sample,identity,homeProcesses,now=Date.now()){
 if(!identity||!sample||sample.fleetSignature!==identity.signature||sample.ram!==identity.ram||!Number.isSafeInteger(sample.ownerPid)||sample.ownerPid<=0||!Number.isFinite(sample.windowMs)||sample.windowMs<20000||sample.windowMs>90000)return null;
 const owners=homeProcesses.filter(p=>norm(p)===managerPath&&p.args?.length===0);
 if(owners.length!==1||owners[0].pid!==sample.ownerPid)return null;
 return freshRate(sample,now,90000);
}
export function currentCloudRate(ns,sample,now=Date.now()){
 try{
  const identity=fleetFeedbackIdentity(ns.cloud.getServerNames(),h=>ns.getServerMaxRam(h),h=>ns.ps(h));
  return trustedCloudRate(sample,identity,ns.ps('home'),now);
 }catch{return null;}
}
// A bootstrap exemption applies only to the exact eligible first purchase.
export function chooseCloudInvestment(options,hostCount,coordinated,minimumRam=0){
 const viable=options.filter(o=>o.kind!=='buy'||(Number.isFinite(minimumRam)&&minimumRam>=0&&o.ram>=minimumRam));
 const bootstrap=coordinated&&hostCount===0?viable.filter(o=>o.kind==='buy').sort((a,b)=>a.cost-b.cost||a.ram-b.ram)[0]:null;
 return {best:bootstrap??viable[0]??null,bootstrap:Boolean(bootstrap)};
}

/** Both the exact measured fleet and the modeled assignment must still match. */
export function currentMigrationFeedback(ns,sample,signature,now=Date.now()){
 return currentCloudRate(ns,sample,now)>0&&migrationFeedbackReady(sample,signature,now);
}
