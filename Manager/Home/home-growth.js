import {homeUpgradeOpportunity} from '../../Core/Resources/growth-policy.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {deferManualNotice} from '../../Core/Resources/notice-grace.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const BUY='Manager/Home/auto-ram-upgrade.js';
export const KEY='home-growth-notice';
export function noticeDue(record,ram){return ['missing','stale'].includes(record.status)||(record.status==='active'&&record.data?.ram!==ram);}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 if(fullSession(ns)||maintenanceActive(ns.ps('home'))||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return;
 const cfg=loadConfig(ns),ram=ns.getServerMaxRam('home'),cash=ns.getServerMoneyAvailable('home'),reserve=cashCapacity(cash,cfg).reserve;
 const r=homeUpgradeOpportunity(ram,cash,reserve,ns.getResetInfo().currentNode);
 if(!r||!r.affordable){await deferManualNotice(ns,'home-notice-grace',null,false);return;}
 const profile=readState(ns,'system-profile');
 const auto=profile.status==='active'&&profile.data?.enabled?.['home-growth']===true&&profile.data?.enabled?.hacknet===true&&profile.data?.enabled?.['home-auto-ram']===true;
 const buyerRunning=ns.ps('home').some(p=>p.filename.replace(/^\//,'')===BUY);
 const autoEnabled=auto&&singularityAccess(ns)===true&&ns.getScriptRam(BUY,'home')>0;
 if(await deferManualNotice(ns,'home-notice-grace',String(ram),autoEnabled)||buyerRunning)return;
 if(ns.getServerMaxRam('home')!==ram||!homeUpgradeOpportunity(ram,ns.getServerMoneyAvailable('home'),cashCapacity(ns.getServerMoneyAvailable('home'),cfg).reserve,ns.getResetInfo().currentNode)?.affordable)return;
 const notice=readState(ns,KEY);
 if(!noticeDue(notice,ram))return;
 await writeState(ns,KEY,{ram,estimatedCost:r.cost});
 ns.alert(`BAF: Home RAM ${ram} -> ${r.next} GB. Estimated price $${Math.ceil(r.cost).toLocaleString('en-US')}; enough cash after reserve. Automatic purchase has not completed (API access, RAM, profile or scheduling). Open City > technology vendor > Upgrade 'home' RAM; verify actual price and restrictions. BAF detects the upgrade automatically.`);
 ns.tprint(`BAF HOME | Manual RAM upgrade recommended: ${ram} -> ${r.next} GB (estimated $${Math.ceil(r.cost)})`);
}
