import {singularityAccess} from '../../Core/Capabilities/access.js';
import {collectOffers,factionTargets} from '../Augmentation/augmentation-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {protectedPlayerCash} from '../../Core/Resources/program-savings.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {loadConfig} from '../../Core/Config/config.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {validSleeve,healthySleeve,recoveryPlan,reconcileRecovery} from './recovery-policy.js';
export {validSleeve,healthySleeve,recoveryPlan,reconcileRecovery};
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
   const extraReserve=protectedPlayerCash(ns,cfg);if(extraReserve===null)return count;
   const p=purchaseWithinPolicy(ns,cfg,fresh.cost,()=>api.purchaseSleeveAug(i,a.name),{remaining,extraReserve});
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
 for(const [i,s] of sleeves.entries()){if(!permitted())return false;if(!healthySleeve(s)||!healthySleeve(api.getSleeve(i))||api.getTask(i)!==null)continue;const accepted=api.setToFactionWork(i,faction,work),after=api.getTask(i);if(accepted===true&&after?.type==='FACTION'&&after.factionName===faction&&String(after.factionWorkType).toLowerCase()===work)return true;if(accepted!==false||after!==null)throw Error('Sleeve faction assignment unverified; stop pass');}
 return false;
}
/** Choose reachable faction reputation deficits without replacing active sleeve/player work. */
export function assignFactionGoals(api,sleeves,goals,currentWork,permitted=()=>true){
 const busy=new Set([currentWork?.factionName,...sleeves.map((_,i)=>api.getTask(i)?.factionName)].filter(Boolean));let count=0;
 const sorted=[...goals].filter(g=>typeof g.faction==='string'&&Number.isFinite(g.deficit)&&g.deficit>0).sort((a,b)=>Number(b.name==='The Red Pill')-Number(a.name==='The Red Pill')||a.deficit-b.deficit||a.faction.localeCompare(b.faction));
 for(const g of sorted){if(busy.has(g.faction))continue;for(const work of ['hacking','field','security']){if(assignIdleFaction(api,sleeves,[g.faction],g.faction,work,permitted)){busy.add(g.faction);count++;break;}}}return count;
}
export async function main(ns){const log=createLogger(ns,'SLEEVE',{output:'terminal'}),mode=ns.args[0]??'--check';if((mode==='--faction'?ns.args.length!==3:ns.args.length>1)||!['--check','--recover','--train-idle','--manage','--faction'].includes(mode))return log.warn('Usage: baf sleeve [--check|--recover|--train-idle|--manage|--faction FACTION WORK]');try{if(!advancedReady(ns,'sleeve',log,mode!=='--check'))return;const permitted=()=>advancedReady(ns,'sleeve',log,true)&&!maintenanceActive(ns.ps('home'));const api=ns.sleeve,sleeves=Array.from({length:api.getNumSleeves()},(_,i)=>api.getSleeve(i));for(const [i,s] of sleeves.entries())log.info(`Sleeve ${i} · shock ${s.shock} · sync ${s.sync}`);if(mode==='--check')return;if(mode==='--faction'){const ok=assignIdleFaction(api,sleeves,ns.getPlayer().factions,ns.args[1],ns.args[2],permitted);log.info(ok?'Idle sleeve assigned to faction':'No eligible idle sleeve or faction work rejected');return;}const recovery=reconcileRecovery(api,sleeves,permitted);log.info(`${recovery.started} recovery tasks started | ${recovery.continuing} continuing | ${recovery.rejected} unverified`);if(recovery.rejected)return log.warn('Recovery outcome unverified; remaining work deferred');if(mode==='--manage'&&loadConfig(ns).automation.advancedStrategy&&singularityAccess(ns)===true){const sg=ns.singularity;const goals=factionTargets(collectOffers(sg,ns.getPlayer().factions),sg.getOwnedAugmentations(true),Infinity,{includeRedPill:true});log.info(`${assignFactionGoals(api,sleeves,goals,sg.getCurrentWork(),permitted)} idle sleeves assigned to unmet faction goals`);}if(mode==='--train-idle'||mode==='--manage'){let count=0;for(const [i,s] of sleeves.entries()){if(!permitted())break;if(healthySleeve(s)&&healthySleeve(api.getSleeve(i))&&api.getTask(i)===null){const accepted=api.setToCommitCrime(i,'Shoplift'),after=api.getTask(i);if(accepted===true&&after?.type==='CRIME'&&String(after.crimeType).toLowerCase()==='shoplift')count++;else if(accepted!==false||after!==null)throw Error('Sleeve crime task unverified; stop pass');}}log.info(`${count} idle sleeves assigned Shoplift; existing productive tasks preserved`);}if(mode==='--manage')log.info(`${sleevePurchases(ns,sleeves.map((_,i)=>api.getSleeve(i)),permitted)} augmentations purchased within budget`);}catch(e){log.warn(String(e));}}
