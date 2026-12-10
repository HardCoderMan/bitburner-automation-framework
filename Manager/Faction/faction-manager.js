import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {playerWorkAvailable} from '../../Core/Resources/player-work.js';
import {advancedAccess} from '../../Core/Capabilities/advanced-access.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {isLocked,readState,writeState} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {collectOffers,factionTargets,endgameOffer,progressionFactionTarget,augmentationRanks} from '../Augmentation/augmentation-policy.js';
import {joinCandidates,CITY_GROUPS,CITY_FACTIONS,factionJoinOutcome} from '../../Core/Resources/faction-join.js';
export {joinCandidates,CITY_GROUPS,CITY_FACTIONS};
export function selectFaction(rows){return rows.filter(r=>Number.isFinite(r.deficit)&&r.deficit>0).sort((a,b)=>a.deficit-b.deficit||a.faction.localeCompare(b.faction))[0]??null;}
export function workTypes(s,faction){try{const types=s.getFactionWorkTypes(faction);if(Array.isArray(types))return ['hacking','field','security'].filter(k=>types.some(t=>String(t).toLowerCase()===k));}catch{}return ['hacking','field','security'];}
export function ownsWork(work,record){return record?.status==='active'&&work?.type==='FACTION'&&work.factionName===record.data?.faction&&String(work.factionWorkType).toLowerCase()===record.data?.kind;}
// Only a verified idle state or the same tracked faction work may be changed.
export function factionWorkTransition(current,latest,record,autoSwitch){
 if(latest===null)return current===null||(autoSwitch===true&&ownsWork(current,record));
 return autoSwitch===true&&ownsWork(current,record)&&ownsWork(latest,record);
}
export function retainFactionWork(current,targets,best,available,ranks=new Map()){
 if(!current||!best||best.faction===current.factionName)return Boolean(current);
 if(best.name==='The Red Pill')return false;
 const reachable=targets.filter(r=>r.price<=available);
 const bestRank=ranks.get(best.name)??Infinity;
 return (reachable.length?reachable:targets).some(r=>r.faction===current.factionName&&(ranks.get(r.name)??Infinity)<=bestRank);
}
// Preview a temporary preference using the same ranking and retention policy
// as managed work. Never write config or start/change player work here.
export function previewFactionPriority(rows,owned,available,preferred,current=null){
 const baseline=progressionFactionTarget(rows,owned,available,'');
 const selected=progressionFactionTarget(rows,owned,available,preferred);
 const targets=factionTargets(rows,owned,Infinity,{includeRedPill:true});
 const ranks=augmentationRanks(rows,owned,preferred);
 return {baseline,selected,rank:selected?(ranks.get(selected.name)??null):null,retain:retainFactionWork(current,targets,selected,available,ranks)};
}
export function startVerifiedFactionWork(s,faction,admit){
 for(const kind of workTypes(s,faction)){
  const before=s.getCurrentWork();if(!admit(before))return null;
  const accepted=s.workForFaction(faction,kind,false),after=s.getCurrentWork();
  const matching=after?.type==='FACTION'&&after.factionName===faction&&String(after.factionWorkType).toLowerCase()===kind;
  if(accepted===true&&matching)return kind;
  if(accepted!==false||JSON.stringify(before)!==JSON.stringify(after))throw Error('Faction work result unverified; preserve current work and stop');
 }
 return null;
}
function canFactionWork(ns,s){try{const access=advancedAccess(ns,'bladeburner');if(access===false)return true;if(access!==true)return false;const b=ns.bladeburner;if(!b.inBladeburner())return true;return playerWorkAvailable({bladeAction:b.getCurrentAction(),simulacrum:s.getOwnedAugmentations(false).includes("The Blade's Simulacrum")});}catch{return false;}}
export async function main(ns){
 const log=createLogger(ns,'FACTION',{output:'terminal'}),[mode='--check',target,amount]=ns.args;
 if(singularityAccess(ns)!==true||ns.getHostname()!=='home')return log.warn('Singularity LOCKED or home required');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&['Manager/Faction/faction-manager.js','Manager/Faction/join-manager.js'].includes(p.filename.replace(/^\//,''))))return;
 if(!['--check','--priority-check','--join','--work','--donate','--auto'].includes(mode)||ns.args.length>(mode==='--donate'?3:['--check','--auto'].includes(mode)?1:2))return log.warn('Usage: --check | --priority-check [AUGMENTATION] | --join FACTION | --work FACTION | --donate FACTION AMOUNT | --auto');
 try{const s=ns.singularity,invites=s.checkFactionInvitations(),factions=ns.getPlayer().factions,cfg=loadConfig(ns);
 if(mode==='--priority-check'){
  if(target!==undefined&&(typeof target!=='string'||!target.trim()||target.length>120||/[;\r\n]/.test(target)))return log.warn('Specify one exact augmentation name');
  const rows=collectOffers(s,factions),owned=s.getOwnedAugmentations(true),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available;
  const work=s.getCurrentWork(),record=readState(ns,'faction-work'),current=ownsWork(work,record)?work:null;
  const targets=factionTargets(rows,owned,Infinity,{includeRedPill:true});
  const baseline=progressionFactionTarget(rows,owned,available,'');
  const describe=r=>r?r.name+' @ '+r.faction+' ('+r.deficit.toFixed(2)+' rep)':'none';
  log.info('Configured preference: '+(cfg.automation.preferredAugmentations||'none')+' | default target: '+describe(baseline));
  const names=target===undefined?[...new Set(targets.map(r=>r.name))].sort():[target];
  let shown=0;
  for(const name of names){
   const p=previewFactionPriority(rows,owned,available,name,current);
   if(target===undefined&&(!p.selected||p.rank===null||p.selected.faction===baseline?.faction||p.retain))continue;
   log.info('Temporary preference: '+name+' | selected: '+describe(p.selected)+' | priority rank: '+(p.rank??'none')+' | retain tracked work: '+p.retain);
   if(++shown>=5)break;
  }
  if(!shown)log.info('No alternative cross-faction priority target under current affordability and reachability');
  return log.info('Read-only priority preview; no configuration or player work changed');
 }
 if(mode==='--check'){const work=s.getCurrentWork(),record=readState(ns,'faction-work'),profile=readState(ns,'system-profile');log.info('Current work: '+(work===null?'idle':work?.type==='FACTION'?String(work.factionName)+' / '+String(work.factionWorkType):String(work?.type??'unknown'))+' | '+(ownsWork(work,record)?'tracked BAF faction work':'not tracked BAF faction work'));log.info('Automatic faction work: '+(profile.status==='active'&&profile.data?.enabled?.faction===true?'enabled':'disabled or unavailable')+' | automatic switching: '+(cfg.automation.autoSwitchFactionWork?'enabled':'disabled'));log.info(`Invitations: ${invites.join(', ')||'none'}`);for(const f of factions)log.info(`${f}: rep ${s.getFactionRep(f).toFixed(2)}, favor ${s.getFactionFavor(f).toFixed(2)}`);const offers=collectOffers(s,factions),owned=s.getOwnedAugmentations(true),best=progressionFactionTarget(offers,owned,cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,cfg.automation.preferredAugmentations),pill=endgameOffer(offers,owned);if(best)log.info(`Next reachable rep target: ${best.name} @ ${best.faction} (${best.deficit.toFixed(2)} rep)`);if(pill)log.info(pill.rep>=pill.required?'The Red Pill reputation ready; acquisition and installation remain manual.':'The Red Pill requires '+(pill.required-pill.rep).toFixed(2)+' more rep');return;}
 const permitted=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!ns.ps('home').some(p=>p.pid!==ns.pid&&['Manager/Faction/faction-manager.js','Manager/Faction/join-manager.js'].includes(p.filename.replace(/^\//,'')))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!permitted())return log.warn('Safety lock or maintenance active');
 if(mode==='--auto'){
   for(const f of joinCandidates(invites,factions,cfg.automation.cityFactionGroup)){
     if(!permitted())return;
     if(joinCandidates(s.checkFactionInvitations(),ns.getPlayer().factions,loadConfig(ns).automation.cityFactionGroup).includes(f)){
      const accepted=s.joinFaction(f),outcome=factionJoinOutcome(accepted,ns.getPlayer().factions,f);
      if(outcome==='unknown')return log.warn('Faction join unverified; stopping pass: '+f);
      if(outcome==='confirmed')log.success(`Joined ${f}`);
     }
   }
   if(ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='Manager/Backdoor/backdoor-manager.js'))return log.info('Backdoor running; faction work deferred');
   const current=s.getCurrentWork(),record=readState(ns,'faction-work');
   if(current!==null&&(!cfg.automation.autoSwitchFactionWork||!ownsWork(current,record)))return ns.print('FACTION | Existing work preserved');
   if(['unknown','invalid'].includes(record.status))return log.warn('Faction work tracking unavailable');
   const owned=s.getOwnedAugmentations(true),rows=collectOffers(s,ns.getPlayer().factions);
   const available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available;
   const targets=factionTargets(rows,owned,Infinity,{includeRedPill:true}),best=progressionFactionTarget(rows,owned,available,cfg.automation.preferredAugmentations);
   if(best&&retainFactionWork(current,targets,best,available,augmentationRanks(rows,owned,cfg.automation.preferredAugmentations)))return ns.print('FACTION | Existing managed faction still has unmet reputation targets');
   if(!best)return ns.print('FACTION | No reachable unmet faction reputation target');
   if(!canFactionWork(ns,s))return log.warn('Bladeburner action active or unknown; faction work deferred');
   const latest=s.getCurrentWork();if(!factionWorkTransition(current,latest,record,cfg.automation.autoSwitchFactionWork))return log.info('Player work changed or unknown; preserved');
   if(!permitted())return log.warn('Safety lock or maintenance active');
   const kind=startVerifiedFactionWork(s,best.faction,work=>permitted()&&canFactionWork(ns,s)&&ns.getPlayer().factions.includes(best.faction)&&factionWorkTransition(current,work,record,loadConfig(ns).automation.autoSwitchFactionWork));if(kind){await writeState(ns,'faction-work',{faction:best.faction,kind});return log.success(`Working for ${best.faction}: ${kind} (${best.name})`);}
   return log.warn('No supported work type accepted');
 }
 if(mode==='--join'){
  if(!permitted()||!s.checkFactionInvitations().includes(target)||ns.getPlayer().factions.includes(target))return log.warn('No current matching invitation or safety gate closed');
  const outcome=factionJoinOutcome(s.joinFaction(target),ns.getPlayer().factions,target);
  return log.info(outcome==='confirmed'?`Joined ${target}`:outcome==='rejected'?'Join rejected':'Join result unverified; inspect membership');
 }
 if(!factions.includes(target))return log.warn('Faction membership required');
 if(mode==='--work'){if(s.getCurrentWork()!==null)return log.warn('Existing player work preserved; stop it manually first');if(!canFactionWork(ns,s))return log.warn('Bladeburner action active or unknown; faction work deferred');const kind=startVerifiedFactionWork(s,target,work=>work===null&&permitted()&&canFactionWork(ns,s)&&ns.getPlayer().factions.includes(target));return log.info(kind?`Working for ${target}: ${kind}`:'Work rejected');}
 const n=Number(amount),cash=ns.getServerMoneyAvailable('home');if(!Number.isFinite(n)||n<=0||n>cash*.05)return log.warn('Donation must be positive and at most 5% of current cash');if(s.getFactionFavor(target)<ns.getFavorToDonate())return log.warn('Insufficient favor');const before=s.getFactionRep(target);if(!Number.isFinite(before)||before<0||!permitted())return log.warn('Donation reputation or safety state unavailable');const result=purchaseWithinPolicy(ns,cfg,n,()=>s.donateToFaction(target,n));if(result.ok&&result.result===true){const after=s.getFactionRep(target);return log.info(Number.isFinite(after)&&after>before?'Donation completed; reputation increase verified':'Donation result unverified; inspect reputation and cash');}log.info(`Donation rejected: ${result.reason??'API'}`);
 }catch(e){log.warn(String(e));}
}
