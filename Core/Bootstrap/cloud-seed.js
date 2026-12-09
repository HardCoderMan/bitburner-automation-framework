import {investmentEvent,persistInvestments} from '../Logger/investments.js';
import {canReplacePhase} from '../Resources/placement.js';
import {bootstrapFlags} from './options.js';
import {loadConfig} from '../Config/config.js';
import {readState,writeState,isLocked} from '../State/state.js';
import {purchaseWithinPolicy} from '../Resources/spending.js';
import {cashCapacity} from '../Resources/resources.js';
import {fullSession} from '../Resources/engine.js';
import {portStep,programEarmark} from '../Resources/program-priority.js';
import {cloudSeedRam} from '../Resources/cloud-starter.js';
import {bootstrapConflict} from './ownership.js';
const BOOT='Core/Bootstrap/bootstrap.js',WORKER='Worker/Hacking/worker.js',NAME='cloud-worker-0',KEY='bootstrap-cloud-seed';
export async function main(ns){
 const flags=bootstrapFlags(ns.args);
 if(ns.getHostname()!=='home'||!flags?.invest)return;
 const allowed=()=>!bootstrapConflict(ns.ps('home'),ns.pid)&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return ns.tprint('Bootstrap cloud seed blocked');
 try{
  const old=readState(ns,KEY);
  if(['missing','stale','active'].includes(old.status)){
   let done=ns.serverExists(NAME)||old.data?.done===true;
   const cfg=loadConfig(ns),ram=cloudSeedRam(ns.getScriptRam(WORKER,'home'));
   if(!done&&ram!==null&&ram<=ns.cloud.getRamLimit()){
    const available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,earmark=programEarmark(portStep(ns),available);
    const budget=Math.max(0,available-earmark)*.25,cost=ns.cloud.getServerCost(ram);
    if(allowed()&&Number.isFinite(cost)&&cost>0&&cost<=budget&&!ns.serverExists(NAME)){
     const result=purchaseWithinPolicy(ns,cfg,cost,()=>ns.cloud.purchaseServer(NAME,ram),{remaining:budget});
     done=result.ok&&result.result===NAME;
     if(done)await persistInvestments(ns,'investment-bootstrap-cloud-seed',[investmentEvent('CLOUD','buy',NAME,cost,null,ram)]);
     ns.tprint(done?'BAF CLOUD | Bootstrap bought '+NAME+' '+ram+' GB for $'+cost:'BAF CLOUD | Bootstrap purchase deferred: '+(result.reason??'API rejected'));
    }
   }
   await writeState(ns,KEY,{done,at:Date.now()});
  }
 }catch(e){ns.tprint('BAF CLOUD | Bootstrap purchase unavailable: '+String(e));}
 // Spawn releases this phase before resuming bootstrap; income workers were untouched.
 if(allowed()&&ns.fileExists(BOOT,'home')&&canReplacePhase({max:ns.getServerMaxRam('home'),used:ns.getServerUsedRam('home'),current:ns.getScriptRam('Core/Bootstrap/cloud-seed.js','home'),next:ns.getScriptRam(BOOT,'home')}))ns.spawn(BOOT,{threads:1,spawnDelay:0},...ns.args);
 else ns.tprint('BAF CLOUD | Bootstrap resume blocked; inspect RAM and processes');
}
