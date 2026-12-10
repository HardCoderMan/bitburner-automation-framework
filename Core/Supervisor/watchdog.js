import {readState,isLocked} from '../State/state.js';
import {legacyNames} from './recovery-policy.js';
import {fullSession} from '../Resources/engine.js';
export const WATCHDOG='Core/Supervisor/watchdog.js';
const SUP='Core/Supervisor/supervisor.js';
export const WATCHDOG_MIN_RAM=64;
const norm=p=>String(p.filename).replace(/^\//,'');
const managed=p=>Array.isArray(p.args)&&p.args.length===1&&p.args[0]==='--managed'&&Number.isSafeInteger(p.pid)&&p.pid>0&&p.threads===1;
export function watchdogMaintenance(processes){
 return processes.some(p=>{
  const name=norm(p),args=p.args;
  if(name==='Core/Supervisor/system.js')return !(Array.isArray(args)&&(args[0]==='status'||args.includes('--check')||args.includes('--dry-run')));
  if(/^Tools\/(Updater|Rollback|Installer)\//.test(name))return !(Array.isArray(args)&&args.some(a=>['--check','--dry-run','--list'].includes(a))&&!args.some(a=>['--apply','--setup'].includes(a)));
  return /^Core\/Bootstrap\/|^Booster\//.test(name)||name==='Manager/Augmentation/reset-manager.js'||name==='Manager/Augmentation/reset-resume.js'||legacyNames.has(name);
 });
}
export function watchdogProfile(record){
 const d=record?.data,e=d?.enabled;
 return record?.status==='active'&&e&&typeof e==='object'&&!Array.isArray(e)&&Object.values(e).every(x=>typeof x==='boolean')&&Object.values(e).some(Boolean)&&Array.isArray(d.stockArgs)&&d.stockArgs.every(x=>typeof x==='string');
}
// Only a previously observed, exact managed Supervisor authorizes recovery.
// No process kills, profile writes, reset calls, or purchase actions.
export function createWatchdogPolicy({graceMs=10000,stableMs=300000,maxAttempts=3}={}){
 let armed=false,missing=null,identity=null,healthySince=null,attempts=0,next=0;
 function observe({now,processes,profile,blocked=false,ramReady=false}){
  const supervisors=processes.filter(p=>norm(p)===SUP);
  const valid=supervisors.length===1&&managed(supervisors[0]);
  if(!watchdogProfile(profile)||supervisors.length>0&&!valid){armed=false;missing=null;identity=null;healthySince=null;return 'blocked';}
  if(blocked||watchdogMaintenance(processes)){
   // A maintenance action may remove the observed supervisor and finish
   // entirely between two samples. Require fresh post-maintenance evidence.
   armed=false;identity=null;missing=null;healthySince=null;return 'paused';
  }
  if(valid){
   const pid=supervisors[0].pid;
   if(identity!==pid||healthySince===null){identity=pid;healthySince=now;}
   if(now-healthySince>=stableMs){attempts=0;next=0;}
   armed=true;missing=null;return 'armed';
  }
  identity=null;healthySince=null;
  if(!armed)return 'unarmed';
  if(missing===null)missing=now;
  if(attempts>=maxAttempts)return 'exhausted';
  if(now-missing<graceMs||now<next)return 'waiting';
  if(!ramReady)return 'waiting-ram';
  return 'recover';
 }
 function attempted(now){attempts++;next=now+Math.min(60000,15000*2**(attempts-1));}
 return {observe,attempted,snapshot:()=>({armed,attempts,next})};
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--managed')return;
 const own=()=>ns.ps('home').filter(p=>norm(p)===WATCHDOG);
 if(own().length!==1||own()[0].pid!==ns.pid)return;
 ns.disableLog('ALL');
 const policy=createWatchdogPolicy();let last='';
 while(true){
  try{
   const processes=ns.ps('home'),watchers=processes.filter(p=>norm(p)===WATCHDOG);
   if(watchers.length!==1||!managed(watchers[0])||watchers[0].pid!==ns.pid)return;
   const profile=readState(ns,'system-profile');
   const blocked=fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
   const max=ns.getServerMaxRam('home'),used=ns.getServerUsedRam('home'),ram=ns.getScriptRam(SUP,'home');
   const ramReady=Number.isFinite(max)&&Number.isFinite(used)&&Number.isFinite(ram)&&max>=WATCHDOG_MIN_RAM&&used>=0&&ram>0&&max-used>=ram&&ns.fileExists(SUP,'home');
   const now=Date.now(),status=policy.observe({now,processes,profile,blocked,ramReady});
   if(status==='recover'){
    // No await between the latest process/lock/profile observation and exec.
    policy.attempted(now);
    const pid=ns.exec(SUP,'home',1,'--managed');
    ns.tprint('BAF Watchdog: Supervisor recovery attempt '+policy.snapshot().attempts+'/3 | '+(pid?'launched PID '+pid:'launch failed')+'; inspect baf health');
   }else if(status==='exhausted'&&last!==status)ns.tprint('BAF Watchdog: recovery attempts exhausted; inspect baf health and use baf restart if safe');
   else if(status==='waiting-ram'&&last!==status)ns.print('BAF Watchdog: waiting for Supervisor RAM');
   last=status;
  }catch(e){ns.tprint('BAF Watchdog: inspection failed; recovery disabled: '+String(e));return;}
  await ns.sleep(5000);
 }
}
