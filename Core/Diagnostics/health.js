import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {inventory} from '../Supervisor/system.js';
import {readState,isLocked} from '../State/state.js';
import {MODULES} from '../Registry/modules.js';
import {collectAutomationCapabilities} from '../Capabilities/capabilities.js';
import {fullSession} from '../Resources/engine.js';
import {createLogger} from '../Logger/logger.js';
export const SUP='Core/Supervisor/supervisor.js';
const legacy=/^(startup|root-manager|scheduler|cloud-manager|cloud-batch-manager|worker|batch-loop|batch-worker|stock-manager|hacknet-manager|home-share-manager|share-ram|contract-solver|note-scanner|rep-booster|hacker-booster)\.js$/;
export function inspectHealth(processes,profile,caps,paused=false){
 const supervisors=processes.filter(p=>p.host==='home'&&p.filename===SUP&&p.args?.includes('--managed'));
 const old=processes.filter(p=>legacy.test(p.filename));
 const enabled=profile.status==='active'?profile.data?.enabled??{}:{};
 const missing=MODULES.filter(m=>m.kind==='service'&&enabled[m.id]&&(m.requires??[]).every(k=>caps.flags[k]===true)&&!processes.some(p=>p.host==='home'&&p.filename===m.script)).map(m=>m.id);
 const duplicates=MODULES.filter(m=>m.kind==='service'&&processes.filter(p=>p.host==='home'&&p.filename===m.script).length>1).map(m=>m.id);
 if(processes.filter(p=>p.filename===SUP).length>1)duplicates.unshift('supervisor');
 const conflict=old.length>0&&processes.some(p=>/^(Core\/Supervisor\/supervisor|Manager\/|Worker\/)/.test(p.filename));
 return {supervisors:supervisors.length,legacy:old.length,conflict,missing,duplicates,paused,healthy:profile.status==='active'&&supervisors.length===1&&!conflict&&duplicates.length===0&&(paused||missing.length===0)};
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
 const r=inspectHealth(inventory(ns),readState(ns,'system-profile'),collectAutomationCapabilities(ns),maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)));
 (r.supervisors===1?log.success:log.warn)(`Managed Supervisor: ${r.supervisors}`);
 (r.conflict?log.error:log.info)(`Legacy processes: ${r.legacy}; conflict: ${r.conflict?'YES':'NO'}`);
 if(r.paused)log.warn('Safety lock or maintenance active; services may be intentionally paused');
 if(r.duplicates.length)log.error('Duplicate managed services: '+r.duplicates.join(', '));
 if(r.missing.length)log.warn('Missing eligible services: '+r.missing.join(', '));
 (r.healthy?log.success:log.warn)(r.healthy?'Process health check passed':'System requires inspection; use baf status / baf doctor');
 const retry=retryRows(readState(ns,'supervisor-retries'));
 if(retry.status==='invalid')log.warn('Supervisor retry state invalid or unavailable; inspect before restarting');
 for(const row of retry.rows)log.info(`${row.id}: ${row.attempts} recorded attempt(s); retry delay ${Math.ceil(row.remainingMs/1000)}s`);
 log.info('Read-only process snapshot; income throughput is not verified.');
}
