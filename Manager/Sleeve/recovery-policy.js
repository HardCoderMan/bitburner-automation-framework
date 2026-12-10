export function validSleeve(s){return !!s&&[s.shock,s.sync].every(Number.isFinite)&&s.shock>=0&&s.shock<=100&&s.sync>=0&&s.sync<=100;}
export function healthySleeve(s){return validSleeve(s)&&s.shock===0&&s.sync===100;}
export function recoveryPlan(sleeves){return sleeves.map((s,i)=>({i,task:!validSleeve(s)?null:s.shock>0?'shock':s.sync<100?'sync':null})).filter(x=>x.task);}
// Recovery and synchronization complete automatically in game v3.0.2.
 // Preserve an already running recovery task rather than resetting its work.
export function reconcileRecovery(api,sleeves,permitted=()=>true){
 let started=0,continuing=0,rejected=0;
 for(const {i} of recoveryPlan(sleeves)){
  const fresh=api.getSleeve(i);
  const step=recoveryPlan([fresh])[0];if(!step)continue;
  const expected=step.task==='shock'?'RECOVERY':'SYNCHRO';
  const current=api.getTask(i);
  if(current?.type===expected){continuing++;continue;}
  if(!permitted())break;
  const ok=step.task==='shock'?api.setToShockRecovery(i):api.setToSynchronize(i);
  if(ok===true&&api.getTask(i)?.type===expected)started++;else {rejected++;break;}
 }
 return {started,continuing,rejected};
}
