import {planWorkerPlacement,canHandoff} from '../Resources/placement.js';
import {rootPlan,discover} from '../../Manager/Root/root-manager.js';
import {legacyNames,maintenanceActive} from '../Supervisor/recovery-policy.js';
import {isLocked,readState,writeState} from '../State/state.js';
import {homeUpgradeOpportunity} from '../Resources/growth-policy.js';
import {cashCapacity} from '../Resources/resources.js';
import {fullSession} from '../Resources/engine.js';
import {loadConfig} from '../Config/config.js';
export const BOOT='Core/Bootstrap/bootstrap.js',WORKER='Worker/Hacking/worker.js',TARGET='n00dles',SYSTEM='Core/Supervisor/system.js',SUP='Core/Supervisor/supervisor.js';
const norm=s=>String(s).replace(/^\//,'');
export const ownsBootstrap=p=>norm(p.filename)===WORKER&&p.args?.length===2&&p.args[0]===TARGET&&p.args[1]==='bootstrap';
export function bootstrapConflict(processes,self){
 return processes.some(p=>p.pid!==self&&!ownsBootstrap(p)&&(legacyNames.has(norm(p.filename))||/^(Core\/Supervisor\/|Core\/Bootstrap\/|Manager\/|Booster\/|Worker\/|Tools\/(?:Installer|Updater|Rollback)\/)/.test(norm(p.filename))));
}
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
 if(ns.args.length&&!(ns.args.length===1&&ns.args[0]==='--stop'))return ns.tprint('Usage: run /'+BOOT+' [--stop]');
 const all=()=>discover(ns).filter(h=>ns.hasRootAccess(h)).flatMap(h=>ns.ps(h));
 const allowed=()=>!bootstrapConflict(all(),ns.pid)&&!maintenanceActive(ns.ps('home'))&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return ns.tprint('Bootstrap blocked by other automation or safety lock');
 if(ns.args[0]==='--stop'){
  for(const p of all().filter(ownsBootstrap))if(!ns.kill(p.pid))return ns.tprint('Bootstrap stop failed: '+p.pid);
  return ns.tprint('Bootstrap workers stopped');
 }
 const ram=ns.getScriptRam(WORKER,'home');
 if(!(ram>0)||!ns.fileExists(WORKER,'home'))return ns.tprint('Worker missing; install BAF');
 ns.disableLog('ALL');
 let retryAt=0,notifiedRam=null;
 ns.tprint('BAF bootstrap active; remote workers, automatic managed handoff when RAM permits. Manual RAM advice; no purchases.');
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
  const max=ns.getServerMaxRam('home'),free=max-ns.getServerUsedRam('home');
  let reserve;try{const cfg=loadConfig(ns);reserve=Math.min(cfg.resources.homeReserveGb,max*.1);
   // Optional API guards also preserve compatibility with minimal test mocks.
   if(typeof ns.getServerMoneyAvailable==='function'&&typeof ns.alert==='function'&&notifiedRam!==max){const cash=ns.getServerMoneyAvailable('home'),r=homeUpgradeOpportunity(max,cash,cashCapacity(cash,cfg).reserve,ns.getResetInfo().currentNode);if(r?.affordable){const old=readState(ns,'home-growth-notice');if(['missing','stale'].includes(old.status)||(old.status==='active'&&old.data?.ram!==max)){await writeState(ns,'home-growth-notice',{ram:max,estimatedCost:r.cost});ns.alert('BAF: Enough cash for estimated Home RAM '+max+' -> '+r.next+' GB upgrade (catch{ns.tprint('BAF bootstrap: invalid configuration; handoff paused');await ns.sleep(15000);continue;}
  if(Date.now()>=retryAt&&allowed()&&canHandoff({max,free,bootstrap:cost(BOOT),system:cost(SYSTEM),supervisor:cost(SUP),scheduler:cost('Manager/Hacking/scheduler.js'),root:cost('Manager/Root/root-manager.js'),commands:Math.max(cost('Core/Commands/commands.js'),cost('Core/Diagnostics/health.js'),cost(SYSTEM),reserve)})){
   retryAt=Date.now()+60000;
   const pid=ns.exec(SYSTEM,'home',1,'start','--bootstrap-handoff');
   if(pid){
    while(ns.isRunning(pid))await ns.sleep(1000);
    if(ns.ps('home').some(p=>norm(p.filename)===SUP&&p.args?.includes('--managed')))return ns.tprint('BAF bootstrap handed off to managed Supervisor');
   }
  }
  await ns.sleep(15000);
 }
}
+Math.ceil(r.cost)+'). City > technology vendor; verify actual quote. Bootstrap will detect the upgrade.');}notifiedRam=max;}}
  }catch{ns.tprint('BAF bootstrap: invalid configuration; handoff paused');await ns.sleep(15000);continue;}
  if(Date.now()>=retryAt&&allowed()&&canHandoff({max,free,bootstrap:cost(BOOT),system:cost(SYSTEM),supervisor:cost(SUP),scheduler:cost('Manager/Hacking/scheduler.js'),root:cost('Manager/Root/root-manager.js'),commands:Math.max(cost('Core/Commands/commands.js'),cost('Core/Diagnostics/health.js'),cost(SYSTEM),reserve)})){
   retryAt=Date.now()+60000;
   const pid=ns.exec(SYSTEM,'home',1,'start','--bootstrap-handoff');
   if(pid){
    while(ns.isRunning(pid))await ns.sleep(1000);
    if(ns.ps('home').some(p=>norm(p.filename)===SUP&&p.args?.includes('--managed')))return ns.tprint('BAF bootstrap handed off to managed Supervisor');
   }
  }
  await ns.sleep(15000);
 }
}
