import {loadConfig} from '../../Core/Config/config.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {isLocked} from '../../Core/State/state.js';
export function budget(cash){return Math.max(0,Math.min(cash*.25,cash-1e6));}
export async function main(ns){
 const log=createLogger(ns,'PROGRAMS',{output:'terminal'}); const apply=ns.args.includes('--apply');
 if(ns.getHostname()!=='home'||ns.args.some(a=>!['--check','--apply','--scheduled'].includes(a))||ns.args.length>2||(apply&&ns.args.includes('--check')))return log.warn('Usage: baf programs [--check|--apply]');
 try{const r=ns.getResetInfo();if(r.currentNode!==4&&!(r.ownedSF.get(4)>0))return log.warn('Singularity locked: BitNode 4 / Source-File 4 required');
 if(apply&&['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return log.warn('Safety lock active');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Already running');
 const cfg=loadConfig(ns);let remaining=Math.min(budget(ns.getServerMoneyAvailable('home')),spendingLimit(ns.getServerMoneyAvailable('home'),cfg,{extraReserve:1e6}));
 if(!ns.hasTorRouter()){log.info('TOR router required ($200k)');if(!apply||remaining<200000)return;const tor=purchaseWithinPolicy(ns,cfg,200000,()=>ns.singularity.purchaseTor(),{remaining,extraReserve:1e6});if(!tor.ok||!tor.result)return log.warn('TOR purchase deferred: '+(tor.reason??'API rejected'));remaining-=200000;log.success('TOR purchased');}
 const programs=ns.singularity.getDarkwebPrograms().filter(p=>!ns.fileExists(p,'home')).map(p=>({p,cost:ns.singularity.getDarkwebProgramCost(p)})).filter(x=>Number.isFinite(x.cost)&&x.cost>0).sort((a,b)=>a.cost-b.cost);
 for(const {p,cost} of programs){log.info(`${p}: $${ns.format.number(cost)}`);if(apply&&cost<=remaining&&cost<=budget(ns.getServerMoneyAvailable('home'))){const quote=ns.singularity.getDarkwebProgramCost(p);if(!Number.isFinite(quote)||quote<=0||quote>budget(ns.getServerMoneyAvailable('home')))continue;const purchase=purchaseWithinPolicy(ns,cfg,quote,()=>ns.singularity.purchaseProgram(p),{remaining,extraReserve:1e6});if(purchase.ok&&purchase.result){remaining-=quote;log.success(`Purchased ${p}`);}else log.warn(`Purchase deferred: ${p} (${purchase.reason??'API rejected'})`);}}
 if(!ns.args.includes('--scheduled')||programs.length)log.success(apply?'Purchase pass completed':'Preview complete; no purchases');
 }catch(e){log.error(String(e));}
}
