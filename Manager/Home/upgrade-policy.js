import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {isLocked} from '../../Core/State/state.js';
export function executeUpgrade(ns,label,costFn,applyFn){
 const log=createLogger(ns,'HOME',{output:'terminal'});
 if(ns.getHostname()!=='home')return log.warn('Run on home');
 if(singularityAccess(ns)!==true)return log.warn('Singularity locked or unknown; upgrade manually');
 if(ns.args.some(a=>!['--check','--apply','--cores'].includes(a))||(ns.args.includes('--check')&&ns.args.includes('--apply')))return log.warn('Invalid upgrade arguments');
 try{const cost=costFn(),available=cashCapacity(ns.getServerMoneyAvailable('home'),loadConfig(ns)).available*.05;
 log.info(`${label} upgrade: $${ns.format.number(cost)}; budget $${ns.format.number(available)}`);
 if(!ns.args.includes('--apply'))return;
 if(fullSession(ns)||isLocked(ns,'augmentation-lock'))return log.warn('Safety lock active');
 if(!Number.isFinite(cost)||cost<=0||cost>available)return log.warn('Upgrade outside budget or unavailable');
 const result=purchaseWithinPolicy(ns,loadConfig(ns),cost,applyFn,{remaining:available});if(result.ok&&result.result)log.success(`${label} upgraded`);else log.warn('Upgrade rejected');
 }catch(e){log.error(String(e));}
}
