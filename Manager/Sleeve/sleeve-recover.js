import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {reconcileRecovery} from './recovery-policy.js';
export async function main(ns){
 const log=createLogger(ns,'SLEEVE',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--recover'].includes(mode))return log.warn('Usage: baf sleeve [--check|--recover]');
 try{
  const mutating=mode==='--recover';if(!advancedReady(ns,'sleeve',log,mutating))return;
  const permitted=()=>advancedReady(ns,'sleeve',log,true)&&!maintenanceActive(ns.ps('home'));
  if(mutating&&!permitted())return;
  const api=ns.sleeve,sleeves=Array.from({length:api.getNumSleeves()},(_,i)=>api.getSleeve(i));
  for(const [i,s] of sleeves.entries())log.info(`Sleeve ${i} · shock ${s.shock} · sync ${s.sync}`);
  if(!mutating)return;
  const r=reconcileRecovery(api,sleeves,permitted);
  log.info(`${r.started} recovery tasks started | ${r.continuing} continuing | ${r.rejected} unverified`);
  if(r.rejected)log.warn('Recovery outcome unverified; remaining work deferred');
 }catch(e){log.warn(String(e));}
}
