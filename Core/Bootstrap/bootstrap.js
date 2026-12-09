import {bootstrapFlags} from './options.js';
import {planWorkerPlacement,canHandoff} from '../Resources/placement.js';
import {rootPlan,discover} from '../Resources/root-plan.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {isLocked,readState,writeState} from '../State/state.js';
import {homeUpgradeOpportunity} from '../Resources/growth-policy.js';
import {cashCapacity} from '../Resources/resources.js';
import {portStep} from '../Resources/program-priority.js';
import {advisePort} from '../Resources/program-advice.js';
import {singularityAccess} from '../Capabilities/access.js';
import {fullSession} from '../Resources/engine.js';
import {loadConfig} from '../Config/config.js';
export const BOOT='Core/Bootstrap/bootstrap.js',SYSTEM='Core/Supervisor/system.js',SUP='Core/Supervisor/supervisor.js';
const norm=s=>String(s).replace(/^\//,'');
const SEED='Core/Bootstrap/cloud-seed.js',STOP='Core/Bootstrap/stop-workers.js';
import {ownsBootstrap,bootstrapConflict,WORKER,TARGET} from './ownership.js';
export {ownsBootstrap,bootstrapConflict,WORKER,TARGET};
export function bootstrapRows(ns,hosts){
 return hosts.filter(h=>h!=='home'&&ns.hasRootAccess(h)).map(host=>({host,rooted:ns.hasRootAccess(host),max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),reserve:0,occupied:ns.ps(host).some(p=>norm(p.filename)===WORKER)}));
}
export async function deployBootstrap(ns,host,ram,allowed){
 if(!allowed()||!ns.hasRootAccess(host)||ns.ps(host).some(p=>norm(p.filename)===WORKER))return 0;
 if(!await ns.scp(WORKER,host,'home'))return 0;
 if(!allowed()||!ns.hasRootAccess(host)||ns.ps(host).some(p=>norm(p.filename)===WORKER)||ns.getScriptRam(WORKER,host)!==ram)return 0;
 const row=planWorkerPlacement(bootstrapRows(ns,[host]),ram)[0];
 return row?ns.exec(WORKER,host,row.threads,TARGET,'bootstrap'):0;
}
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('Run on home');
 const stop=ns.args.length===1&&ns.args[0]==='--stop',flags=bootstrapFlags(ns.args);
 if(!stop&&!flags)return ns.tprint('Usage: run /'+BOOT+' [--invest] [--advanced] or --stop');
 const all=()=>discover(ns).filter(h=>ns.hasRootAccess(h)).flatMap(h=>ns.ps(h));
 const allowed=()=>!bootstrapConflict(all(),ns.pid)&&!maintenanceActive(ns.ps('home'))&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return ns.tprint('Bootstrap blocked by other automation or safety lock');
 if(stop){
  if(!ns.fileExists(STOP,'home')||ns.getScriptRam(STOP,'home')>ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+ns.getScriptRam(BOOT,'home'))return ns.tprint('Bootstrap stop helper cannot fit');
  return ns.spawn(STOP,{threads:1,spawnDelay:0});
 }
 const ram=ns.getScriptRam(WORKER,'home');
 if(!(ram>0)||!ns.fileExists(WORKER,'home'))return ns.tprint('Worker missing; install BAF');
 ns.disableLog('ALL');
 let retryAt=0,notifiedRam=null;
 ns.tprint('BAF bootstrap active; remote workers, automatic managed handoff when RAM permits. Manual RAM advice; optional bounded cloud seed with --invest.');
 while(true){
  if(!allowed())return ns.tprint('Bootstrap paused by conflict or safety lock; inspect before restarting');
  const plan=rootPlan(ns);
  for(const h of plan.eligible){
   if(!allowed())return;
   try{for(const [,open] of plan.tools)open(h);ns.nuke(h);}catch{}
  }
  if(ns.hasRootAccess(TARGET)&&ns.getHackingLevel()>=ns.getServerRequiredHackingLevel(TARGET)){
   for(const {host} of planWorkerPlacement(bootstrapRows(ns,plan.hosts),ram))await deployBootstrap(ns,host,ram,allowed);
  }
  const cost=p=>ns.getScriptRam(p,'home');
  const max=ns.getServerMaxRam('home');
  let reserve;try{const cfg=loadConfig(ns);reserve=Math.min(cfg.resources.homeReserveGb,max*.1);
   if(typeof ns.getServerMoneyAvailable==='function'&&typeof ns.alert==='function'&&notifiedRam!==max){const cash=ns.getServerMoneyAvailable('home'),r=homeUpgradeOpportunity(max,cash,cashCapacity(cash,cfg).reserve,ns.getResetInfo().currentNode);if(r?.affordable){const old=readState(ns,'home-growth-notice');if(['missing','stale'].includes(old.status)||(old.status==='active'&&old.data?.ram!==max)){await writeState(ns,'home-growth-notice',{ram:max,estimatedCost:r.cost});ns.alert(`BAF: Enough cash for estimated Home RAM ${max} -> ${r.next} GB upgrade ($${Math.ceil(r.cost)}). City > technology vendor; verify actual quote. Bootstrap will detect the upgrade.`);}notifiedRam=max;}}
  }catch{ns.tprint('BAF bootstrap: invalid configuration; handoff paused');await ns.sleep(15000);continue;}
  // Program access precedes the cloud seed; keep purchases in isolated phases.
  if(allowed()&&typeof ns.hasTorRouter==='function'&&typeof ns.alert==='function'){
   try{
    const cfg=loadConfig(ns),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,step=portStep(ns);
    if(step){
     const script=step.kind==='tor'?'Core/Bootstrap/tor-step.js':'Core/Bootstrap/port-step.js';
     const programRetryRecord=readState(ns,'bootstrap-program-attempt'),due=['missing','stale'].includes(programRetryRecord.status)||(programRetryRecord.status==='active'&&(programRetryRecord.data?.id!==step.id||(Number.isFinite(programRetryRecord.data?.at)&&Date.now()-programRetryRecord.data.at>=300000)));
     const phaseRam=cost(script);
     if((flags.invest||flags.advanced)&&due&&available>=step.cost&&singularityAccess(ns)===true&&ns.fileExists(script,'home')&&phaseRam>0&&phaseRam<=max-ns.getServerUsedRam('home')+cost(BOOT)&&allowed())return ns.spawn(script,{threads:1,spawnDelay:0},...ns.args);
     await advisePort(ns,step,available);
    }
   }catch(e){ns.tprint('BAF PROGRAMS | Advice unavailable: '+String(e));}
  }
  // Re-sample after awaited advice/state writes; stale capacity must not authorize handoff.
  const currentMax=ns.getServerMaxRam('home'),currentFree=currentMax-ns.getServerUsedRam('home');
  if(Date.now()>=retryAt&&allowed()&&canHandoff({max:currentMax,free:currentFree,bootstrap:cost(BOOT),system:cost(SYSTEM),supervisor:cost(SUP),scheduler:cost('Manager/Hacking/scheduler.js'),root:cost('Manager/Root/root-manager.js'),commands:Math.max(cost('Core/Commands/commands.js'),cost('Core/Diagnostics/health.js'),cost(SYSTEM),reserve)})){
   retryAt=Date.now()+60000;
   const pid=ns.exec(SYSTEM,'home',1,'start','--bootstrap-handoff');
   if(pid){
    while(ns.ps('home').some(p=>p.pid===pid))await ns.sleep(1000);
    if(ns.ps('home').some(p=>norm(p.filename)===SUP&&p.args?.includes('--managed')))return ns.tprint('BAF bootstrap handed off to managed Supervisor');
   }
  }
  if(flags.invest&&allowed()&&ns.fileExists(SEED,'home')&&ns.getServerMoneyAvailable('home')>=1e6){
   const previous=readState(ns,'bootstrap-cloud-seed');
   const due=['missing','stale'].includes(previous.status)||(previous.status==='active'&&previous.data?.done===false&&Number.isFinite(previous.data.at)&&Date.now()-previous.data.at>=60000);
   const phaseRam=cost(SEED),available=max-ns.getServerUsedRam('home')+cost(BOOT);
   if(due&&phaseRam>0&&phaseRam<=available)return ns.spawn(SEED,{threads:1,spawnDelay:0},...ns.args);
  }
  // Advice runs as a bounded sequential phase; do not import expensive APIs into bootstrap.
  const factionPhase='Core/Bootstrap/faction-advice.js',factionRecord=readState(ns,'faction-advice');
  if(allowed()&&ns.fileExists(factionPhase,'home')&&(['missing','stale'].includes(factionRecord.status)||(factionRecord.status==='active'&&Number.isFinite(factionRecord.data?.at)&&Date.now()-factionRecord.data.at>=120000))){
   const phaseRam=cost(factionPhase);
   if(phaseRam>0&&phaseRam<=max-ns.getServerUsedRam('home')+cost(BOOT))return ns.spawn(factionPhase,{threads:1,spawnDelay:0},...ns.args);
  }
  await ns.sleep(15000);
 }
}
