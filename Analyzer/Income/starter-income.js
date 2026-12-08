// Small read-only diagnostic: no stock, DOM, or purchased-server APIs.
import {SCHEDULER_TARGETS} from '../../Core/Resources/scheduler-targets.js';
export function snapshot(ns){
 const queue=['home'],seen=new Set(queue),workers=[];
 for(let i=0;i<queue.length;i++)for(const h of ns.scan(queue[i]))if(!seen.has(h)){seen.add(h);queue.push(h);}
 for(const host of queue.filter(h=>ns.hasRootAccess(h))){
  for(const p of ns.ps(host)){
   if(p.filename.replace(/^\//,'')!=='Worker/Hacking/worker.js'||p.args?.length!==2||![7,'bootstrap'].includes(p.args[1]))continue;
   const running=ns.getRunningScript(p.pid);
   workers.push({host,pid:p.pid,target:String(p.args[0]),threads:p.threads,money:running?.onlineMoneyMade??null});
  }
 }
 const targets=[...new Set([...SCHEDULER_TARGETS,...workers.map(w=>w.target)])].filter(h=>ns.serverExists(h)&&ns.hasRootAccess(h)).map(host=>{
  const money=ns.getServerMoneyAvailable(host),max=ns.getServerMaxMoney(host),security=ns.getServerSecurityLevel(host),min=ns.getServerMinSecurityLevel(host);
  return {host,money,max,security,min,hackFraction:ns.hackAnalyze(host)};
 });
 return {time:Date.now(),hacking:ns.getMoneySources().sinceInstall.hacking,cash:ns.getServerMoneyAvailable('home'),workers,targets};
}
export function formatSnapshot(s){
 const f=n=>Number.isFinite(n)?n.toFixed(2):'unknown';
 return [`Hacking total: ${f(s.hacking)} | Cash: ${f(s.cash)} | Starter workers: ${s.workers.length}`,
 ...s.targets.map(t=>`TARGET ${t.host} | money ${f(t.money)}/${f(t.max)} (${f(t.max>0?100*t.money/t.max:NaN)}%) | security ${f(t.security)}/${f(t.min)} | hack/thread ${f(100*t.hackFraction)}%`),
 ...s.workers.map(w=>`WORKER ${w.host} PID ${w.pid} -> ${w.target} | ${w.threads}t | lifetime money ${f(w.money)}`)];
}
export async function main(ns){
 const seconds=Number(ns.args[0]??120);
 if(ns.getHostname()!=='home'||ns.args.length>1||!Number.isSafeInteger(seconds)||seconds<10||seconds>600)return ns.tprint('Usage: run Analyzer/Income/starter-income.js [10-600 seconds] on home');
 ns.disableLog('ALL');
 const a=snapshot(ns);
 for(const l of formatSnapshot(a))ns.tprint('BEFORE | '+l);
 await ns.sleep(seconds*1000);
 const b=snapshot(ns),elapsed=(b.time-a.time)/1000;
 for(const l of formatSnapshot(b))ns.tprint('AFTER | '+l);
 const delta=Number.isFinite(a.hacking)&&Number.isFinite(b.hacking)&&b.hacking>=a.hacking?b.hacking-a.hacking:null;
 ns.tprint(`STARTER INCOME | ${elapsed.toFixed(1)}s | global hacking delta ${delta===null?'unknown':delta.toFixed(2)} | cash delta ${(b.cash-a.cash).toFixed(2)} | ${delta===null?'UNKNOWN':delta>0?'INCOME OBSERVED':'NO INCOME OBSERVED'}`);
 ns.tprint('Read-only sample; global hacking delta is not isolated to starter workers.');
}
