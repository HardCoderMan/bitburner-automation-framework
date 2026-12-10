// Observational, reset-scoped supervisor admission telemetry. Never authorizes launches.
export const ADMISSION_KEY='supervisor-admission';
const norm=s=>String(s).replace(/^\//,'');
export function waitingRam(record,processes,now=Date.now()){
 const d=record?.status==='active'?record.data:null;
 if(!d||!Number.isSafeInteger(d.pid)||d.pid<1||!Number.isFinite(d.time)||!Number.isFinite(d.interval)||d.interval<1000||d.time>now||now-d.time>Math.min(300000,Math.max(30000,2*d.interval+5000))||!Array.isArray(d.waiting)||d.waiting.some(x=>typeof x!=='string'||!/^[a-z][a-z0-9-]*$/.test(x)))return [];
 const supervisors=processes.filter(p=>p.host==='home'&&norm(p.filename)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'));
 return supervisors.length===1&&supervisors[0].pid===d.pid?[...new Set(d.waiting)]:[];
}
export function createAdmissionReporter(){
 let waiting=new Set();
 return events=>{
  const next=new Set(events.filter(e=>e.status==='wait-ram').map(e=>e.id));
  const output=events.filter(e=>e.status!=='wait-ram'||!waiting.has(e.id));
  waiting=next;
  return {waiting:[...next].sort(),output};
 };
}

const queueReasons=new Set(['ram','buyer','burst','fallback','player-work']);
export function queuedAdmissions(record,processes,now=Date.now()){
 const d=record?.status==='active'?record.data:null;
 if(!d||!Number.isSafeInteger(d.pid)||d.pid<1||!Number.isFinite(d.time)||!Number.isFinite(d.interval)||d.interval<1000||d.time>now||now-d.time>Math.min(300000,Math.max(30000,2*d.interval+5000))||!Array.isArray(d.queue)||d.queue.length>128)return [];
 const owners=processes.filter(p=>p.host==='home'&&norm(p.filename)==='Core/Supervisor/supervisor.js');
 if(owners.length!==1||owners[0].pid!==d.pid||owners[0].args?.length!==1||owners[0].args[0]!=='--managed')return [];
 const seen=new Set(),out=[];
 for(const q of d.queue){
  if(!q||typeof q.id!=='string'||! /^[a-z][a-z0-9-]*$/.test(q.id)||seen.has(q.id)||!queueReasons.has(q.reason)||!Number.isFinite(q.since)||q.since<0||q.since>d.time)return [];
  seen.add(q.id);out.push({...q});
 }
 return out;
}
