import {retryDelay} from './recovery-policy.js';
export const RUNTIME_KEY='supervisor-runtime';
export function createIncomeWatch({clock=Date.now,stallMs=600000}={}){
 let baseline=null,lastChange=null,earned=false;
 return (value,enabled,paused)=>{
  const now=clock();
  if(!enabled||paused||!Number.isFinite(value)||value<0){
   baseline=null;lastChange=null;earned=false;
   return {status:!enabled?'disabled':paused?'paused':'unavailable',idleMs:null};
  }
  if(baseline===null||value<baseline||lastChange>now){baseline=value;lastChange=now;earned=false;}
  else if(value>baseline){baseline=value;lastChange=now;earned=true;}
  const idleMs=now-lastChange;
  return {status:idleMs>=stallMs?'stalled':earned?'earning':'observing',idleMs};
 };
}
// Recover scheduling passes without replaying a purchase or worker stop.
// Pending schedule snapshots are persisted separately before further admission.
export function createTickGuard({clock=Date.now}={}){
 let failures=0,next=0,message=null;
 return run=>{
  const now=clock();
  if(now<next)return {events:[],status:'backoff',failures,next,message};
  try{
   const events=run(),recovered=failures>0;
   failures=0;next=0;message=null;
   return {events,status:'ok',failures,next,message,recovered};
  }catch(e){
   failures=Math.min(100,failures+1);next=now+retryDelay(failures);
   message=String(e).slice(0,500);
   return {events:[],status:'failed',failures,next,message};
  }
 };
}
export function readRuntimeStatus(record,processes,now=Date.now()){
 const d=record?.status==='active'?record.data:null;
 if(!Array.isArray(processes)||!Number.isFinite(now)||!d||!Number.isSafeInteger(d.pid)||d.pid<1||!Number.isFinite(d.at)||d.at>now||!Number.isFinite(d.interval)||d.interval<1000||now-d.at>Math.min(300000,Math.max(30000,2*d.interval+5000)))return null;
 const owners=processes.filter(p=>p.host==='home'&&String(p.filename).replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'));
 if(owners.length!==1||owners[0].pid!==d.pid||!['disabled','paused','unavailable','observing','earning','stalled'].includes(d.income?.status)||!(d.income.idleMs===null||Number.isFinite(d.income.idleMs)&&d.income.idleMs>=0)||!['ok','failed','backoff'].includes(d.tick?.status)||!Number.isSafeInteger(d.tick.failures)||d.tick.failures<0||d.tick.failures>100||!Number.isFinite(d.tick.next)||!(d.tick.message===null||typeof d.tick.message==='string'&&d.tick.message.length<=500))return null;
 if(d.tick.status==='ok'?(d.tick.failures!==0||d.tick.next!==0||d.tick.message!==null):(d.tick.failures<1||d.tick.next<=0||typeof d.tick.message!=='string'||!d.tick.message))return null;
 const idleKnown=['observing','earning','stalled'].includes(d.income.status);
 if(idleKnown!==(d.income.idleMs!==null))return null;
 return d;
}

/** Retain pending schedule snapshots until verified persistence succeeds.
 * A failed write pauses new admissions; it never replays a game mutation. */
export function createScheduleCheckpoint(persist){
 const pending=new Map();
 return {
  stage(key,data){pending.set(key,data);},
  async flush(){
   for(const [key,data] of pending){
    try{await persist(key,data);if(pending.get(key)===data)pending.delete(key);}
    catch(e){return (key+': '+String(e)).slice(0,500);}
   }
   return null;
  }
 };
}
