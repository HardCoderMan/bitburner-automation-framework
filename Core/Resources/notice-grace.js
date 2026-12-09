import {readState,writeState} from '../State/state.js';
// A transient shortage while the Supervisor schedules a buyer is not a failure.
export const NOTICE_GRACE_MS=120000;
export function graceDecision(record,id,auto,now){
 if(!['active','missing','stale'].includes(record.status))return {defer:true};
 const old=record.status==='active'?record.data:null;
 if(id===null||!auto)return {defer:false,...(old?.id!=null?{next:{id:null,since:now}}:{})};
 if(old?.id!==id||!Number.isFinite(old.since)||old.since>now)return {defer:true,next:{id,since:now}};
 return {defer:now-old.since<NOTICE_GRACE_MS};
}
export async function deferManualNotice(ns,key,id,auto,now=Date.now()){
 const d=graceDecision(readState(ns,key),id,auto,now);
 if(d.next)await writeState(ns,key,d.next);
 return d.defer;
}
