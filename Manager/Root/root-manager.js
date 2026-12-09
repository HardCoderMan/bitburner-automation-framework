import {portStep,portNotice} from '../../Core/Resources/program-priority.js';
import {advisePort} from '../../Core/Resources/program-advice.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {deferManualNotice} from '../../Core/Resources/notice-grace.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {discover,rootPlan} from '../../Core/Resources/root-plan.js';
export {discover,rootPlan};
export async function main(ns){const log=createLogger(ns,'ROOT',{output:'terminal'});if(ns.getHostname()!=='home')return log.warn('Run on home');ns.disableLog('ALL');const check=ns.args.includes('--check');const p=rootPlan(ns);if(check||p.eligible.length)log.info(`${p.hosts.length} hosts, ${p.eligible.length} eligible, ${p.tools.length} port tools`);if(check)return; if(ns.ps('home').some(x=>['startup.js','root-manager.js'].includes(x.filename.replace(/^\//,''))))return log.warn('Legacy root supervision detected; migration required');let done=0;for(const h of p.eligible){try{for(const [,open] of p.tools)open(h);ns.nuke(h);if(ns.hasRootAccess(h))done++;}catch(e){log.warn(`${h}: ${String(e)}`);}}if(done||p.eligible.length)log.success(`${done} newly rooted`);
 if(typeof ns.alert==='function'&&ns.ps('home').some(x=>x.filename.replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&x.args?.includes('--managed'))&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))try{
  const cfg=loadConfig(ns),step=portStep(ns),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,profile=readState(ns,'system-profile');
  const autoEnabled=profile.status==='active'&&profile.data?.enabled?.programs===true&&singularityAccess(ns)===true&&ns.getScriptRam('Manager/Programs/program-manager.js','home')>0;
  const notice=portNotice(step,available,ns.getHackingLevel());
  const defer=await deferManualNotice(ns,'port-notice-grace',notice?.mode==='buy'?notice.id:null,autoEnabled);
  const running=ns.ps('home').some(x=>x.filename.replace(/^\//,'')==='Manager/Programs/program-manager.js');
  const current=portStep(ns),currentAvailable=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available;
  if(current?.id===step?.id)await advisePort(ns,current,currentAvailable,{automatic:defer||running});

 }catch(e){log.warn('Program advice unavailable: '+String(e));}
}
