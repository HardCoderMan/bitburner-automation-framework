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
export function hashCycle(h,budget,maxNodes=Infinity,authorize=(_cost,action)=>action(),track=(a,action)=>authorize(a.cost,action)){
 let sold=0,spent=0;
 const cost=h.hashCost('Sell for Money');
 if(Number.isFinite(cost)&&cost>0){const n=Math.min(100000,Math.floor(h.numHashes()/cost));if(n>0&&h.spendHashes('Sell for Money',undefined,n))sold=n;}
 const a=hashOptions(h,budget,maxNodes)[0];
 if(a){const ok=track(a,()=>a.type==='buy'?h.purchaseNode()>=0:a.type==='level'?h.upgradeLevel(a.index,1):a.type==='ram'?h.upgradeRam(a.index,1):a.type==='core'?h.upgradeCore(a.index,1):h.upgradeCache(a.index,1));if(ok)spent=a.cost;}
 return {sold,spent};
}

/** Observe actual cash received for hash sales; avoid a fixed payout assumption. */
export function sellHashes(h,money){
 const cost=h.hashCost('Sell for Money');
 if(!Number.isFinite(cost)||cost<=0)return {sold:0,unit:null};
 const lots=Math.min(100000,Math.floor(h.numHashes()/cost));
 if(lots<1)return {sold:0,unit:null};
 const before=money();
 if(!h.spendHashes('Sell for Money',undefined,lots))return {sold:0,unit:null};
 const gain=money()-before;
 return {sold:lots,unit:Number.isFinite(gain)&&gain>0?gain/(lots*cost):null};
}
/** Compare marginal hash production using the observed cash conversion and
 * current measured node production to calibrate the formula. No model, no bid. */
export function hashRoiOptions(h,budget,maxNodes,rate,unit){
 if(typeof rate!=='function'||!Number.isFinite(unit)||unit<=0)return [];
 const stats=Array.from({length:h.numNodes()},(_,i)=>h.getNodeStats(i));
 const calibrated=s=>{
  if(![s.level,s.ramUsed,s.ram,s.cores,s.production].every(Number.isFinite)||s.production<=0)return null;
  const model=rate(s.level,s.ramUsed,s.ram,s.cores);
  return Number.isFinite(model)&&model>0?s.production/model:null;
 };
 const scales=stats.map(calibrated).filter(x=>x!==null);
 if(!scales.length)return [];
 const offers=[];
 for(const o of hashOptions(h,budget,maxNodes)){
  if(o.type==='cache')continue;
  const s=stats[o.index],scale=o.type==='buy'?Math.min(...scales):calibrated(s);
  if(scale===null)continue;
  const gain=o.type==='buy'?rate(1,0,1,1)*scale:
   (rate(s.level+(o.type==='level'?1:0),s.ramUsed,s.ram*(o.type==='ram'?2:1),s.cores+(o.type==='core'?1:0))*scale-s.production);
  const gainPerSecond=gain*unit;
  if(Number.isFinite(gainPerSecond)&&gainPerSecond>0)offers.push({...o,gainPerSecond});
 }
 return offers.sort((a,b)=>a.cost/a.gainPerSecond-b.cost/b.gainPerSecond);
}
export function applyHashUpgrade(h,a){
 return a.type==='buy'?h.purchaseNode()>=0:a.type==='level'?h.upgradeLevel(a.index,1):a.type==='ram'?h.upgradeRam(a.index,1):a.type==='core'?h.upgradeCore(a.index,1):a.type==='cache'?h.upgradeCache(a.index,1):false;
}

// Revalidate the selected operation immediately after any awaited offer
// publication. A changed quote invalidates the old cost and ROI estimate.
export function freshHacknetQuote(h,offer,maxNodes=Infinity){
 if(!offer||!Number.isFinite(offer.cost)||offer.cost<=0||!['buy','level','ram','core','cache'].includes(offer.type))return null;
 const n=offer.n??1;
 if(!Number.isSafeInteger(n)||n<1)return null;
 try{
  let cost;
  if(offer.type==='buy'){
   if(n!==1||h.numNodes()>=Math.min(maxNodes,h.maxNumNodes()))return null;
   cost=h.getPurchaseNodeCost();
  }else{
   if(!Number.isSafeInteger(offer.index)||offer.index<0||offer.index>=h.numNodes())return null;
   cost=offer.type==='level'?h.getLevelUpgradeCost(offer.index,n):offer.type==='ram'?h.getRamUpgradeCost(offer.index,n):offer.type==='core'?h.getCoreUpgradeCost(offer.index,n):h.getCacheUpgradeCost(offer.index,n);
  }
  return Number.isFinite(cost)&&cost>0&&cost===offer.cost?cost:null;
 }catch{return null;}
}
