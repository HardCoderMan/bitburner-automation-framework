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
