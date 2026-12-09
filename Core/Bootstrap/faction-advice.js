import {canReplacePhase} from '../Resources/placement.js';
import {bootstrapFlags} from './options.js';
import {collectFactionBasics,ADVICE_KEY} from '../Resources/faction-advice.js';
import {publishAdvice} from '../Resources/faction-advice-state.js';
import {writeState,isLocked} from '../State/state.js';
import {bootstrapConflict} from './ownership.js';
import {fullSession} from '../Resources/engine.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
const BOOT='Core/Bootstrap/bootstrap.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||!bootstrapFlags(ns.args))return;
 const allowed=()=>!bootstrapConflict(ns.ps('home'),ns.pid)&&!maintenanceActive(ns.ps('home'))&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return ns.tprint('BAF FACTION | Bootstrap advice blocked');
 try{await publishAdvice(ns,collectFactionBasics(ns));}catch(e){ns.tprint('BAF FACTION | Advice unavailable: '+String(e));try{await writeState(ns,ADVICE_KEY,{at:Date.now(),rows:[],work:null});}catch{}}
 if(allowed()&&ns.fileExists(BOOT,'home')&&canReplacePhase({max:ns.getServerMaxRam('home'),used:ns.getServerUsedRam('home'),current:ns.getScriptRam('Core/Bootstrap/faction-advice.js','home'),next:ns.getScriptRam(BOOT,'home')}))ns.spawn(BOOT,{threads:1,spawnDelay:0},...ns.args);
 else ns.tprint('BAF FACTION | Bootstrap resume blocked; inspect RAM and processes');
}
