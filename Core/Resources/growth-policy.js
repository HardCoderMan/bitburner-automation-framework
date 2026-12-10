// Price estimate from Bitburner 3.0.2 (5b36fe2), PlayerObjectServerMethods,
 // Server/data/Constants and BitNode multipliers. Never use this estimate to buy.
export const EARLY_HOME_TARGET=128;
export const MANAGED_HOME_BASELINE=256;
export const MANAGED_HOME_LIMIT=1073741824;
export function managedHomeUpgradeNeeded(ram,used,waiting=[]){
 if(!Number.isFinite(ram)||ram<=0||ram>=MANAGED_HOME_LIMIT||!Number.isFinite(used)||used<0||used>ram)return false;
 return ram<MANAGED_HOME_BASELINE||used/ram>=.75||waiting.some(id=>!['share','telemetry','watchdog'].includes(id));
}
export function estimateHomeUpgrade(ram,node){
 if(!Number.isFinite(ram)||ram<1||ram>=EARLY_HOME_TARGET||!Number.isInteger(Math.log2(ram))||!Number.isInteger(node)||node<1||node>15||node===12)return null;
 const mult=({3:1.5,9:5,10:1.5})[node]??1;
 return ram*32000*1.58**Math.log2(ram)*mult;
}
export function homeUpgradeOpportunity(ram,cash,reserve,node){
 const cost=estimateHomeUpgrade(ram,node);
 if(cost===null||![cash,reserve].every(Number.isFinite)||cash<0||reserve<0)return null;
 return {ram,next:ram*2,cost,affordable:cash-reserve>=cost};
}
export function growthFraction(ram,kind){
 if(kind==='hacknet')return ram<=128?.15:ram<512?.05:.01;
 if(kind==='cloud')return ram<128?.35:ram<512?.10:.05;
 return 0;
}

// A fractional pass is a pacing target, not a permanent barrier to a
// discrete investment. If no eligible quote fits, allow exactly the cheapest
// qualifying action up to half of unearmarked cash. Never expand a zero budget,
// consume program savings, or relax the caller's utilization/ROI requirements.
export function discreteGrowthBudget(budget,surplus,quotes){
 if(!Number.isFinite(budget)||budget<0||!Number.isFinite(surplus)||surplus<0||budget>surplus||!Array.isArray(quotes))return {budget:0,extended:false,quote:null};
 const cheapest=quotes.reduce((min,q)=>Number.isFinite(q)&&q>0?Math.min(min,q):min,Infinity);
 const quote=Number.isFinite(cheapest)?cheapest:null;
 if(budget>0&&quote!==null&&quote>budget&&quote<=surplus*.5)return {budget:quote,extended:true,quote};
 return {budget,extended:false,quote};
}
