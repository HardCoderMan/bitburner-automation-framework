import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
export function cloudPlan(ns,budget,{guard=false}={}){
 const c=ns.cloud, hosts=c.getServerNames(), limit=c.getServerLimit(), max=c.getRamLimit(), options=[];
 if(hosts.length<limit){for(let ram=2;ram<=max;ram*=2){const cost=c.getServerCost(ram);if(Number.isFinite(cost)&&cost>0&&cost<=budget)options.push({kind:'buy',ram,cost,gain:ram});}}
 for(const host of hosts){const old=ns.getServerMaxRam(host);if(old>=max)continue;if(guard && ns.getServerUsedRam(host)/old<0.85)continue;const ram=Math.min(old*2,max),cost=c.getServerUpgradeCost(host,ram);if(Number.isFinite(cost)&&cost>0&&cost<=budget)options.push({kind:'upgrade',host,ram,cost,gain:ram-old});}
 return options.sort((a,b)=>b.gain/b.cost-a.gain/a.cost||b.gain-a.gain);
}
export async function main(ns){ns.disableLog('ALL');const check=ns.args.includes('--check');const cfg=loadConfig(ns);while(true){if(!check&&!pilotAllowed(ns,['cloud-manager.js'])){moduleOutput(ns,'CLOUD')('BAF CLOUD: legacy or duplicate process active');return;}const cash=ns.getServerMoneyAvailable('home');let budget=cashCapacity(cash,cfg).available*0.01;const initial=cloudPlan(ns,budget,{guard:true});if(check){moduleOutput(ns,'CLOUD')(`BAF CLOUD CHECK: ${ns.cloud.getServerNames().length}/${ns.cloud.getServerLimit()} servers; ${initial.length} affordable options; no purchases`);return;}if(fullSession(ns)){await ns.sleep(60000);continue;}let count=0;while(count<25){const best=cloudPlan(ns,Math.min(budget,cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available),{guard:true})[0];if(!best)break;let i=0;if(best.kind==='buy')while(ns.serverExists(`cloud-worker-${i}`))i++;const quote=best.kind==='buy'?ns.cloud.getServerCost(best.ram):ns.cloud.getServerUpgradeCost(best.host,best.ram);const result=purchaseWithinPolicy(ns,cfg,quote,()=>best.kind==='buy'?ns.cloud.purchaseServer(`cloud-worker-${i}`,best.ram):ns.cloud.upgradeServer(best.host,best.ram),{remaining:budget});if(!result.ok||!result.result)break;budget-=quote;count++;}moduleOutput(ns,'CLOUD','log')(`BAF CLOUD: ${count} actions`);await ns.sleep(60000);}}
