import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {managedGrowthCash,scheduledProgramStep} from '../../Core/Resources/program-savings.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {recordGrowthAttempt} from '../../Core/Logger/investments.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {ADMISSION_KEY,waitingRam} from '../../Core/Supervisor/admission-status.js';
import {EARLY_HOME_TARGET,MANAGED_HOME_BASELINE,managedHomeUpgradeNeeded} from '../../Core/Resources/growth-policy.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once'||singularityAccess(ns)!==true)return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.['home-growth']!==true||p.data?.enabled?.hacknet!==true||p.data?.enabled?.['home-auto-ram']!==true)return;
 const allowed=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return;
 const before=ns.getServerMaxRam('home'),processes=ns.ps('home').map(x=>({...x,host:'home'}));
 const waiting=waitingRam(readState(ns,ADMISSION_KEY),processes),cfg=loadConfig(ns);
 let quote=null,budget=0,actions=0,spent=0,reason='No current RAM demand';
 try{
  if(!managedHomeUpgradeNeeded(before,ns.getServerUsedRam('home'),waiting))return;
  quote=ns.singularity.getUpgradeHomeRamCost();
  // Allow the one remaining baseline Home upgrade (128 -> 256) even
  // while the mature fleet is saving for Formulas, but preserve the base
  // cash floor and never bypass the shared purchase admission.
  const baseline=before<EARLY_HOME_TARGET||(before===EARLY_HOME_TARGET&&before<MANAGED_HOME_BASELINE&&scheduledProgramStep(ns)?.id==='Formulas.exe');
  const growth=baseline?{surplus:cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,protectedCash:0}:managedGrowthCash(ns,cfg);
  budget=growth.surplus;
  if(!Number.isFinite(quote)||quote<=0){reason='Quote unavailable or game cap';return;}
  if(quote>budget){reason='Budget after program savings';return;}
  if(!allowed()||ns.getServerMaxRam('home')!==before||ns.singularity.getUpgradeHomeRamCost()!==quote){reason='Paused or stale quote';return;}
  const result=purchaseWithinPolicy(ns,cfg,quote,()=>ns.singularity.upgradeHomeRam(),{remaining:budget,extraReserve:growth.protectedCash});
  if(result.ok&&result.result&&ns.getServerMaxRam('home')===before*2){actions=1;spent=quote;reason='RAM upgraded';ns.tprint('BAF HOME | RAM upgraded '+before+' -> '+ns.getServerMaxRam('home')+' GB | $'+quote);}
  else reason=result.reason??'API rejected or upgrade unverified';
 }catch(e){reason=String(e);}
 finally{if(!actions&&reason!=='No current RAM demand')try{await writeState(ns,'home-growth-attempt',{ram:before,time:Date.now(),reason});}catch{}await recordGrowthAttempt(ns,'home-auto-ram',{budget,quote,actions,spent,reason});}
}
