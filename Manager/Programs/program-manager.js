import {loadConfig} from '../../Core/Config/config.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {isLocked,readState,writeState} from '../../Core/State/state.js';
import {portStep,TOR_COST,PORT_PROGRAMS,programEarmark} from '../../Core/Resources/program-priority.js';
import {managedProgramReserve,scheduledProgramStep} from '../../Core/Resources/program-savings.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export function budget(cash){return Math.max(0,Math.min(cash*.25,cash-1e6));}
export function scheduledUtilityBudget(available,step,protectedProgram=0){return Math.max(0,available-Math.max(programEarmark(step,available),protectedProgram));}
// Do not treat changing cash figures as a new blocker each minute.
export function portNoticeChanged(record,id,reason){
 const classify=value=>typeof value==='string'&&value.startsWith('budget:')?'budget':value;
 return record.status!=='active'||record.data?.id!==id||record.data?.ok===true||classify(record.data?.reason)!==classify(reason);
}
export async function main(ns){
 const log=createLogger(ns,'PROGRAMS',{output:'terminal'}); const apply=ns.args.includes('--apply');
 if(ns.getHostname()!=='home'||ns.args.some(a=>!['--check','--apply','--scheduled'].includes(a))||ns.args.length>2||(apply&&ns.args.includes('--check')))return log.warn('Usage: baf programs [--check|--apply]');
 try{const r=ns.getResetInfo();if(r.currentNode!==4&&!(r.ownedSF.get(4)>0))return log.warn('Singularity locked: BitNode 4 / Source-File 4 required');
 if(apply&&['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return log.warn('Safety lock active');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Already running');
 const cfg=loadConfig(ns),scheduled=apply&&ns.args.includes('--scheduled');
 const detail=createLogger(ns,'PROGRAMS',{output:scheduled?'log':'terminal'});
 let purchased=0;
 const creating=id=>{if(!scheduled)return false;const w=ns.singularity.getCurrentWork();return w?.type==='CREATE_PROGRAM'&&w.programName===id;};
 // Early managed progression: bounded affordable port unlocks, no $1m floor.
 // Manual/general utility purchase behavior retains its existing budget.
 if(scheduled){
  if(fullSession(ns)||maintenanceActive(ns.ps('home')))return;
  for(let i=0;i<7;i++){
   const step=scheduledProgramStep(ns);if(!step)break;if(creating(step.id)){detail.info('Port creation in progress: '+step.id);break;}
   let ok=false,reason='unknown';
   try{
    const cost=step.kind==='tor'?TOR_COST:ns.singularity.getDarkwebProgramCost(step.id);
    const remaining=spendingLimit(ns.getServerMoneyAvailable('home'),cfg);
    if(!Number.isFinite(cost)||cost<=0)reason='invalid quote';
    else if(cost>remaining)reason='budget: need $'+cost+'; available $'+Math.floor(remaining);
    else if(fullSession(ns)||maintenanceActive(ns.ps('home')))reason='paused';
    else {const r=purchaseWithinPolicy(ns,cfg,cost,()=>step.kind==='tor'?ns.singularity.purchaseTor():ns.singularity.purchaseProgram(step.id),{remaining});ok=r.ok&&r.result===true;reason=r.reason??'API rejected';}
    if(ok){purchased++;log.success('Purchased '+step.id);}
    else {const message='Port progression deferred: '+step.id+' ('+reason+')';
     if(portNoticeChanged(readState(ns,'program-attempt'),step.id,reason))log.info(message);
     else detail.info(message);
    }
   }finally{await writeState(ns,'program-attempt',{id:step.id,ok,reason:ok?'purchased':reason,at:Date.now()});}
   if(!ok)break;
   if(scheduledProgramStep(ns)?.id===step.id){log.warn('Purchase not yet reflected; retry next pass');break;}
  }
  if(!ns.hasTorRouter()||fullSession(ns)||maintenanceActive(ns.ps('home')))return;
 }
 const utilityLimit=()=>{const cash=ns.getServerMoneyAvailable('home'),available=spendingLimit(cash,cfg,{extraReserve:1e6});return scheduled?scheduledUtilityBudget(available,portStep(ns),managedProgramReserve(ns,available)):Math.min(budget(cash),available);};
 let remaining=utilityLimit();
 if(!ns.hasTorRouter()){log.info('TOR router required ($200k)');if(!apply||remaining<200000)return;const tor=purchaseWithinPolicy(ns,cfg,200000,()=>ns.singularity.purchaseTor(),{remaining,extraReserve:1e6});if(!tor.ok||!tor.result)return log.warn('TOR purchase deferred: '+(tor.reason??'API rejected'));remaining-=200000;purchased++;log.success('TOR purchased');}
 const programs=ns.singularity.getDarkwebPrograms().filter(p=>!ns.fileExists(p,'home')&&(!scheduled||(!PORT_PROGRAMS.some(x=>x.id===p)&&p!==scheduledProgramStep(ns)?.id))).map(p=>({p,cost:ns.singularity.getDarkwebProgramCost(p)})).filter(x=>Number.isFinite(x.cost)&&x.cost>0).sort((a,b)=>a.cost-b.cost);
 for(const {p,cost} of programs){detail.info(`${p}: $${ns.format.number(cost)}`);if(apply&&!creating(p)&&cost<=remaining&&cost<=utilityLimit()){if(scheduled&&(fullSession(ns)||maintenanceActive(ns.ps('home'))))return;const quote=ns.singularity.getDarkwebProgramCost(p);if(!Number.isFinite(quote)||quote<=0||quote>utilityLimit())continue;const purchase=purchaseWithinPolicy(ns,cfg,quote,()=>ns.singularity.purchaseProgram(p),{remaining:Math.min(remaining,utilityLimit()),extraReserve:1e6});if(purchase.ok&&purchase.result){remaining-=quote;purchased++;log.success(`Purchased ${p}`);}else log.warn(`Purchase deferred: ${p} (${purchase.reason??'API rejected'})`);}}
 if(!apply){
  const cash=ns.getServerMoneyAvailable('home'),available=spendingLimit(cash,cfg),step=scheduledProgramStep(ns),saved=managedProgramReserve(ns,available);
  log.info('Cash 
 else if(!scheduled) (purchased?log.success:log.info)(purchased?'Purchase pass completed: '+purchased+' purchased':'No purchases completed');
 else detail.info('Purchase pass completed: '+purchased+' purchased');
 }catch(e){log.error(String(e));}
}
+ns.format.number(cash)+' | available after reserve 
 else if(!scheduled) (purchased?log.success:log.info)(purchased?'Purchase pass completed: '+purchased+' purchased':'No purchases completed');
 else detail.info('Purchase pass completed: '+purchased+' purchased');
 }catch(e){log.error(String(e));}
}
+ns.format.number(available)+' | protected program savings 
 else if(!scheduled) (purchased?log.success:log.info)(purchased?'Purchase pass completed: '+purchased+' purchased':'No purchases completed');
 else detail.info('Purchase pass completed: '+purchased+' purchased');
 }catch(e){log.error(String(e));}
}
+ns.format.number(saved));
  if(step)log.info('Scheduled priority: '+step.id+' | target 
 else if(!scheduled) (purchased?log.success:log.info)(purchased?'Purchase pass completed: '+purchased+' purchased':'No purchases completed');
 else detail.info('Purchase pass completed: '+purchased+' purchased');
 }catch(e){log.error(String(e));}
}
+ns.format.number(step.kind==='tor'?TOR_COST:ns.singularity.getDarkwebProgramCost(step.id)));
  log.info('Preview complete; no purchases');
 }
 else if(!scheduled) (purchased?log.success:log.info)(purchased?'Purchase pass completed: '+purchased+' purchased':'No purchases completed');
 else detail.info('Purchase pass completed: '+purchased+' purchased');
 }catch(e){log.error(String(e));}
}
