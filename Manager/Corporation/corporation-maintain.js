import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {corporationPassBudget,maintainOffices,officeLine} from './office-care.js';
export async function main(ns){
 const log=createLogger(ns,'CORPORATION',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--maintain'].includes(mode))return log.warn('Usage: baf corporation [--check|--maintain]');
 try{
  const mutating=mode==='--maintain';
  if(!advancedReady(ns,'corporation',log,mutating))return;
  const permitted=()=>advancedReady(ns,'corporation',log,true)&&!maintenanceActive(ns.ps('home'));
  if(mutating&&!permitted())return;
  const c=ns.corporation;if(!c.hasCorporation())return log.warn('Corporation must be founded first');
  const company=c.getCorporation();log.info(`${company.name} · funds ${ns.format.number(company.funds)} · revenue ${ns.format.number(company.revenue)} · expenses ${ns.format.number(company.expenses)}`);
  const actions=maintainOffices(c,company,log,mutating?corporationPassBudget(c,permitted):null,permitted,officeLine);
  log.success(mutating?actions+' office care actions':'Read-only check complete');
 }catch(e){log.warn(String(e));}
}
