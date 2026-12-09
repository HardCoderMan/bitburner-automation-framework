import {canReplacePhase} from '../Resources/placement.js';
import {bootstrapFlags} from './options.js';
import {loadConfig} from '../Config/config.js';
import {readState,writeState,isLocked} from '../State/state.js';
import {cashCapacity} from '../Resources/resources.js';
import {purchaseWithinPolicy} from '../Resources/spending.js';
import {portStep} from '../Resources/program-priority.js';
import {singularityAccess} from '../Capabilities/access.js';
import {fullSession} from '../Resources/engine.js';
import {bootstrapConflict} from './ownership.js';
const BOOT='Core/Bootstrap/bootstrap.js';
export async function runProgramPhase(ns,kind,quote,buy){
 const flags=bootstrapFlags(ns.args);
 if(ns.getHostname()!=='home'||!flags||!(flags.invest||flags.advanced))return;
 const allowed=()=>!bootstrapConflict(ns.ps('home'),ns.pid)&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return ns.tprint('BAF PROGRAMS | Bootstrap phase blocked');
 let step=null,ok=false;
 try{
  step=portStep(ns);
  if(step?.kind===kind&&singularityAccess(ns)===true){
   const cfg=loadConfig(ns),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available;
   const cost=quote(step);
   if(Number.isFinite(cost)&&cost>0&&cost<=available&&allowed()){
    const r=purchaseWithinPolicy(ns,cfg,cost,()=>buy(step),{remaining:available});
    ok=r.ok&&r.result===true;
    ns.tprint(ok?'BAF PROGRAMS | Purchased '+step.id:'BAF PROGRAMS | Deferred '+step.id+' ('+(r.reason??'API rejected')+')');
   }
  }
 }catch(e){ns.tprint('BAF PROGRAMS | '+String(e));}
 if(step)try{await writeState(ns,'bootstrap-program-attempt',{id:step.id,at:Date.now(),ok});}catch(e){ns.tprint('BAF PROGRAMS | Attempt state unavailable: '+String(e));}
 if(allowed()&&ns.fileExists(BOOT,'home')&&canReplacePhase({max:ns.getServerMaxRam('home'),used:ns.getServerUsedRam('home'),current:ns.getScriptRam(ns.getScriptName(),'home'),next:ns.getScriptRam(BOOT,'home')}))ns.spawn(BOOT,{threads:1,spawnDelay:0},...ns.args);
 else ns.tprint('BAF PROGRAMS | Bootstrap resume blocked; inspect processes and RAM');
}
