import {advancedAccess} from '../../Core/Capabilities/advanced-access.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {isLocked,readState} from '../../Core/State/state.js';
import {candidates as eligible,backdoorEligible} from './backdoor-check.js';
export function pathTo(ns,from,to){const q=[[from]],seen=new Set([from]);for(let i=0;i<q.length;i++){const p=q[i],h=p.at(-1);if(h===to)return p;for(const n of ns.scan(h))if(!seen.has(n)){seen.add(n);q.push([...p,n]);}}return null;}

// Backdoor work and terminal travel are exclusive. Unknown work state is not idle.
export function managedFactionWork(work,record){return record?.status==='active'&&work?.type==='FACTION'&&work.factionName===record.data?.faction&&String(work.factionWorkType).toLowerCase()===record.data?.kind;}
export function backdoorWorkReady({work,bladeAccess,bladeMember,bladeAction,simulacrum=false,managedFaction=false}){
 // 3.0.2 Singularity.installBackdoor does not stop Player.currentWork.
 if(work!==null&&!managedFaction)return false;
 if(bladeAccess===false)return true;
 if(bladeAccess!==true)return false;
 return bladeMember===false||(bladeMember===true&&(simulacrum===true||bladeAction===null||bladeAction?.type==='Idle'));
}
export function canRestoreTerminal(current,expected){return typeof current==='string'&&current===expected;}
function workReady(ns){
 try{
  const bladeAccess=advancedAccess(ns,'bladeburner');
  const work=ns.singularity.getCurrentWork(),managedFaction=managedFactionWork(work,readState(ns,'faction-work'));
  if(bladeAccess!==true)return backdoorWorkReady({work,bladeAccess,managedFaction});
  const bladeMember=ns.bladeburner.inBladeburner();
  return backdoorWorkReady({work,bladeAccess,bladeMember,
   bladeAction:bladeMember?ns.bladeburner.getCurrentAction():null,
   managedFaction,simulacrum:ns.singularity.getOwnedAugmentations(false).includes("The Blade's Simulacrum")});
 }catch{return false;}
}
export const SCHEDULED_BACKDOOR_LIMIT=4;
export const SCHEDULED_BACKDOOR_WINDOW_MS=60000;
export async function main(ns){const log=createLogger(ns,'BACKDOOR',{output:'terminal'});const apply=ns.args.includes('--apply');if(ns.getHostname()!=='home'||ns.args.length>2||ns.args.some(a=>!['--check','--apply','--scheduled'].includes(a))||(apply&&ns.args.includes('--check')))return log.warn('Usage: baf backdoor [--check|--apply]');
 try{const candidates=eligible(ns);if(!ns.args.includes('--scheduled')||candidates.length)log.info(`${candidates.length} eligible normal servers: ${candidates.join(', ')||'none'}`);if(!apply||!candidates.length)return;
 const r=ns.getResetInfo();if(r.currentNode!==4&&!(r.ownedSF.get(4)>0))return log.warn('Singularity locked');if(fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return log.warn('Safety lock active');if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Already running');
 const origin=ns.singularity.getCurrentServer();let expected=origin;
 const permitted=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 const moveTerminal=to=>{if(!canRestoreTerminal(ns.singularity.getCurrentServer(),expected))throw Error('Terminal location changed externally');const p=pathTo(ns,expected,to);if(!p)throw Error('No route');for(const h of p.slice(1)){if(!ns.singularity.connect(h))throw Error(`Cannot connect ${h}`);expected=h;}};
 if(!workReady(ns))return log.warn('Existing player work, Bladeburner action or unknown work state; backdoor deferred. Manual backdoor when idle: '+candidates.join(', '));
 try{
  const scheduled=ns.args.includes('--scheduled'),started=Date.now();let attempts=0;
  for(const h of candidates){
   if(scheduled&&(attempts>=SCHEDULED_BACKDOOR_LIMIT||Date.now()-started>=SCHEDULED_BACKDOOR_WINDOW_MS))break;
   if(!permitted()||!workReady(ns)||!canRestoreTerminal(ns.singularity.getCurrentServer(),expected))break;
   if(!backdoorEligible(ns,h))continue;
   moveTerminal(h);if(!permitted()||!workReady(ns)||!canRestoreTerminal(ns.singularity.getCurrentServer(),expected)||!backdoorEligible(ns,h))break;
   attempts++;log.info(`Installing backdoor: ${h}`);await ns.singularity.installBackdoor();
   if(ns.getServer(h).backdoorInstalled)log.success(h);else log.warn(`Not installed: ${h}`);
  }
 }finally{
  if(canRestoreTerminal(ns.singularity.getCurrentServer(),expected)){
   const moved=expected!==origin;moveTerminal(origin);
   if(moved){if(ns.singularity.getCurrentServer()===origin)log.success('Terminal restored and verified: '+origin);else log.warn('Terminal restoration could not be verified: '+origin);}
  }else log.warn('Terminal changed externally; current connection preserved');
 }
 }catch(e){log.error(String(e));}}
