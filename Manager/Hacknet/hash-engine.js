// Hash server policy: sell for money, reinvest only within the shared reserve.
export function hashMode(ns){
 const h=ns.hacknet;
 if(h.numNodes()>0)return 'cache' in h.getNodeStats(0);
 const r=ns.getResetInfo();return r.currentNode===9||(r.ownedSF?.get(9)??0)>0;
}
export function hashOptions(h,budget,maxNodes=Infinity){
 const options=[];const add=(type,index,cost)=>{if(Number.isFinite(cost)&&cost>0&&cost<=budget)options.push({type,index,cost});};
 if(h.numNodes()<Math.min(maxNodes,h.maxNumNodes()))add('buy',-1,h.getPurchaseNodeCost());
 for(let i=0;i<h.numNodes();i++){
  add('level',i,h.getLevelUpgradeCost(i,1));add('ram',i,h.getRamUpgradeCost(i,1));add('core',i,h.getCoreUpgradeCost(i,1));
  if(h.hashCapacity()<h.hashCost('Sell for Money'))add('cache',i,h.getCacheUpgradeCost(i,1));
 }
 return options.sort((a,b)=>Number(b.type==='cache')-Number(a.type==='cache')||a.cost-b.cost);
}
export function hashCycle(h,budget,maxNodes=Infinity,authorize=(_cost,action)=>action()){
 let sold=0,spent=0;
 const cost=h.hashCost('Sell for Money');
 if(Number.isFinite(cost)&&cost>0){const n=Math.min(100000,Math.floor(h.numHashes()/cost));if(n>0&&h.spendHashes('Sell for Money',undefined,n))sold=n;}
 const a=hashOptions(h,budget,maxNodes)[0];
 if(a){const ok=authorize(a.cost,()=>a.type==='buy'?h.purchaseNode()>=0:a.type==='level'?h.upgradeLevel(a.index,1):a.type==='ram'?h.upgradeRam(a.index,1):a.type==='core'?h.upgradeCore(a.index,1):h.upgradeCache(a.index,1));if(ok)spent=a.cost;}
 return {sold,spent};
}
