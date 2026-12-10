import {sameManagerEntry} from '../Resources/advanced-entrypoints.js';
import {REMOTE_ADVICE_BROKER} from '../Resources/module-placement.js';
import {REMOTE_RAM_KEY,inspectRemoteLease} from '../Resources/remote-ram-lease.js';
import {RUNTIME_KEY,readRuntimeStatus} from '../Supervisor/runtime-recovery.js';
import {ADMISSION_KEY,waitingRam} from '../Supervisor/admission-status.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {inventory} from '../Supervisor/system.js';
import {readState,isLocked} from '../State/state.js';
import {MODULES} from '../Registry/modules.js';
import {collectAutomationCapabilities} from '../Capabilities/capabilities.js';
import {fullSession} from '../Resources/engine.js';
import {createLogger} from '../Logger/logger.js';
import {bootstrapHealth,bootstrapHealthMessage} from '../Bootstrap/ownership.js';
export const SUP='Core/Supervisor/supervisor.js';
const legacy=/^(startup|root-manager|scheduler|cloud-manager|cloud-batch-manager|worker|batch-loop|batch-worker|stock-manager|hacknet-manager|home-share-manager|share-ram|contract-solver|note-scanner|rep-booster|hacker-booster)\.js$/;
export function inspectHealth(processes,profile,caps,paused=false,waiting=[]){
 const supervisors=processes.filter(p=>p.host==='home'&&p.filename===SUP&&p.args?.includes('--managed'));
 const old=processes.filter(p=>legacy.test(p.filename));
 const enabled=profile.status==='active'?profile.data?.enabled??{}:{};
 const missing=MODULES.filter(m=>m.kind==='service'&&enabled[m.id]&&(m.requires??[]).every(k=>caps.flags[k]===true)&&!processes.some(p=>p.host==='home'&&p.filename===m.script)).map(m=>m.id);
 const duplicates=MODULES.filter(m=>m.kind!=='manual'&&processes.filter(p=>p.host==='home'&&(sameManagerEntry(p.filename,m.script)||(m.id==='faction-advice'&&p.filename===REMOTE_ADVICE_BROKER))).length>1).map(m=>m.id);
 if(processes.filter(p=>p.filename===SUP).length>1)duplicates.unshift('supervisor');
 const conflict=old.length>0&&processes.some(p=>/^(Core\/Supervisor\/supervisor|Manager\/|Worker\/)/.test(p.filename));
 const deferred=MODULES.filter(m=>m.kind!=='manual'&&enabled[m.id]&&(m.requires??[]).every(k=>caps.flags[k]===true)&&waiting.includes(m.id)&&!processes.some(p=>p.host==='home'&&sameManagerEntry(p.filename,m.script))).map(m=>m.id),unexpected=missing.filter(id=>!deferred.includes(id));
 const base=profile.status==='active'&&supervisors.length===1&&!conflict&&duplicates.length===0;
 const healthy=base&&(paused||(missing.length===0&&deferred.length===0));
 const capacityLimited=base&&!paused&&deferred.length>0&&unexpected.length===0&&!deferred.includes('hacking');
 return {supervisors:supervisors.length,legacy:old.length,conflict,missing,deferred,unexpected,duplicates,paused,healthy,capacityLimited};
}
/** Explain reset-scoped retry state without changing it. */
export function retryRows(record, now=Date.now()){
 if(record?.status==='missing'||record?.status==='stale')return {status:record.status,rows:[]};
 if(record?.status!=='active'||!record.data||typeof record.data!=='object'||Array.isArray(record.data))return {status:'invalid',rows:[]};
 const rows=[];
 for(const [id,r] of Object.entries(record.data)){
  if(!r||!Number.isSafeInteger(r.count)||r.count<1||r.count>100||!Number.isFinite(r.since)||r.since<0||r.since>now||!Number.isFinite(r.next)||r.next<r.since||r.next-r.since>300000)return {status:'invalid',rows:[]};
  rows.push({id,attempts:r.count,remainingMs:Math.max(0,r.next-now)});
 }
 return {status:'active',rows:rows.sort((a,b)=>a.id.localeCompare(b.id))};
}
export async function main(ns){
 const log=createLogger(ns,'HEALTH',{output:'terminal'});
 if(ns.getHostname()!=='home')return log.warn('Run on home');
 if(ns.args.length)return log.warn('Usage: baf health');
 const processes=inventory(ns);
 const paused=maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 const early=bootstrapHealth(processes,ns.pid,paused);
 // A managed Supervisor may briefly coexist with bootstrap workers during
 // adoption. Keep the ordinary managed health path unless a controller remains.
 if(early&&(early.controller||!processes.some(p=>p.host==='home'&&p.filename===SUP))){
  (early.status==='ACTIVE'?log.success:early.status==='CONFLICT'?log.error:log.warn)(bootstrapHealthMessage(early));
  log.info('Early control plane; managed Supervisor telemetry not required. No income benchmark performed.');
  return;
 }
 const r=inspectHealth(processes,readState(ns,'system-profile'),collectAutomationCapabilities(ns),paused,waitingRam(readState(ns,ADMISSION_KEY),processes));
 (r.supervisors===1?log.success:log.warn)(`Managed Supervisor: ${r.supervisors}`);
 const collectors=processes.filter(p=>p.host==='home'&&p.filename==='Core/Telemetry/income-collector.js');
 log.info('Income telemetry: '+(collectors.length===1?'RUNNING (process presence only)':collectors.length>1?'DUPLICATE':r.supervisors===0?'STOPPED':ns.getServerMaxRam('home')<128?'WAITING RAM (128 GB admission floor)':'NOT RUNNING / inspect RAM and admission'));
 const watchers=processes.filter(p=>p.host==='home'&&p.filename==='Core/Supervisor/watchdog.js');
 (watchers.length===1?log.info:log.warn)('Supervisor Watchdog: '+(watchers.length===1?'RUNNING (PID '+watchers[0].pid+'; process presence only)':watchers.length>1?'DUPLICATE':r.supervisors===0?'STOPPED':ns.getServerMaxRam('home')<64?'WAITING RAM (64 GB admission floor)':'NOT RUNNING / inspect RAM and admission'));
 (r.conflict?log.error:log.info)(`Legacy processes: ${r.legacy}; conflict: ${r.conflict?'YES':'NO'}`);
 if(r.paused)log.warn('Safety lock or maintenance active; services may be intentionally paused');
 if(r.duplicates.length)log.error('Duplicate managed services: '+r.duplicates.join(', '));
 if(r.deferred.length)log.info('WAITING RAM: '+r.deferred.join(', '));
 if(r.unexpected.length)log.warn('Missing eligible services: '+r.unexpected.join(', '));
 (r.healthy?log.success:r.capacityLimited?log.info:log.warn)(r.healthy?'Process health check passed':r.capacityLimited?'Capacity limited; core supervision active; full health pending RAM':'System requires inspection; use baf status / baf doctor');
 const retry=retryRows(readState(ns,'supervisor-retries'));
 if(retry.status==='invalid')log.warn('Supervisor retry state invalid or unavailable; inspect before restarting');
 for(const row of retry.rows)log.info(`${row.id}: ${row.attempts} recorded attempt(s); retry delay ${Math.ceil(row.remainingMs/1000)}s`);
 const remote=inspectRemoteLease(readState(ns,REMOTE_RAM_KEY),processes.filter(p=>p.host==='home'));
 if(remote.status==='reserved')log.info('Remote RAM reservation: '+remote.lease.host+' | '+remote.lease.ram.toFixed(2)+' GB | owner PID '+remote.lease.pid+' | expires in '+Math.max(0,Math.ceil((remote.lease.expires-Date.now())/1000))+'s');
 else if(remote.status==='unknown')log.warn('Remote RAM reservation invalid; Scheduler may defer reconciliation');
 else log.info('Remote RAM reservation: idle');
 const runtime=readRuntimeStatus(readState(ns,RUNTIME_KEY),processes);
 if(runtime){
  const status=runtime.income.status,idle=runtime.income.idleMs;
  (['stalled','unavailable'].includes(status)?log.warn:log.info)('Hacking income: '+status.toUpperCase()+(idle===null?'':' | last counter increase/baseline '+Math.floor(idle/1000)+'s ago'));
  if(runtime.tick.status!=='ok')log.warn('Admission retry: '+runtime.tick.status+' | failures '+runtime.tick.failures+' | retry in '+Math.max(0,Math.ceil((runtime.tick.next-Date.now())/1000))+'s | '+(runtime.tick.message??''));
 }else log.info('Runtime telemetry unavailable or stale');
 log.info('Read-only process snapshot; counter activity is not a throughput benchmark.');
}
