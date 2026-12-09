// Price estimate from Bitburner 3.0.2 (5b36fe2), PlayerObjectServerMethods,
 // Server/data/Constants and BitNode multipliers. Never use this estimate to buy.
export const EARLY_HOME_TARGET=128;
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
