import {orderAccess} from '../Capabilities/access.js';
// Known locked order capability is distinct from a verified empty order book.
// If access is expected or unknown, an unreadable book blocks automation.
export function orderBookStatus(raw,symbols){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||![Object.prototype,null].includes(Object.getPrototypeOf(raw)))return {status:'unknown',symbols:[]};
 const occupied=[];
 for(const [symbol,orders] of Object.entries(raw)){
  if(!symbols.includes(symbol)||!Array.isArray(orders))return {status:'unknown',symbols:[]};
  if(orders.length)occupied.push(symbol);
 }
 return {status:occupied.length?'open':'empty',symbols:occupied};
}
export function liveOrderStatus(ns,symbols){
 if(orderAccess(ns)===false)return {status:'locked',symbols:[]};
 try{return orderBookStatus(ns.stock.getOrders(),symbols);}catch{return {status:'unknown',symbols:[]};}
}
export function validPosition(p){
 return Array.isArray(p)&&p.length===4&&Array.from(p).every(Number.isFinite)&&[p[0],p[2]].every(n=>Number.isSafeInteger(n)&&n>=0)&&p[1]>=0&&p[3]>=0&&(p[0]===0||p[1]>0)&&(p[2]===0||p[3]>0);
}
export function longShareCapacity(max,p){
 return validPosition(p)&&Number.isSafeInteger(max)&&max>=0?Math.max(0,max-p[0]-p[2]):0;
}
export function stockAdmission(orders,positions){
 if(!Array.isArray(positions)||!positions.every(validPosition)||!['empty','open','locked'].includes(orders?.status))return {sell:false,buy:false,reason:'unverified market state'};
 if(orders.status==='open')return {sell:true,buy:false,reason:'open orders'};
 if(positions.some(p=>p[2]>0))return {sell:true,buy:false,reason:'existing short positions'};
 return {sell:true,buy:true,reason:orders.status==='locked'?'order API locked; book unverified':null};
}

/** Recompute the actual portfolio budget for each purchase, not once per tick.
 * All quantities are player cash and current long market value. */
export function stockPurchaseBudget(rows,symbol,{cash,reserve,fraction,perStock,maxPositions}){
 if(!Array.isArray(rows)||!rows.length||![cash,reserve,fraction,perStock].every(Number.isFinite)||cash<0||reserve<0||fraction<=0||fraction>1||perStock<=0||perStock>1||!Number.isSafeInteger(maxPositions)||maxPositions<1)return 0;
 const seen=new Set();let exposure=0,owned=0,positions=0;
 for(const r of rows){
  if(!r||typeof r.symbol!=='string'||!r.symbol||seen.has(r.symbol)||!validPosition(r.position)||r.position[2]>0||!Number.isFinite(r.bid)||r.bid<=0)return 0;
  seen.add(r.symbol);
  const value=r.position[0]*r.bid;
  exposure+=value;
  if(r.position[0]>0)positions++;
  if(r.symbol===symbol)owned=value;
 }
 if(!seen.has(symbol)||(!owned&&positions>=maxPositions)||!Number.isFinite(cash+exposure))return 0;
 const limit=Math.max(0,cash+exposure-reserve)*fraction;
 return Math.max(0,Math.min(cash-reserve,limit-exposure,limit*perStock-owned));
}
/** Size an order using actual execution quotes. If the initial share count
 * exceeds the budget, search downwards. Never accept an unverified quote. */
export function affordableStockQuote(maxShares,budget,quote,fee=100000){
 if(!Number.isSafeInteger(maxShares)||maxShares<1||!Number.isFinite(budget)||!Number.isFinite(fee)||fee<0||budget<=fee||typeof quote!=='function')return null;
 let lo=1,hi=maxShares,best=null;
 for(let i=0;i<54&&lo<=hi;i++){
  const shares=i===0?hi:lo+Math.floor((hi-lo)/2),cost=quote(shares);
  if(!Number.isFinite(cost)||cost<=fee)return null;
  if(cost<=budget){best={shares,cost};if(shares===hi)break;lo=shares+1;}
  else hi=shares-1;
 }
 return best;
}

// Price is an API acknowledgement, not proof of execution. Require the
// exact observed long-share delta and unchanged short position.
export function stockExecutionOutcome(before,after,side,shares,price){
 if(!validPosition(before)||!validPosition(after)||!['buy','sell'].includes(side)||!Number.isSafeInteger(shares)||shares<=0||!Number.isFinite(price)||price<0)return 'unknown';
 const expected=before[0]+(side==='buy'?shares:-shares);
 if(!Number.isSafeInteger(expected)||expected<0||before[2]!==after[2]||before[3]!==after[3])return 'unknown';
 if(price===0)return before.every((n,i)=>n===after[i])?'rejected':'unknown';
 if(after[0]!==expected)return 'unknown';
 if(side==='sell'&&expected>0&&after[1]!==before[1])return 'unknown';
 return 'confirmed';
}
export function validStockSymbols(symbols){
 return Array.isArray(symbols)&&symbols.length>0&&Array.from(symbols).every(s=>typeof s==='string'&&s.length>0)&&new Set(symbols).size===symbols.length;
}
