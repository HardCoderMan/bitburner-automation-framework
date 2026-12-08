// Self-contained worker: Scheduler and bootstrap copy only this file.
export const STARTER_POLICY=Object.freeze({securityBuffer:5,moneyFloor:.20,hackFraction:.05});
export const STANDARD_POLICY=Object.freeze({securityBuffer:2,moneyFloor:.95,hackFraction:.005});
export const isStarterTag=tag=>tag===7||tag==='bootstrap';
export function chooseAction({security,minSecurity,money,maxMoney,hackPercent,maxThreads},policy=STARTER_POLICY){
 if(![security,minSecurity,money,maxMoney].every(Number.isFinite)||minSecurity<0||security<minSecurity||money<0||maxMoney<=0||money>maxMoney+1e-6||!Number.isSafeInteger(maxThreads)||maxThreads<1)return {action:'wait',reason:'invalid-target'};
 if(security>minSecurity+policy.securityBuffer)return {action:'weaken'};
 if(money<maxMoney*policy.moneyFloor)return {action:'grow'};
 if(!Number.isFinite(hackPercent)||hackPercent<=0)return {action:'wait',reason:'zero-or-invalid-hack-fraction'};
 // A single thread is the minimum executable unit. Never exceed allocated threads.
 return {action:'hack',threads:Math.max(1,Math.min(maxThreads,Math.floor(policy.hackFraction/hackPercent)))};
}
/** @param {NS} ns */
export async function main(ns){
 const target=String(ns.args[0]),starter=isStarterTag(ns.args[1]),policy=starter?STARTER_POLICY:STANDARD_POLICY;
 ns.disableLog('ALL');
 const maxThreads=ns.getRunningScript()?.threads??1;
 let previous='';
 while(true){
  const security=ns.getServerSecurityLevel(target),minSecurity=ns.getServerMinSecurityLevel(target);
  const money=ns.getServerMoneyAvailable(target),maxMoney=ns.getServerMaxMoney(target);
  // Keep expensive analysis out of the preparation path where possible.
  const hackPercent=security<=minSecurity+policy.securityBuffer&&money>=maxMoney*policy.moneyFloor?ns.hackAnalyze(target):0;
  const next=chooseAction({security,minSecurity,money,maxMoney,hackPercent,maxThreads},policy);
  const state=next.action+':'+(next.reason??'');
  if(starter&&state!==previous)ns.print(`STARTER | ${target} | ${next.action.toUpperCase()} | money ${maxMoney>0?(100*money/maxMoney).toFixed(2):'unknown'}% | security ${security.toFixed(2)}/${minSecurity.toFixed(2)}${next.reason?' | '+next.reason:''}`);
  previous=state;
  if(next.action==='weaken')await ns.weaken(target);
  else if(next.action==='grow')await ns.grow(target);
  else if(next.action==='hack'){
   const earned=await ns.hack(target,{threads:next.threads});
   if(starter)ns.print(`STARTER | ${target} | HACK RESULT | threads ${next.threads} | earned ${earned}`);
  }else await ns.sleep(1000);
 }
}
