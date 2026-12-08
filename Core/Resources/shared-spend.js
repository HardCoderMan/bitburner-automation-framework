// Optional shared cash admission ledger. The selected Netscript port must be
// dedicated to BAF. All operations in admitSpend are synchronous: no await.
// This is a fixed-duration budget, not a priority scheduler or persistent ledger.
const TAG='BAF:cash-window:v1';
function valid(r){return r&&r.tag===TAG&&Number.isFinite(r.start)&&Number.isFinite(r.limit)&&r.limit>=0&&Number.isFinite(r.spent)&&r.spent>=0&&r.spent<=r.limit&&typeof r.epoch==='string';}
export function nextSpend(record,{epoch,now,surplus,cost,fraction,windowMs}){
 if(typeof epoch!=='string'||!Number.isFinite(now)||!Number.isFinite(surplus)||surplus<0||!Number.isFinite(cost)||cost<=0||!Number.isFinite(fraction)||fraction<0||fraction>1||!Number.isSafeInteger(windowMs)||windowMs<1000)return {ok:false,reason:'invalid shared budget'};
 if(record!==null&&!valid(record))return {ok:false,reason:'foreign or malformed spending port'};
 if(record&&record.epoch===epoch&&now<record.start)return {ok:false,reason:'shared budget clock reversed'};
 const r=!record||record.epoch!==epoch||now-record.start>=windowMs?{tag:TAG,epoch,start:now,limit:surplus*fraction,spent:0}:record;
 // A falling balance must never leave an obsolete cash allowance usable.
 const available=Math.max(0,Math.min(r.limit-r.spent,surplus,surplus*fraction));
 if(cost>available)return {ok:false,reason:'shared spending budget',available};
 return {ok:true,record:{...r,spent:r.spent+cost},available};
}
export function admitSpend(ns,config,cost,surplus){
 const {sharedSpendPort:port,sharedSpendFraction:fraction,sharedSpendWindowMs:windowMs}=config.resources;
 if(!port)return {ok:true};
 try{
  const handle=ns.getPortHandle(port),info=ns.getResetInfo(),epoch=`${info.currentNode}:${info.lastNodeReset}:${info.lastAugReset}`;
  if(!Number.isSafeInteger(info.currentNode)||!Number.isFinite(info.lastNodeReset)||!Number.isFinite(info.lastAugReset))return {ok:false,reason:'unknown reset epoch'};
  const empty=handle.empty(),record=empty?null:handle.peek();
  const next=nextSpend(record,{epoch,now:Date.now(),surplus,cost,fraction,windowMs});
  if(!next.ok)return next;
  if(!empty){handle.read();if(!handle.empty()){handle.tryWrite(record);return {ok:false,reason:'spending port not dedicated'};}}
  if(!handle.tryWrite(next.record)){if(!empty)handle.tryWrite(record);return {ok:false,reason:'spending port write failed'};}
  return next;
 }catch{return {ok:false,reason:'shared spending port unavailable'};}
}
