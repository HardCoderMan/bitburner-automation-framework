import {SCHEDULER_TARGETS} from './scheduler-targets.js';
import {resetEpoch} from '../State/state.js';
import {remoteRamAvailableToConsumer} from './remote-ram-lease.js';
// Shared game-process coordination. Only the managed Supervisor restarts services.
export const FULL_SERVICES = ['Manager/Hacking/scheduler.js','Manager/Hacking/cloud-batch-manager.js','Manager/Share/home-share-manager.js'];
export const FULL_WORKERS = ['Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Share/share-ram.js'];
const norm=s=>s.replace(/^\//,'');
export function fullSession(ns){
 for(const path of ['/BAF/rep-booster-state.txt','/BAF/xp-booster-state.txt']){
  if(!ns.fileExists(path,'home'))continue;
  try{if(JSON.parse(ns.read(path)).mode!=='adaptive')return true;}catch{return true;}
 }
 return false;
}
export function managedFullReady(ns){return ns.ps('home').some(p=>norm(p.filename)==='Core/Supervisor/supervisor.js'&&p.args.includes('--managed'))&&!ns.ps('home').some(p=>norm(p.filename)==='startup.js');}
// Recognize the existing BAF process protocols, not just filenames.
// Unknown invocations of these paths block full takeover before any kill.
const validPid=p=>Number.isSafeInteger(p.pid)&&p.pid>0;
const target=x=>typeof x==='string'&&x.length>0;
export function incomeStopPlan(ns,hosts){
 const unique=[...new Set(['home',...hosts])],services=[],parents=[],workers=[];
 for(const host of unique){
  const ps=ns.ps(host);
  const loops=ps.filter(p=>norm(p.filename)==='Worker/Batch/batch-loop.js');
  const ownedLoops=loops.filter(p=>validPid(p)&&p.args?.length===3&&target(p.args[0])&&
    p.args[1]===14&&Number.isSafeInteger(p.args[2])&&p.args[2]>=1&&p.args[2]<=128);
  for(const p of ps){
   const name=norm(p.filename),args=p.args;
   if(!FULL_SERVICES.includes(name)&&!FULL_WORKERS.includes(name))continue;
   let owned=false;
   if(FULL_SERVICES.includes(name))owned=host==='home'&&Array.isArray(args)&&args.length===0;
   else if(name==='Worker/Hacking/worker.js')owned=args?.length===2&&target(args[0])&&[7,14].includes(args[1]);
   else if(name==='Worker/Share/share-ram.js')owned=host==='home'&&args?.length===1&&args[0]==='baf-home-share';
   else if(name==='Worker/Batch/batch-loop.js')owned=ownedLoops.includes(p);
   else if(name==='Worker/Batch/batch-worker.js')owned=args?.length===5&&target(args[0])&&
    ['hack','grow','weaken'].includes(args[1])&&typeof args[3]==='string'&&
    ownedLoops.some(loop=>args[0]===loop.args[0]&&args[3].startsWith(loop.pid+':'));
   // REP share, manual share and unrelated worker invocations are not reclaimed.
   if(!owned||!validPid(p))return {ok:false,host,script:name};
   (FULL_SERVICES.includes(name)?services:name==='Worker/Batch/batch-loop.js'?parents:workers).push(p.pid);
  }
 }
 return {ok:true,pids:[...new Set([...services,...parents,...workers])]};
}
export function suspendIncome(ns,hosts){
 const plan=incomeStopPlan(ns,hosts);
 if(!plan.ok)throw Error('Unverified income process: '+plan.host+' '+plan.script);
 for(const pid of plan.pids)if(ns.isRunning(pid)&&!ns.kill(pid))throw Error('Cannot suspend PID '+pid);
}
// A failed or unverifiable write must never authorize takeover.
export async function persistBoosterSession(ns,path,session){
 const raw=JSON.stringify(session);
 await ns.write(path,raw,'w');
 if(ns.read(path)!==raw)throw Error('Booster recovery write verification failed');
}
export function availableBudget(cash,reserve,fraction){return Math.max(0,cash-reserve)*Math.max(0,Math.min(1,fraction));}

// Shared admission for cooperating boosters. Recheck after every awaited copy.
export function boosterHostEligible(ns,host,mode){
 if(!['adaptive','full'].includes(mode)||!ns.serverExists(host)||!ns.hasRootAccess(host))return false;
 if(host!=='home'&&!remoteRamAvailableToConsumer(ns,host))return false;
 return mode==='full'||!ns.cloud.getServerNames().includes(host);
}
export function incomeWorkerPresent(processes){
 const names=new Set(['worker.js','batch-loop.js','batch-worker.js','Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js']);
 return processes.some(p=>names.has(norm(p.filename)));
}

// Adaptive XP and income share one target ownership convention. The persistent
// reservation is published before XP workers launch, and income planners
// recheck it after yielding. Legacy/invalid active records fail closed.
export {SCHEDULER_TARGETS};
export function xpTargetReservation(ns){
 const path='/BAF/xp-booster-state.txt';
 if(!ns.fileExists(path,'home'))return {ok:true,target:null};
 try{
  const state=JSON.parse(ns.read(path));
  if(!state||!['adaptive','full'].includes(state.mode)||typeof state.target!=='string'||!state.target.length)return {ok:false,target:null};
  return {ok:true,target:state.target};
 }catch{return {ok:false,target:null};}
}
export function incomeTargets(ns,hosts){
 const result=new Set();
 for(const host of new Set(hosts)){
  if(!ns.serverExists(host)||!ns.hasRootAccess(host))continue;
  for(const p of ns.ps(host)){
   if(incomeWorkerPresent([p])&&typeof p.args?.[0]==='string'&&p.args[0].length)result.add(p.args[0]);
  }
 }
 return result;
}
export function adaptiveXpTargets(ns,hosts){
 return new Set([...SCHEDULER_TARGETS,...incomeTargets(ns,hosts)]);
}
export function incomeTargetAllowed(ns,target){
 const reservation=xpTargetReservation(ns);
 return reservation.ok&&reservation.target!==target;
}

// Recovery records are data, never arbitrary executable instructions.
// Existing managed sessions have empty legacy arrays; older compatible
// records can restore only the explicitly supported home managers.
export function boosterRecoveryPlan(state,kind){
 const allowed=kind==='rep'?['scheduler.js','cloud-batch-manager.js','startup.js']:
  kind==='xp'?['scheduler.js','cloud-batch-manager.js','startup.js','home-share-manager.js']:null;
 if(!allowed||!state||!['adaptive','full'].includes(state.mode))throw Error('Invalid booster recovery record');
 const rows=kind==='rep'?state.managers:state.processes;
 if(!Array.isArray(rows)||rows.length>64||(state.mode==='adaptive'&&rows.length))throw Error('Invalid booster recovery list');
 const seen=new Set();
 for(const p of rows){
  if(!p||!allowed.includes(p.filename)||(kind==='xp'?p.host!=='home':p.host!==undefined&&p.host!=='home')||
   !Number.isSafeInteger(p.threads)||p.threads<1||!Array.isArray(p.args)||
   p.args.some(a=>!(typeof a==='string'||typeof a==='boolean'||typeof a==='number'&&Number.isFinite(a))))throw Error('Invalid booster recovery entry');
  const key=JSON.stringify([p.filename,p.args]);if(seen.has(key))throw Error('Duplicate booster recovery entry');seen.add(key);
 }
 return rows.map(p=>({...p,host:'home'})).sort((a,b)=>Number(a.filename==='startup.js')-Number(b.filename==='startup.js'));
}
export function preflightBoosterRecovery(ns,state,kind){
 const plan=boosterRecoveryPlan(state,kind);
 if(plan.length&&ns.ps('home').some(p=>norm(p.filename)==='Core/Supervisor/supervisor.js'))throw Error('Legacy booster restore conflicts with BAF Supervisor');
 for(const p of plan){
  const ram=ns.getScriptRam(p.filename,'home');
  if(!ns.fileExists(p.filename,'home')||!Number.isFinite(ram)||ram<=0)throw Error('Missing recovery script: '+p.filename);
 }
 return plan;
}

// Reports distinguish observed benefit from causal attribution. Never use a
// failed recovery or absent steady-state sample as a successful session.
export function boosterReport(kind,mode,started,ended,restored,metrics){
 if(!['rep','xp'].includes(kind)||!['adaptive','full'].includes(mode)||!Number.isFinite(started)||!Number.isFinite(ended)||ended<started||typeof restored!=='boolean')throw Error('Invalid booster report');
 return {kind,mode,started,ended,durationSeconds:(ended-started)/1000,recovery:restored?'restored':'pending',metrics};
}
export async function writeBoosterReport(ns,report){
 const path='/BAF/'+report.kind+'-booster-report.txt',raw=JSON.stringify(report,null,2);
 await ns.write(path,raw,'w');
 if(ns.read(path)!==raw)throw Error('Booster report write verification failed');
}
export function repBenefit(baseline,samples){
 const valid=samples.filter(x=>Number.isFinite(x.gain));
 return {baselineShare:baseline,steadySamples:valid.length,meanGainPercent:valid.length?valid.reduce((a,x)=>a+x.gain,0)/valid.length:null};
}
export function xpBenefit(before,after,seconds,levelBefore,levelAfter){
 const delta=Number.isFinite(before)&&Number.isFinite(after)&&after>=before?after-before:null;
 return {totalXpDelta:delta,totalXpPerSecond:delta!==null&&Number.isFinite(seconds)&&seconds>0?delta/seconds:null,levelBefore,levelAfter,attribution:'All hacking XP sources; not isolated booster gain'};
}

// Only sessions started under a managed Supervisor in this exact reset epoch
// qualify. Legacy and ambiguous snapshots remain manual recovery cases.
export function boosterRecoveryIdentity(ns){
 if(!managedFullReady(ns))return null;
 return {version:1,pid:ns.pid,epoch:resetEpoch(ns)};
}
const BOOSTER_PATHS={rep:'Booster/Rep/rep-booster.js',xp:'Booster/Hacker/hacker-booster.js'};
export function orphanBoosterPlan(ns){
 const present=Object.keys(BOOSTER_PATHS).filter(kind=>ns.fileExists('/BAF/'+kind+'-booster-state.txt','home'));
 if(present.length!==1)return null;
 const home=ns.ps('home');
 if(home.some(p=>Object.values(BOOSTER_PATHS).includes(norm(p.filename))||/^(Tools\/(Updater|Rollback|Installer)\/|Core\/Supervisor\/system\.js$)/.test(norm(p.filename))))return null;
 if(['rep-booster-state.txt','xp-booster-state.txt'].some(p=>ns.fileExists(p,'home')))return null;
 const kind=present[0];
 try{
  const state=JSON.parse(ns.read('/BAF/'+kind+'-booster-state.txt')),identity=state.automaticRecovery,epoch=resetEpoch(ns);
  if(identity?.version!==1||!Number.isSafeInteger(identity.pid)||identity.pid<=0||home.some(p=>p.pid===identity.pid)||
    !identity.epoch||Object.keys(epoch).some(k=>identity.epoch[k]!==epoch[k])||boosterRecoveryPlan(state,kind).length!==0)return null;
  if(kind==='xp'&&(!Number.isFinite(state.goal)||state.goal<1||typeof state.target!=='string'||!state.target))return null;
  return {kind,script:BOOSTER_PATHS[kind],key:kind+':'+identity.pid+':'+epoch.lastAugReset};
 }catch{return null;}
}
// Three attempts per orphan identity per Supervisor lifetime, at most one per
// 30 seconds. Never restart the booster itself or replay legacy managers.
export function createOrphanRecovery({clock=Date.now}={}){
 let key=null,attempts=0,next=0;
 return (ns,allowed)=>{
  if(!allowed)return null;
  const plan=orphanBoosterPlan(ns);
  if(!plan)return null;
  if(plan.key!==key){key=plan.key;attempts=0;next=0;}
  if(attempts>=3||clock()<next)return null;
  attempts++;next=clock()+30000;
  let pid=0;
  try{if(ns.fileExists(plan.script,'home'))pid=ns.exec(plan.script,'home',1,'--restore');}catch{}
  return {kind:plan.kind,pid,attempts};
 };
}
