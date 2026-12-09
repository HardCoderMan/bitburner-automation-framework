import {singularityAccess} from '../../Core/Capabilities/access.js';
import {collectOffers,factionTargets} from '../Augmentation/augmentation-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {loadConfig} from '../../Core/Config/config.js';
export function validSleeve(s){return !!s&&[s.shock,s.sync].every(Number.isFinite)&&s.shock>=0&&s.shock<=100&&s.sync>=0&&s.sync<=100;}
export function healthySleeve(s){return validSleeve(s)&&s.shock===0&&s.sync===100;}
export function recoveryPlan(sleeves){return sleeves.map((s,i)=>({i,task:!validSleeve(s)?null:s.shock>0?'shock':s.sync<100?'sync':null})).filter(x=>x.task);}
// Recovery and synchronization complete automatically in game v3.0.2.
 // Preserve an already running recovery task rather than resetting its work.
export function reconcileRecovery(api,sleeves){
 let started=0,continuing=0,rejected=0;
 for(const {i} of recoveryPlan(sleeves)){
  const fresh=api.getSleeve(i);
  const step=recoveryPlan([fresh])[0];if(!step)continue;
  const expected=step.task==='shock'?'RECOVERY':'SYNCHRO';
  const current=api.getTask(i);
  if(current?.type===expected){continuing++;continue;}
  const ok=step.task==='shock'?api.setToShockRecovery(i):api.setToSynchronize(i);
  if(ok===true&&api.getTask(i)?.type===expected)started++;else rejected++;
 }
 return {started,continuing,rejected};
}
export function sleevePurchases(ns,sleeves){const cfg=loadConfig(ns),api=ns.sleeve;let remaining=spendingLimit(ns.getServerMoneyAvailable('home'),cfg,{fraction:.01}),count=0;
 for(const [i,s] of sleeves.entries()){if(!healthySleeve(s)||!healthySleeve(api.getSleeve(i)))continue;const offers=api.getSleevePurchasableAugs(i).filter(a=>Number.isFinite(a.cost)&&a.cost>0).sort((a,b)=>a.cost-b.cost);for(const a of offers){const fresh=api.getSleevePurchasableAugs(i).find(x=>x.name===a.name);if(!fresh||!Number.isFinite(fresh.cost)||fresh.cost<=0||fresh.cost!==a.cost)continue;if(!healthySleeve(api.getSleeve(i)))break;const p=purchaseWithinPolicy(ns,cfg,fresh.cost,()=>api.purchaseSleeveAug(i,a.name),{remaining});if(p.ok&&p.result){remaining-=fresh.cost;count++;break;}}}return count;}
/** Only idle, synchronized sleeves; one successful assignment per requested faction. */
export function assignIdleFaction(api,sleeves,factions,faction,work){
 if(!factions.includes(faction)||!['hacking','field','security'].includes(work))return false;
 for(const [i,s] of sleeves.entries()){if(!healthySleeve(s)||!healthySleeve(api.getSleeve(i))||api.getTask(i)!==null)continue;try{if(api.setToFactionWork(i,faction,work)===true&&api.getTask(i)?.type==='FACTION'&&api.getTask(i)?.factionName===faction)return true;}catch{}}
 return false;
}
/** Choose reachable faction reputation deficits without replacing active sleeve/player work. */
export function assignFactionGoals(api,sleeves,goals,currentWork){
 const busy=new Set([currentWork?.factionName,...sleeves.map((_,i)=>api.getTask(i)?.factionName)].filter(Boolean));let count=0;
 const sorted=[...goals].filter(g=>typeof g.faction==='string'&&Number.isFinite(g.deficit)&&g.deficit>0).sort((a,b)=>Number(b.name==='The Red Pill')-Number(a.name==='The Red Pill')||a.deficit-b.deficit||a.faction.localeCompare(b.faction));
 for(const g of sorted){if(busy.has(g.faction))continue;for(const work of ['hacking','field','security']){if(assignIdleFaction(api,sleeves,[g.faction],g.faction,work)){busy.add(g.faction);count++;break;}}}return count;
}
export async function main(ns){const log=createLogger(ns,'SLEEVE',{output:'terminal'}),mode=ns.args[0]??'--check';if((mode==='--faction'?ns.args.length!==3:ns.args.length>1)||!['--check','--recover','--train-idle','--manage','--faction'].includes(mode))return log.warn('Usage: baf sleeve [--check|--recover|--train-idle|--manage|--faction FACTION WORK]');try{if(!advancedReady(ns,'sleeve',log,mode!=='--check'))return;const api=ns.sleeve,sleeves=Array.from({length:api.getNumSleeves()},(_,i)=>api.getSleeve(i));for(const [i,s] of sleeves.entries())log.info(`Sleeve ${i} · shock ${s.shock} · sync ${s.sync}`);if(mode==='--check')return;if(mode==='--faction'){const ok=assignIdleFaction(api,sleeves,ns.getPlayer().factions,ns.args[1],ns.args[2]);log.info(ok?'Idle sleeve assigned to faction':'No eligible idle sleeve or faction work rejected');return;}const recovery=reconcileRecovery(api,sleeves);log.info(`${recovery.started} recovery tasks started | ${recovery.continuing} continuing | ${recovery.rejected} unverified`);if(mode==='--manage'&&loadConfig(ns).automation.advancedStrategy&&singularityAccess(ns)===true){try{const sg=ns.singularity;const goals=factionTargets(collectOffers(sg,ns.getPlayer().factions),sg.getOwnedAugmentations(true),Infinity,{includeRedPill:true});log.info(`${assignFactionGoals(api,sleeves,goals,sg.getCurrentWork())} idle sleeves assigned to unmet faction goals`);}catch(e){log.warn('Faction goal evaluation unavailable: '+String(e));}}if(mode==='--train-idle'||mode==='--manage'){let count=0;for(const [i,s] of sleeves.entries()){if(healthySleeve(s)&&healthySleeve(api.getSleeve(i))&&api.getTask(i)===null&&api.setToCommitCrime(i,'Shoplift')===true&&api.getTask(i)?.type==='CRIME')count++;}log.info(`${count} idle sleeves assigned Shoplift; existing productive tasks preserved`);}if(mode==='--manage')log.info(`${sleevePurchases(ns,sleeves.map((_,i)=>api.getSleeve(i)))} augmentations purchased within budget`);}catch(e){log.warn(String(e));}}
