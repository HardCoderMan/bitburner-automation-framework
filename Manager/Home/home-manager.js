import {collectCapabilities} from '../../Core/Capabilities/capabilities.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {isLocked} from '../../Core/State/state.js';
export async function main(ns){
 const log=createLogger(ns,'HOME',{output:'terminal'});
 if(ns.getHostname()!=='home')return log.warn('Run on home');
 if(collectCapabilities(ns).flags.singularity!==true)return log.warn('Singularity locked; upgrade manually');
 if(ns.args.some(a=>!['--check','--apply','--cores'].includes(a)))return log.warn('Usage: baf home-upgrade [--check|--apply] [--cores]');
 const s=ns.singularity,cfg=loadConfig(ns),cores=ns.args.includes('--cores');
 const cost=cores?s.getUpgradeHomeCoresCost():s.getUpgradeHomeRamCost();
 const available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available*0.05;
 log.info(`${cores?'Cores':'RAM'} upgrade: $${ns.format.number(cost)}; budget $${ns.format.number(available)}`);
 if(!ns.args.includes('--apply')||ns.args.includes('--check'))return;
 if(fullSession(ns)||isLocked(ns,'augmentation-lock'))return log.warn('Safety lock active');
 if(!Number.isFinite(cost)||cost<=0||cost>available)return log.warn('Upgrade outside budget or unavailable');
 const ok=cores?s.upgradeHomeCores():s.upgradeHomeRam();
 if(ok)log.success('Home upgraded');else log.warn('Upgrade rejected');
}
