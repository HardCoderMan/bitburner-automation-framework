import {readState} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {managedGrowthCash} from '../../Core/Resources/program-savings.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {loadConfig} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {collectOffers,eligible,freshAugmentationOffer} from './augmentation-policy.js';
export {eligible};
export function autoPurchaseAllowed(profile,policy,processes){return policy?.autoPurchaseAugmentations===true&&profile?.status==='active'&&profile.data?.enabled?.['aug-purchase']===true&&processes.filter(p=>String(p.filename).replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed')).length===1;}
export async function main(ns){
 const log=createLogger(ns,'AUG-PURCHASE',{output:'terminal'}),[mode='--check',limit=1]=ns.args;
 if(singularityAccess(ns)!==true||ns.getHostname()!=='home')return log.warn('Singularity LOCKED or home required');
 if(!['--check','--apply','--auto'].includes(mode)||ns.args.length>2||!Number.isSafeInteger(Number(limit))||Number(limit)<1||Number(limit)>50||(mode==='--auto'&&ns.args.length!==1))return log.warn('Usage: --check | --apply [1-50 purchases]');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Purchase manager already running');
 try{const s=ns.singularity,cfg=loadConfig(ns),policy=cfg.automation;let budget=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available*policy.augmentationBudgetFraction;
 const permitted=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!ns.ps('home').some(p=>/^(Tools\/(Updater|Installer|Rollback)\/|Manager\/Augmentation\/(reset-manager|augmentation-manager)\.js$)/.test(p.filename.replace(/^\//,'')));
 const authorized=()=>autoPurchaseAllowed(readState(ns,'system-profile'),loadConfig(ns).automation,ns.ps('home'));
 if(mode==='--auto'&&!authorized())return;
 if(mode!=='--check'&&!permitted())return log.warn('Exclusive operation active; augmentation purchase deferred');
 const max=mode==='--auto'?policy.augmentationMaxPurchases:Number(limit);
 for(let i=0;i<max;i++){
 const owned=s.getOwnedAugmentations(true),rows=collectOffers(s,ns.getPlayer().factions);
 const capacity=mode==='--auto'?managedGrowthCash(ns,cfg):null;
 const candidates=eligible(rows,owned,Math.min(budget,capacity?capacity.surplus:cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available),{allowNeuroFlux:mode!=='--auto'||policy.autoNeuroFlux});
 if(mode==='--check'){for(const r of candidates)log.info(`${r.name} @ ${r.faction}: $${ns.format.number(r.price)}`);return log.info(`${candidates.length} eligible unique offers; no purchases`);}
 const r=candidates[0];if(!r)return log.info('No eligible purchase within remaining budget');
 if(!permitted()||(mode==='--auto'&&!authorized()))return log.warn('Purchase permission changed; stopped');
 const fresh=freshAugmentationOffer(s,ns.getPlayer().factions,r,{allowNeuroFlux:mode!=='--auto'||loadConfig(ns).automation.autoNeuroFlux});
 if(!fresh)return log.warn(`Purchase deferred: ${r.name} (quote, ownership or requirements changed)`);
 if(!permitted()||(mode==='--auto'&&!authorized()))return log.warn('Purchase permission changed; stopped');
 const purchase=purchaseWithinPolicy(ns,cfg,fresh.price,()=>s.purchaseAugmentation(fresh.faction,fresh.name),{remaining:budget,extraReserve:mode==='--auto'?managedGrowthCash(ns,cfg).protectedCash:0});
 if(!purchase.ok||!purchase.result)return log.warn(`Purchase rejected: ${r.name} (${purchase.reason??'API'})`);
 budget-=r.price;log.success(`Purchased ${r.name} from ${r.faction}`);
 }
 }catch(e){log.warn(String(e));}
}
