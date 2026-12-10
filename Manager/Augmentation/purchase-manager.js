import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {managedGrowthCash,protectedPlayerCash} from '../../Core/Resources/program-savings.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {loadConfig} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {collectOffers,eligible,freshAugmentationOffer,managedSupervisorPid,autoAugmentationDecision,verifiedAugmentationPurchase} from './augmentation-policy.js';
export {eligible};
export function autoPurchaseAllowed(profile,policy,processes){return autoAugmentationDecision(profile,policy,'aug-purchase',processes)==='AUTHORIZED';}
// Explain an empty selection without changing eligibility or purchase authorization.
export function purchaseBlocker(rows,owned,budget,allowNeuroFlux){
 const unrestricted=eligible(rows,owned,Number.MAX_VALUE,{allowNeuroFlux});
 if(unrestricted.length)return 'No eligible purchase within remaining budget';
 if(!allowNeuroFlux&&eligible(rows,owned,Number.MAX_VALUE,{allowNeuroFlux:true}).some(r=>r.name==='NeuroFlux Governor'))return 'NeuroFlux Governor is the only eligible offer; automatic NeuroFlux purchases are disabled';
 return 'No eligible augmentation: reputation, prerequisites or ownership requirements not met';
}
export async function main(ns){
 const log=createLogger(ns,'AUG-PURCHASE',{output:'terminal'}),[mode='--check',limit=1]=ns.args;
 if(singularityAccess(ns)!==true||ns.getHostname()!=='home')return log.warn('Singularity LOCKED or home required');
 if(!['--check','--apply','--auto'].includes(mode)||ns.args.length>2||!Number.isSafeInteger(Number(limit))||Number(limit)<1||Number(limit)>50||(mode==='--auto'&&ns.args.length!==1))return log.warn('Usage: --check | --apply [1-50 purchases]');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Purchase manager already running');
 try{const s=ns.singularity,cfg=loadConfig(ns),policy=cfg.automation;let budget=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available*policy.augmentationBudgetFraction;
 const permitted=()=>!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!ns.ps('home').some(p=>/^(Tools\/(Updater|Installer|Rollback)\/|Manager\/Augmentation\/(reset-manager|augmentation-manager)\.js$)/.test(p.filename.replace(/^\//,'')));
 const originalPid=managedSupervisorPid(ns.ps('home'));
 const authorized=()=>{const processes=ns.ps('home');return originalPid!==null&&managedSupervisorPid(processes)===originalPid&&autoPurchaseAllowed(readState(ns,'system-profile'),loadConfig(ns).automation,processes);};
 if(mode==='--auto'&&!authorized()){ns.print('Automatic augmentation purchase not authorized by current config/profile/controller');return;}
 if(mode!=='--check'&&!permitted())return log.warn('Exclusive operation active; augmentation purchase deferred');
 const max=mode==='--auto'?policy.augmentationMaxPurchases:Number(limit);
 for(let i=0;i<max;i++){
 const owned=s.getOwnedAugmentations(true),rows=collectOffers(s,ns.getPlayer().factions);
 const capacity=mode==='--auto'?managedGrowthCash(ns,cfg):null;
 const candidates=eligible(rows,owned,Math.min(budget,capacity?capacity.surplus:cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available),{allowNeuroFlux:mode!=='--auto'||policy.autoNeuroFlux,preferred:policy.preferredAugmentations});
 if(mode==='--check'){for(const r of candidates)log.info(`${r.name} @ ${r.faction}: $${ns.format.number(r.price)}`);return log.info(`${candidates.length} eligible unique offers; no purchases`);}
 const r=candidates[0];if(!r)return log.info(purchaseBlocker(rows,owned,budget,mode!=='--auto'||policy.autoNeuroFlux));
 if(!permitted()||(mode==='--auto'&&!authorized()))return log.warn('Purchase permission changed; stopped');
 const fresh=freshAugmentationOffer(s,ns.getPlayer().factions,r,{allowNeuroFlux:mode!=='--auto'||loadConfig(ns).automation.autoNeuroFlux});
 if(!fresh)return log.warn(`Purchase deferred: ${r.name} (quote, ownership or requirements changed)`);
 if(!permitted()||(mode==='--auto'&&!authorized()))return log.warn('Purchase permission changed; stopped');
 const before=s.getOwnedAugmentations(true),latest=loadConfig(ns);
 if(mode==='--auto'&&(!authorized()||i>=latest.automation.augmentationMaxPurchases||fresh.name==='NeuroFlux Governor'&&!latest.automation.autoNeuroFlux))return log.warn('Purchase permission changed; stopped');
 const currentCapacity=cashCapacity(ns.getServerMoneyAvailable('home'),latest).available;
 const protectedCash=mode==='--auto'?protectedPlayerCash(ns,latest):0;
 if(protectedCash===null)return log.warn('Managed cash reserve unavailable; stopped');
 const remaining=Math.min(budget,currentCapacity*latest.automation.augmentationBudgetFraction);
 const purchase=purchaseWithinPolicy(ns,latest,fresh.price,()=>s.purchaseAugmentation(fresh.faction,fresh.name),{remaining,extraReserve:mode==='--auto'?Math.max(protectedCash,managedGrowthCash(ns,latest).protectedCash):0});
 if(!purchase.ok||!purchase.result)return log.warn(`Purchase rejected: ${r.name} (${purchase.reason??'API'})`);
 budget-=fresh.price;
 if(!verifiedAugmentationPurchase(before,s.getOwnedAugmentations(true),fresh.name))return log.warn('Purchase API accepted but queued ownership could not be verified; pass stopped: '+fresh.name);
 log.success(`Purchased ${fresh.name} from ${fresh.faction} | $ ${ns.format.number(fresh.price)} | ownership verified`);
 }
 }catch(e){log.warn(String(e));}
}
