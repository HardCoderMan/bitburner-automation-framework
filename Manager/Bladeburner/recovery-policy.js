import {playerWorkAvailable} from '../../Core/Resources/player-work.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const actionType=type=>({Contracts:'Contract',Operations:'Operation',BlackOps:'BlackOp','Black Operations':'BlackOp'}[type]??type);
export function sameBladeAction(a,b){
 if(a===null||b===null)return a===b;
 return typeof a?.type==='string'&&typeof b?.type==='string'&&actionType(a.type)===actionType(b.type)&&a.name===b.name&&(a.type==='Idle'||typeof a.name==='string');
}
export function startVerifiedBladeAction(b,before,type,name,permitted,eligible=()=>true){
 if(!permitted()||!eligible()||!sameBladeAction(before,b.getCurrentAction()))return false;
 const accepted=b.startAction(type,name),after=b.getCurrentAction();
 if(accepted===true&&sameBladeAction({type,name},after))return true;
 if(accepted===false&&sameBladeAction(before,after))return false;
 throw Error('Bladeburner action result unverified; stop pass');
}
export function bladeActionReplaceable(action,strategy=false){
 return action===null||action?.type==='Idle'||(action?.type==='General'&&['Hyperbolic Regeneration Chamber','Diplomacy',...(strategy?['Field Analysis']:[])].includes(action.name));
}

export function bladeContext(ns,log,mode){if(!advancedReady(ns,'bladeburner',log,mode!=='--check'))return;const b=ns.bladeburner;if(!b.inBladeburner()){log.warn('Bladeburner membership required');return null;}const [stamina,max]=b.getStamina();log.info(`Rank ${b.getRank()} · stamina ${stamina.toFixed(1)}/${max.toFixed(1)}`);if(mode==='--check'||![stamina,max].every(Number.isFinite)||!(max>0)||stamina<0||stamina>max)return null;
 const permitted=()=>{if(!advancedReady(ns,'bladeburner',log,true)||maintenanceActive(ns.ps('home')))return false;const access=singularityAccess(ns);if(access===false)return true;if(access!==true)return false;const s=ns.singularity;return playerWorkAvailable({work:s.getCurrentWork(),forBladeburner:true,simulacrum:s.getOwnedAugmentations(false).includes("The Blade's Simulacrum")});};
 const freshStamina=()=>{const [s,m]=b.getStamina();return Number.isFinite(s)&&Number.isFinite(m)&&m>0&&s>=0&&s<=m?s/m:null;};
 const current=b.getCurrentAction();if(/black/i.test(current?.type??'')){log.info('BlackOp preserved');return null;}const access=singularityAccess(ns);if(access===null){log.warn('Player work access unknown; action deferred');return null;}if(access===true){const s=ns.singularity;if(!playerWorkAvailable({work:s.getCurrentWork(),forBladeburner:true,simulacrum:s.getOwnedAugmentations(false).includes("The Blade's Simulacrum")})){log.warn('Existing player work preserved');return null;}}
 return {b,stamina,max,permitted,freshStamina,current};
}
export function recoverBlade(ns,log,ctx,mode){
 const {b,stamina,max,current,permitted,freshStamina}=ctx;
 if(stamina/max<.5){
  if(!bladeActionReplaceable(current,loadConfig(ns).automation.advancedStrategy)){log.info('Existing action preserved; recovery deferred');return true;}
  if(current?.name!=='Hyperbolic Regeneration Chamber'&&startVerifiedBladeAction(b,current,'General','Hyperbolic Regeneration Chamber',permitted,()=>{const s=freshStamina();return s!==null&&s<.5;}))log.success('Recovery started');
  return true;
 }
 if(mode==='--recover'){log.info('Recovery not required');return true;}
 return false;
}
