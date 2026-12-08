import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {EARLY_HOME_TARGET} from '../../Core/Resources/growth-policy.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once'||singularityAccess(ns)!==true)return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.['home-growth']!==true||p.data?.enabled?.hacknet!==true||p.data?.enabled?.['home-auto-ram']!==true)return;
 if(fullSession(ns)||maintenanceActive(ns.ps('home'))||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return;
 const before=ns.getServerMaxRam('home');if(before>=EARLY_HOME_TARGET)return;
 const cfg=loadConfig(ns),cash=ns.getServerMoneyAvailable('home');
 try{
  const cost=ns.singularity.getUpgradeHomeRamCost(),available=cashCapacity(cash,cfg).available;
  if(!Number.isFinite(cost)||cost<=0){await writeState(ns,'home-growth-attempt',{ram:before,time:Date.now(),reason:'quote unavailable'});return;}if(cost>available)return;
  const result=purchaseWithinPolicy(ns,cfg,cost,()=>ns.singularity.upgradeHomeRam(),{remaining:available});
  if(result.ok&&result.result&&ns.getServerMaxRam('home')>before)ns.tprint(`BAF HOME | RAM upgraded ${before} -> ${ns.getServerMaxRam('home')} GB | $${cost}`);
  else {await writeState(ns,'home-growth-attempt',{ram:before,time:Date.now(),reason:result.reason??'API rejected'});ns.tprint('BAF HOME | Automatic RAM upgrade rejected: '+(result.reason??'API rejected; verify restrictions'));}
 }catch(e){try{await writeState(ns,'home-growth-attempt',{ram:before,time:Date.now(),reason:String(e)});}catch{}ns.tprint('BAF HOME | Automatic upgrade unavailable: '+String(e));}
}
