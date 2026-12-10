// Explicit allowlist: never migrate a manager's mutation or Home-only state.
export const REMOTE_ADVICE_BROKER='Manager/Faction/remote-advice.js';
export const REMOTE_ADVICE_JOB='Worker/Faction/advice-job.js';
export const CONTRACT_BROKER='Manager/Contract/contract-broker.js';
export const CONTRACT_JOB='Worker/Contract/contract-job.js';
export const remoteBrokerPath=p=>[CONTRACT_BROKER,REMOTE_ADVICE_BROKER].includes(String(p).replace(/^\//,''));
export const remoteJobPath=p=>[CONTRACT_JOB,REMOTE_ADVICE_JOB].includes(String(p).replace(/^\//,''));
export const moduleFallback=m=>m?.id==='faction-advice'&&m.script==='Manager/Faction/faction-advice.js'&&m.kind==='periodic'&&m.args?.length===1&&m.args[0]==='--once'?REMOTE_ADVICE_BROKER:null;
export function chooseModulePlacement(m,primaryRam,capacity,fallbackRam,available){
 if(!Number.isFinite(primaryRam)||primaryRam<=0||!Number.isFinite(capacity)||capacity<0)return null;
 if(primaryRam<=capacity)return {script:m.script,ram:primaryRam,args:m.args,remote:false};
 const fallback=moduleFallback(m);
 if(!fallback||available!==true||!Number.isFinite(fallbackRam)||fallbackRam<=0||fallbackRam>=primaryRam||fallbackRam>capacity)return null;
 return {script:fallback,ram:fallbackRam,args:['--once'],remote:true};
}

// This is an explicit policy inventory, not a claim that every Home-bound
// module is inherently impossible to migrate. Only reviewed protocols move.
const homeState=new Set(['telemetry','watchdog','hacking','batch','share','root','notes','home-growth']);
const mutations=new Set(['backdoor','faction-join','home-auto-ram','programs','program-create','hacknet','hacknet-seed','gang','corporation','bladeburner','sleeve','stanek','faction','cloud','cloud-seed','stock','darknet','aug-purchase','aug-reset']);
export function placementPolicy(m){
 if(moduleFallback(m))return {mode:'HOME_FIRST_REMOTE_FREE',broker:REMOTE_ADVICE_BROKER,job:REMOTE_ADVICE_JOB,reason:'Reviewed read-only snapshot; Home publishes'};
 if(m.id==='contracts'||m.id==='contracts-remote')return {mode:'HOME_FIRST_CONTRACT_BROKER',broker:CONTRACT_BROKER,job:CONTRACT_JOB,reason:'Existing contract-specific guarded dispatch'};
 if(m.kind==='manual')return {mode:'MANUAL',reason:'Explicit command; not automatically placed'};
 if(homeState.has(m.id))return {mode:'HOME_PINNED',reason:'Current Home ownership, state or control-plane protocol'};
 if(mutations.has(m.id))return {mode:'HOME_PINNED',reason:'Current mutation and safety admission protocol; migration not reviewed'};
 return {mode:'UNCLASSIFIED',reason:'No reviewed placement policy'};
}
const quote=n=>Number.isFinite(n)&&n>0?n:null;
export function placementAudit(modules,quotes,network,cloudHosts,homeCapacity,{brokerBusy=false}={}){
 const cloud=new Set(cloudHosts),capacity=Number.isFinite(homeCapacity)&&homeCapacity>=0?homeCapacity:null;
 const remote=network.filter(r=>r.host!=='home'&&!cloud.has(r.host)&&[r.max,r.used].every(Number.isFinite)&&r.used>=0&&r.max>=r.used&&Array.isArray(r.processes)&&!r.processes.some(p=>remoteJobPath(p.filename)));
 return modules.map(m=>{
  const policy=placementPolicy(m),primaryRam=quote(quotes[m.script]),brokerRam=quote(quotes[policy.broker]),jobRam=quote(quotes[policy.job]);
  const primary=m.id==='contracts-remote'?quote(quotes['Manager/Contract/contract-solver.js']):primaryRam;
  const saving=primary!==null&&brokerRam!==null?primary-brokerRam:null;
  const fits=jobRam===null?null:remote.filter(r=>r.max-r.used>=jobRam).length;
  let readiness='NOT_APPLICABLE';
  if(policy.broker){
   readiness=primary===null||brokerRam===null||jobRam===null||capacity===null?'UNKNOWN_RAM':saving<=0?'NO_HOME_RAM_SAVING':primary<=capacity?'HOME_FITS':brokerRam>capacity?'BROKER_DOES_NOT_FIT':brokerBusy?'BROKER_BUSY':fits>0?'FREE_REMOTE_CANDIDATE':policy.mode==='HOME_FIRST_CONTRACT_BROKER'?'NO_FREE_REMOTE_HOST_RECLAIM_NOT_EVALUATED':'NO_FREE_REMOTE_HOST';
  }
  return {id:m.id,...policy,primaryRam:primary,brokerRam,jobRam,homeSavingGb:saving,freeRemoteHosts:fits,readiness};
 });
}

// Common process protocol for both remote workers. Exactly one broker and
// one managed Supervisor must be visible; a second identity is not permission.
export function remoteOwnerPresent(processes,pid,expectedBroker){
 if(!Array.isArray(processes)||!Number.isSafeInteger(pid)||pid<=0||!remoteBrokerPath(expectedBroker))return false;
 const norm=p=>String(p?.filename??'').replace(/^\//,'');
 const owners=processes.filter(p=>remoteBrokerPath(norm(p))),sup=processes.filter(p=>norm(p)==='Core/Supervisor/supervisor.js');
 return owners.length===1&&owners[0].pid===pid&&norm(owners[0])===expectedBroker&&owners[0].args?.length===1&&owners[0].args[0]==='--once'&&sup.length===1&&sup[0].args?.length===1&&sup[0].args[0]==='--managed';
}
