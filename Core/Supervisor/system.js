import {bootstrapFlags} from '../Bootstrap/options.js';
import {bootstrapHealth,bootstrapHealthMessage} from '../Bootstrap/ownership.js';
import {ADMISSION_KEY,waitingRam,queuedAdmissions} from './admission-status.js';
import {moduleRows} from '../UI/console-model.js';
import {fullSession} from '../Resources/engine.js';
import {maintenanceActive} from './recovery-policy.js';
import {sameManagerEntry} from '../Resources/advanced-entrypoints.js';
import {REMOTE_ADVICE_BROKER,REMOTE_ADVICE_JOB} from '../Resources/module-placement.js';
import {MODULES} from '../Registry/modules.js';
import {readState,writeState,isLocked} from '../State/state.js';
import {createLogger} from '../Logger/logger.js';
import {collectAutomationCapabilities} from '../Capabilities/capabilities.js';
const SUP='Core/Supervisor/supervisor.js';
const BOOT='Core/Bootstrap/bootstrap.js';
const WATCHDOG='Core/Supervisor/watchdog.js';
const bootstrapWorker=p=>p.filename==='Worker/Hacking/worker.js'&&p.args?.length===2&&p.args[0]==='n00dles'&&p.args[1]==='bootstrap';
const LEGACY=['startup.js','root-manager.js','note-scanner.js','contract-solver.js','hacknet-manager.js','cloud-manager.js','scheduler.js','cloud-batch-manager.js','stock-manager.js','home-share-manager.js'];
const OLD_WORK=['worker.js','batch-loop.js','batch-worker.js','share-ram.js'];
const NEW_WORK=['Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Share/share-ram.js','Worker/Contract/contract-job.js',REMOTE_ADVICE_JOB];
const norm=s=>s.replace(/^\//,'');
export const PROGRESSION_MODULES = ['gang','corporation','bladeburner','sleeve','stanek','faction','faction-join'];
export function profileFor(args){const enabled=Object.fromEntries(MODULES.filter(m=>m.kind!=='manual'&&!['watchdog','telemetry'].includes(m.id)).map(m=>[m.id,!['stock','cloud','cloud-seed','home-auto-ram','hacknet','hacknet-seed','programs','program-create','backdoor','aug-purchase','aug-reset','darknet',...PROGRESSION_MODULES].includes(m.id)]));if(args.includes('--darknet'))enabled.darknet=true;if(args.includes('--progression'))for(const id of PROGRESSION_MODULES)enabled[id]=true;if(args.includes('--augmentations'))enabled['aug-purchase']=true;if(args.includes('--auto-reset'))enabled['aug-reset']=true;if(args.includes('--invest'))enabled.cloud=enabled['cloud-seed']=enabled['home-auto-ram']=enabled.hacknet=enabled['hacknet-seed']=enabled['home-growth']=enabled.programs=true;if(args.includes('--live-stock'))enabled.stock=true;if(args.includes('--advanced'))enabled.programs=enabled['program-create']=enabled.backdoor=enabled.faction=enabled['faction-join']=true;return {enabled,stockArgs:enabled.stock?['--mode','live','--confirm-live']:[]};}
export function inventory(ns){const q=['home'],seen=new Set(q);for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}try{for(const h of ns.cloud.getServerNames())seen.add(h);}catch{}return [...seen].filter(h=>ns.hasRootAccess(h)).flatMap(host=>ns.ps(host).map(p=>({...p,host,filename:norm(p.filename)})));}
function managed(p){return p.filename===SUP||p.filename===BOOT||p.filename===REMOTE_ADVICE_BROKER||['Core/Bootstrap/cloud-seed.js','Core/Bootstrap/stop-workers.js','Core/Bootstrap/tor-step.js','Core/Bootstrap/port-step.js','Core/Bootstrap/faction-advice.js'].includes(p.filename)||MODULES.some(m=>m.kind!=='manual'&&sameManagerEntry(m.script,p.filename))||p.filename==='Manager/Home/auto-ram-upgrade.js'||NEW_WORK.includes(p.filename);}
function legacy(p){return (p.host==='home'&&LEGACY.includes(p.filename))||OLD_WORK.includes(p.filename);}
// Legacy takeover records contain only home manager invocations. Validate the
// entire record before stopping the current system or launching any script.
export function validateTakeoverSnapshot(record){
 if(record?.status!=='active'||record.data?.restored!==false||!Array.isArray(record.data.processes)||
    !record.data.processes.length||record.data.processes.length>256)throw Error('No valid recovery snapshot');
 const seen=new Set();
 for(const p of record.data.processes){
  if(!p||p.host!=='home'||!LEGACY.includes(p.filename)||!Number.isSafeInteger(p.threads)||p.threads<1||
     !Array.isArray(p.args)||p.args.some(a=>!(typeof a==='string'||typeof a==='boolean'||typeof a==='number'&&Number.isFinite(a))))throw Error('Invalid legacy recovery entry');
  const key=JSON.stringify([p.filename,p.args]);if(seen.has(key))throw Error('Duplicate legacy recovery entry');seen.add(key);
 }
 return [...record.data.processes].sort((a,b)=>Number(a.filename==='startup.js')-Number(b.filename==='startup.js'));
}
export function preflightLegacyRestore(ns,record){
 const list=validateTakeoverSnapshot(record);
 for(const p of list)if(!ns.fileExists(p.filename,'home')||!Number.isFinite(ns.getScriptRam(p.filename,'home'))||ns.getScriptRam(p.filename,'home')<=0)throw Error('Missing or invalid legacy recovery script: '+p.filename);
 return list;
}
export function checkStartupModules(ns,modules,enabled,{strict=false}={}){
 const invalid=[];
 for(const m of modules.filter(m=>enabled[m.id])){
  if(ns.fileExists(m.script,'home')&&Number.isFinite(ns.getScriptRam(m.script,'home'))&&ns.getScriptRam(m.script,'home')>0)continue;
  if(strict||['hacking','root'].includes(m.id))throw Error('Missing/invalid '+m.script);
  invalid.push(m.id);
 }
 return invalid;
}
export async function main(ns){
 const log=createLogger(ns,'SYSTEM',{output:'terminal'});const [action='status',...args]=ns.args;
 if(ns.getHostname()!=='home')return log.error('Run on home');
 if(!['start','stop','status','restart','restore'].includes(action)||args.some(a=>!['--apply','--check','--dry-run','--yes','--invest','--live-stock','--advanced','--progression','--augmentations','--auto-reset','--darknet','--bootstrap-handoff'].includes(a)))return log.warn('Usage: baf start [--apply] [--invest] [--live-stock] [--advanced] [--progression] [--augmentations] [--auto-reset] [--darknet]; stop/restart/restore [--check|--dry-run]; status');
 if(args.includes('--bootstrap-handoff')&&(action!=='start'||args.length!==1))return log.warn('Invalid bootstrap handoff');
 if((args.includes('--check')||args.includes('--dry-run'))&&(args.includes('--apply')||args.includes('--yes')))return log.warn('Conflicting preview and execution options');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&norm(p.filename)===norm(ns.getScriptName())))return log.warn('System operation already running');
 const saved=readState(ns,'takeover'),profile=readState(ns,'system-profile');
 const all=inventory(ns); const old=all.filter(legacy),current=all.filter(managed);
 log.info(`Legacy: ${old.length} processes; BAF: ${current.length} processes; recovery: ${saved.status}`);
 if(action==='status'){const early=bootstrapHealth(all,ns.pid,maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)));if(early&&(early.controller||!current.some(p=>p.filename===SUP))){(early.status==='ACTIVE'?log.success:early.status==='CONFLICT'?log.error:log.warn)(bootstrapHealthMessage(early));log.info('Early control plane; managed services start when capacity permits.');return;}if(!current.some(p=>p.filename===SUP))log.warn('Supervisor STOPPED; use baf restart if managed processes remain, otherwise baf start');if(old.length&&current.length)log.error('Legacy/BAF conflict detected; stop legacy automation before restarting');const caps=collectAutomationCapabilities(ns);for(const m of moduleRows(current,profile,caps,waitingRam(readState(ns,ADMISSION_KEY),current),queuedAdmissions(readState(ns,ADMISSION_KEY),current)).filter(m=>m.kind!=='manual')){const message=`${m.id}: ${m.status}${m.reason?' — '+m.reason:''}`;if(m.status==='ACTIVE')log.success(message);else if(['LOCKED','UNKNOWN','NOT RUNNING'].includes(m.status))log.warn(message);else log.info(message);}return;}
 if(args.includes('--check')||args.includes('--dry-run')){log.info(`Preview: ${action}; no changes.`);return;}
 if(action==='restore'&&!args.includes('--yes')&&!await ns.prompt('Restore legacy automation and stop BAF?',{type:'boolean'}))return log.info('Cancelled');
 if(['invalid','unknown'].includes(saved.status)||['invalid','unknown'].includes(profile.status))return log.error('Unsafe recovery state');
 if(all.some(p=>/^(Booster\/|Tools\/(Updater|Rollback|Installer)\/)|^(rep-booster|hacker-booster|augmentation-manager)\.js$/.test(p.filename)))return log.error('Stop booster or package operation first');
 if(fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return log.error('Safety lock active');
 function stop(list){for(const p of list){if(ns.isRunning(p.pid)&&!ns.kill(p.pid))throw Error(`Cannot stop ${p.filename} ${p.pid}`);}}
 function stopBAF(){const list=inventory(ns).filter(managed);stop(list.filter(p=>p.filename===WATCHDOG));stop(list.filter(p=>p.filename===SUP||p.filename===BOOT));stop(inventory(ns).filter(p=>managed(p)&&!NEW_WORK.includes(p.filename)));stop(inventory(ns).filter(p=>p.filename==='Worker/Batch/batch-loop.js'));stop(inventory(ns).filter(p=>NEW_WORK.includes(p.filename)&&p.filename!=='Worker/Batch/batch-loop.js'));}
 async function restore(){const record=readState(ns,'takeover'),list=preflightLegacyRestore(ns,record);stopBAF();for(const p of list){if(ns.ps(p.host).some(x=>norm(x.filename)===p.filename&&JSON.stringify(x.args)===JSON.stringify(p.args)))continue;if(!ns.exec(p.filename,p.host,p.threads,...p.args))throw Error(`Restore failed: ${p.filename}`);}await writeState(ns,'system-profile',{enabled:{},stockArgs:[]});await writeState(ns,'takeover',{processes:[],restored:true});log.success('Legacy managers restored');}
 async function launch(next){next={...next,enabled:{...next.enabled}};if(!Object.hasOwn(next.enabled,'faction-advice'))next.enabled['faction-advice']=true;if(!Object.hasOwn(next.enabled,'cloud-seed'))next.enabled['cloud-seed']=next.enabled.cloud===true;if(!Object.hasOwn(next.enabled,'home-auto-ram'))next.enabled['home-auto-ram']=next.enabled['home-growth']===true&&next.enabled.hacknet===true;if(!Object.hasOwn(next.enabled,'faction-join'))next.enabled['faction-join']=next.enabled.faction===true;if(!Object.hasOwn(next.enabled,'contracts-remote'))next.enabled['contracts-remote']=next.enabled.contracts===true;await writeState(ns,'system-profile',next);const pid=ns.exec(SUP,'home',1,'--managed');if(!pid)throw Error('Supervisor launch failed');await ns.sleep(5000);if(!ns.isRunning(pid))throw Error('Supervisor exited during startup');const running=ns.ps('home');const missing=MODULES.filter(m=>m.kind==='service'&&next.enabled[m.id]&&!running.some(p=>norm(p.filename)===m.script));if(missing.length){if(takeoverStarted)throw Error('Services not running: '+missing.map(m=>m.id).join(', '));log.warn('Deferred services (RAM or prerequisites): '+missing.map(m=>m.id).join(', '));}log.success(`Supervisor active (PID ${pid}); inspect baf status`);}
 let takeoverStarted=false;
 try{
 if(action==='restore'){await restore();return;}
 if(action==='stop'){stopBAF();log.success('BAF stopped; recovery snapshot retained');return;}
 if(action==='restart'){if(old.length||profile.status!=='active'||!Object.values(profile.data.enabled??{}).some(Boolean))throw Error('No active BAF profile or legacy running');stopBAF();await launch(profile.data);return;}
 const handoff=args.includes('--bootstrap-handoff');
 if(handoff){
  const boot=current.filter(p=>p.filename===BOOT&&p.host==='home'&&bootstrapFlags(p.args)!==null);
  if(old.length||boot.length!==1||current.some(p=>p.pid!==boot[0].pid&&!bootstrapWorker(p)))throw Error('Invalid bootstrap ownership; no handoff');
 }else if(current.length)throw Error('BAF already running; use restart');
 if(saved.status==='active'&&!saved.data.restored&&old.length)throw Error('Recovery snapshot exists; restore first');
 let next=old.length||profile.status!=='active'||!Object.values(profile.data.enabled??{}).some(Boolean)?profileFor(args):profile.data;
 if(args.includes('--darknet')||args.includes('--invest')||args.includes('--live-stock')||args.includes('--advanced')||args.includes('--progression')||args.includes('--augmentations')||args.includes('--auto-reset')){next={...next,enabled:{...next.enabled},stockArgs:[...next.stockArgs]};if(args.includes('--darknet'))next.enabled.darknet=true;if(args.includes('--invest'))next.enabled.cloud=next.enabled['cloud-seed']=next.enabled['home-auto-ram']=next.enabled.hacknet=next.enabled['hacknet-seed']=next.enabled['home-growth']=next.enabled.programs=true;if(args.includes('--advanced'))next.enabled.programs=next.enabled['program-create']=next.enabled.backdoor=next.enabled.faction=next.enabled['faction-join']=true;if(args.includes('--live-stock')){next.enabled.stock=true;next.stockArgs=['--mode','live','--confirm-live'];}if(args.includes('--progression'))for(const id of PROGRESSION_MODULES)next.enabled[id]=true;if(args.includes('--augmentations'))next.enabled['aug-purchase']=true;if(args.includes('--auto-reset'))next.enabled['aug-reset']=true;}
 const caps=collectAutomationCapabilities(ns);const invalid=checkStartupModules(ns,MODULES,next.enabled,{strict:old.length>0});for(const id of invalid)log.warn('Optional module missing/invalid; deferred: '+id+'; inspect mem and repair package');for(const m of MODULES.filter(m=>next.enabled[m.id]&&!invalid.includes(m.id)))if((m.requires??[]).some(k=>caps.flags[k]!==true))log.info(`Deferred capability: ${m.id}`);
 for(const w of NEW_WORK)if(!ns.fileExists(w,'home'))throw Error(`Missing ${w}`);
 if(!ns.fileExists(SUP,'home')||!(ns.getScriptRam(SUP,'home')>0))throw Error('Supervisor missing');
 if(old.length&&!old.some(p=>p.host==='home'&&LEGACY.includes(p.filename)))throw Error('Legacy workers found without recoverable manager snapshot');
 if(old.length){await writeState(ns,'takeover',{processes:old.filter(p=>p.host==='home'&&LEGACY.includes(p.filename)).map(({host,filename,threads,args})=>({host,filename,threads,args})),restored:false});takeoverStarted=true;stop(old.filter(p=>p.filename==='startup.js'));stop(inventory(ns).filter(p=>legacy(p)&&LEGACY.includes(p.filename)));stop(inventory(ns).filter(p=>OLD_WORK.includes(p.filename)));}
 if(handoff){
  const flags=bootstrapFlags(current.find(p=>p.filename===BOOT).args);
  next={...next,enabled:{...next.enabled}};
  if(flags.invest)Object.assign(next.enabled,{cloud:true,'cloud-seed':true,'home-auto-ram':true,hacknet:true,'hacknet-seed':true,'home-growth':true,programs:true});
  if(flags.advanced)Object.assign(next.enabled,{programs:true,'program-create':true,backdoor:true,faction:true,'faction-join':true});
 }
 if(handoff&&next.enabled.hacking!==true)throw Error('Saved profile disables hacking; bootstrap handoff refused');
 await launch(next);
 // Keep ordinary remote bootstrap income alive until Scheduler replaces it.
 // Purchased-host starter workers remain productive until Scheduler/Batch adopts them.
 if(handoff)stop(inventory(ns).filter(p=>bootstrapWorker(p)&&p.host==='home'));
 }catch(e){log.error(String(e));if(takeoverStarted&&readState(ns,'takeover').status==='active'&&!readState(ns,'takeover').data?.restored){try{await restore();}catch(err){log.error(`Recovery incomplete: ${String(err)}; retry baf restore --apply`);}}}
}
