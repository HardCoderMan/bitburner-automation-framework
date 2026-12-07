import {inventory} from '../Supervisor/system.js';
import {readState,isLocked} from '../State/state.js';
import {MODULES} from '../Registry/modules.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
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
export async function main(ns){
 const log=createLogger(ns,'HEALTH',{output:'terminal'});
 if(ns.getHostname()!=='home')return log.warn('Run on home');
 if(ns.args.length)return log.warn('Usage: baf health');
 const r=inspectHealth(inventory(ns),readState(ns,'system-profile'),collectCapabilities(ns),fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)));
 (r.supervisors===1?log.success:log.warn)(`Managed Supervisor: ${r.supervisors}`);
 (r.conflict?log.error:log.info)(`Legacy processes: ${r.legacy}; conflict: ${r.conflict?'YES':'NO'}`);
 if(r.paused)log.warn('Safety lock active; services may be intentionally paused');
 if(r.duplicates.length)log.error('Duplicate managed services: '+r.duplicates.join(', '));
 if(r.missing.length)log.warn('Missing eligible services: '+r.missing.join(', '));
 (r.healthy?log.success:log.warn)(r.healthy?'Process health check passed':'System requires inspection; use baf status / baf doctor');
 log.info('Read-only process snapshot; income throughput is not verified.');
}
