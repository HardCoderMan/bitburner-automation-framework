import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {readState} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.hacknet!==true||fullSession(ns)||maintenanceActive(ns.ps('home'))||ns.ps('home').some(x=>x.filename.replace(/^\//,'')==='Manager/Hacknet/hacknet-manager.js')||ns.hacknet.numNodes()!==0)return;
 const cfg=loadConfig(ns),cost=ns.hacknet.getPurchaseNodeCost(),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available;
 if(!Number.isFinite(cost)||cost<=0||cost>available)return;
 const r=purchaseWithinPolicy(ns,cfg,cost,()=>ns.hacknet.purchaseNode()>=0,{remaining:available});
 if(r.ok&&r.result)ns.tprint('BAF HACKNET | First node purchased: $'+cost);
}
