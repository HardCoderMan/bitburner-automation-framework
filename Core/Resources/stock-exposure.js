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
 return Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&[p[0],p[2]].every(n=>Number.isSafeInteger(n)&&n>=0)&&p[1]>=0&&p[3]>=0&&(p[0]===0||p[1]>0)&&(p[2]===0||p[3]>0);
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
