import {singularityAccess} from '../../Core/Capabilities/access.js';
import {collectOffers,factionTargets} from '../Augmentation/augmentation-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {loadConfig} from '../../Core/Config/config.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export function validSleeve(s){return !!s&&[s.shock,s.sync].every(Number.isFinite)&&s.shock>=0&&s.shock<=100&&s.sync>=0&&s.sync<=100;}
export function healthySleeve(s){return validSleeve(s)&&s.shock===0&&s.sync===100;}
export function recoveryPlan(sleeves){return sleeves.map((s,i)=>({i,task:!validSleeve(s)?null:s.shock>0?'shock':s.sync<100?'sync':null})).filter(x=>x.task);}
// Recovery and synchronization complete automatically in game v3.0.2.
 // Preserve an already running recovery task rather than resetting its work.
export function reconcileRecovery(api,sleeves,permitted=()=>true){
 let started=0,continuing=0,rejected=0;
 for(const {i} of recoveryPlan(sleeves)){
  const fresh=api.getSleeve(i);
  const step=recoveryPlan([fresh])[0];if(!step)continue;
  const expected=step.task==='shock'?'RECOVERY':'SYNCHRO';
  const current=api.getTask(i);
  if(current?.type===expected){continuing++;continue;}
  if(!permitted())break;
  const ok=step.task==='shock'?api.setToShockRecovery(i):api.setToSynchronize(i);
  if(ok===true&&api.getTask(i)?.type===expected)started++;else {rejected++;break;}
 }
 return {started,continuing,rejected};
}
// Verify observed installed augmentation inventory, not merely an API acknowledgement.
export function sleeveAugOutcome(before,after,name,accepted){
 const valid=a=>Array.isArray(a)&&Array.from(a).every(x=>typeof x==='string'&&x.length>0)&&new Set(a).size===a.length;
 if(!valid(before)||!valid(after)||before.includes(name)||typeof accepted!=='boolean')return 'unknown';
 if(accepted&&after.length===before.length+1&&after.includes(name)&&before.every(x=>after.includes(x)))return 'confirmed';
 if(!accepted&&after.length===before.length&&before.every(x=>after.includes(x)))return 'rejected';
 return 'unknown';
}
export function sleevePurchases(ns,sleeves,permitted=()=>true){
 const cfg=loadConfig(ns),api=ns.sleeve;let remaining=spendingLimit(ns.getServerMoneyAvailable('home'),cfg,{fraction:.01}),count=0;
 for(const [i,s] of sleeves.entries()){
  if(!permitted())return count;
  if(!healthySleeve(s)||!healthySleeve(api.getSleeve(i)))continue;
  const offers=api.getSleevePurchasableAugs(i).filter(a=>typeof a?.name==='string'&&Number.isFinite(a.cost)&&a.cost>0).sort((a,b)=>a.cost-b.cost);
  for(const a of offers){
   const fresh=api.getSleevePurchasableAugs(i).find(x=>x.name===a.name);
   if(!fresh||!Number.isFinite(fresh.cost)||fresh.cost<=0||fresh.cost!==a.cost)continue;
   if(!healthySleeve(api.getSleeve(i))||!permitted())break;
   if(fresh.cost>remaining)continue;
   const before=api.getSleeveAugmentations(i);
   if(!Array.isArray(before)||before.includes(a.name)||sleeveAugOutcome(before,before,a.name,false)!=='rejected')throw Error('Sleeve augmentation inventory unverified');
   const p=purchaseWithinPolicy(ns,cfg,fresh.cost,()=>api.purchaseSleeveAug(i,a.name),{remaining});
   if(p.ok){remaining-=fresh.cost;const outcome=sleeveAugOutcome(before,api.getSleeveAugmentations(i),a.name,p.result);
    if(outcome==='unknown')throw Error('Sleeve augmentation purchase unverified; stop pass');
    if(outcome==='confirmed'){count++;break;}
   }
  }
 }
 return count;
}
/** Only idle, synchronized sleeves; one successful assignment per requested faction. */
export function assignIdleFaction(api,sleeves,factions,faction,work,permitted=()=>true){
 if(!factions.includes(faction)||!['hacking','field','security'].includes(work))return false;
 for(const [i,s] of sleeves.entries()){if(!permitted())return false;if(!healthySleeve(s)||!healthySleeve(api.getSleeve(i))||api.getTask(i)!==null)continue;try{if(api.setToFactionWork(i,faction,work)===true&&api.getTask(i)?.type==='FACTION'&&api.getTask(i)?.factionName===faction)return true;}catch{}}
 return false;
}
/** Choose reachable faction reputation deficits without replacing active sleeve/player work. */
export function assignFactionGoals(api,sleeves,goals,currentWork,permitted=()=>true){
 const busy=new Set([currentWork?.factionName,...sleeves.map((_,i)=>api.getTask(i)?.factionName)].filter(Boolean));let count=0;
 const sorted=[...goals].filter(g=>typeof g.faction==='string'&&Number.isFinite(g.deficit)&&g.deficit>0).sort((a,b)=>Number(b.name==='The Red Pill')-Number(a.name==='The Red Pill')||a.deficit-b.deficit||a.faction.localeCompare(b.faction));
 for(const g of sorted){if(busy.has(g.faction))continue;for(const work of ['hacking','field','security']){if(assignIdleFaction(api,sleeves,[g.faction],g.faction,work,permitted)){busy.add(g.faction);count++;break;}}}return count;
}
export async function main(ns){const log=createLogger(ns,'SLEEVE',{output:'terminal'}),mode=ns.args[0]??'--check';if((mode==='--faction'?ns.args.length!==3:ns.args.length>1)||!['--check','--recover','--train-idle','--manage','--faction'].includes(mode))return log.warn('Usage: baf sleeve [--check|--recover|--train-idle|--manage|--faction FACTION WORK]');try{if(!advancedReady(ns,'sleeve',log,mode!=='--check'))return;const permitted=()=>advancedReady(ns,'sleeve',log,true)&&!maintenanceActive(ns.ps('home'));const api=ns.sleeve,sleeves=Array.from({length:api.getNumSleeves()},(_,i)=>api.getSleeve(i));for(const [i,s] of sleeves.entries())log.info(`Sleeve ${i} · shock ${s.shock} · sync ${s.sync}`);if(mode==='--check')return;if(mode==='--faction'){const ok=assignIdleFaction(api,sleeves,ns.getPlayer().factions,ns.args[1],ns.args[2],permitted);log.info(ok?'Idle sleeve assigned to faction':'No eligible idle sleeve or faction work rejected');return;}const recovery=reconcileRecovery(api,sleeves,permitted);log.info(`${recovery.started} recovery tasks started | ${recovery.continuing} continuing | ${recovery.rejected} unverified`);if(recovery.rejected)return log.warn('Recovery outcome unverified; remaining work deferred');if(mode==='--manage'&&loadConfig(ns).automation.advancedStrategy&&singularityAccess(ns)===true){try{const sg=ns.singularity;const goals=factionTargets(collectOffers(sg,ns.getPlayer().factions),sg.getOwnedAugmentations(true),Infinity,{includeRedPill:true});log.info(`${assignFactionGoals(api,sleeves,goals,sg.getCurrentWork(),permitted)} idle sleeves assigned to unmet faction goals`);}catch(e){log.warn('Faction goal evaluation unavailable: '+String(e));}}if(mode==='--train-idle'||mode==='--manage'){let count=0;for(const [i,s] of sleeves.entries()){if(!permitted())break;if(healthySleeve(s)&&healthySleeve(api.getSleeve(i))&&api.getTask(i)===null){const accepted=api.setToCommitCrime(i,'Shoplift'),after=api.getTask(i);if(accepted===true&&after?.type==='CRIME'&&String(after.crimeType).toLowerCase()==='shoplift')count++;else if(accepted!==false||after!==null)throw Error('Sleeve crime task unverified; stop pass');}}log.info(`${count} idle sleeves assigned Shoplift; existing productive tasks preserved`);}if(mode==='--manage')log.info(`${sleevePurchases(ns,sleeves.map((_,i)=>api.getSleeve(i)),permitted)} augmentations purchased within budget`);}catch(e){log.warn(String(e));}}
