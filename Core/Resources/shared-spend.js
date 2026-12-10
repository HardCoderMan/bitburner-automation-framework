// Optional shared cash admission ledger. The selected Netscript port must be
// dedicated to BAF. All operations in admitSpend are synchronous: no await.
// This is a bounded cash window, not a priority scheduler or persistent ledger.
const TAG='BAF:cash-window:v1';
const validWindow=n=>Number.isSafeInteger(n)&&n>=1000&&n<=3600000;
function valid(r){
 if(!r||r.tag!==TAG||!Number.isFinite(r.start)||r.start<0||!Number.isFinite(r.limit)||r.limit<0||!Number.isFinite(r.spent)||r.spent<0||r.spent>r.limit||typeof r.epoch!=='string'||!r.epoch)return false;
 // Legacy records have neither field. Partially written metadata is unsafe.
 if(r.windowMs===undefined&&r.openingSurplus===undefined)return true;
 return validWindow(r.windowMs)&&Number.isFinite(r.openingSurplus)&&r.openingSurplus>=0&&r.limit<=r.openingSurplus;
}
export function nextSpend(record,{epoch,now,surplus,cost,fraction,windowMs}){
 if(typeof epoch!=='string'||!epoch||!Number.isFinite(now)||now<0||!Number.isFinite(surplus)||surplus<0||!Number.isFinite(cost)||cost<=0||!Number.isFinite(fraction)||fraction<0||fraction>1||!validWindow(windowMs))return {ok:false,reason:'invalid shared budget'};
 if(record!==null&&!valid(record))return {ok:false,reason:'foreign or malformed spending port'};
 if(record&&record.epoch===epoch&&now<record.start)return {ok:false,reason:'shared budget clock reversed'};
 // A shorter edited interval must not erase charges from the old window.
 const duration=record?.windowMs===undefined?windowMs:Math.max(record.windowMs,windowMs);
 const fresh=!record||record.epoch!==epoch||now-record.start>=duration;
 const r=fresh?{tag:TAG,epoch,start:now,limit:surplus*fraction,spent:0,windowMs,openingSurplus:surplus}:record;
 // Never increase the initial allowance mid-window. A tighter fraction
 // also constrains the aggregate, not just the next individual purchase.
 // Legacy records retain their original limit and current per-action guard.
 // If previous charges already exceed the new ceiling, freeze the remaining
 // allowance at zero instead of erasing charges or creating invalid records.
 const limit=r.openingSurplus===undefined?r.limit:Math.max(r.spent,Math.min(r.limit,r.openingSurplus*fraction));
 const available=Math.max(0,Math.min(limit-r.spent,surplus,surplus*fraction));
 const updated={...r,limit};
 if(!fresh&&r.windowMs!==undefined)updated.windowMs=duration;
 if(cost>available){
  const changed=!fresh&&(updated.limit!==r.limit||updated.windowMs!==r.windowMs);
  return {ok:false,reason:'shared spending budget',available,...(changed?{record:updated}:{})};
 }
 return {ok:true,record:{...updated,spent:r.spent+cost},available};
}
export function admitSpend(ns,config,cost,surplus){
 const {sharedSpendPort:port,sharedSpendFraction:fraction,sharedSpendWindowMs:windowMs}=config.resources;
 if(port===0)return {ok:true};
 if(!Number.isSafeInteger(port)||port<1||port>20)return {ok:false,reason:'invalid shared spending port'};
 try{
  const handle=ns.getPortHandle(port),info=ns.getResetInfo();
  if(!Number.isSafeInteger(info.currentNode)||info.currentNode<=0||!Number.isFinite(info.lastNodeReset)||info.lastNodeReset<0||!Number.isFinite(info.lastAugReset)||info.lastAugReset<0)return {ok:false,reason:'unknown reset epoch'};
  const epoch=`${info.currentNode}:${info.lastNodeReset}:${info.lastAugReset}`;
  const empty=handle.empty(),record=empty?null:handle.peek();
  const next=nextSpend(record,{epoch,now:Date.now(),surplus,cost,fraction,windowMs});
  if(!next.ok&&!next.record)return next;
  // A rejected purchase can still tighten the current window. Persist that
  // policy without charging the rejected amount; a later relaxed setting
  // must not resurrect allowance during the same window.
  if(!empty){handle.read();if(!handle.empty()){handle.tryWrite(record);return {ok:false,reason:'spending port not dedicated'};}}
  if(!handle.tryWrite(next.record)){if(!empty)handle.tryWrite(record);return {ok:false,reason:'spending port write failed'};}
  return next;
 }catch{return {ok:false,reason:'shared spending port unavailable'};}
}
