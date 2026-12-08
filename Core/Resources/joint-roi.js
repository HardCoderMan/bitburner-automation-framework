import {optimizeAssignments} from './target-assignment.js';
import {optimizeQuotas} from './roi-quota.js';
/** Bounded alternating optimization, preserving the best feasible modeled plan.
 * Each pass solves matching and then quota allocation; no optimality claim. */
export function jointRoi(hosts,targets,initial,slots,curve,maxPasses=2){
 const hs=hosts.filter(h=>initial.has(h.host));
 if(!Number.isSafeInteger(maxPasses)||maxPasses<1||maxPasses>3||!Number.isSafeInteger(slots)||slots<hs.length||slots>3200)throw Error('Invalid joint ROI bounds');
 const cache=new Map();
 const values=(h,t)=>{const key=JSON.stringify([h.host,t]);if(!cache.has(key)){const v=curve(h,t);cache.set(key,Array.isArray(v)?v:[0,0]);}return cache.get(key);};
 let plan=new Map(hs.map(h=>[h.host,{target:initial.get(h.host).target,quota:h.quota}]));
 const total=p=>hs.reduce((n,h)=>{const x=p.get(h.host);return n+(values(h,x.target)[x.quota]??0);},0);
 if([...plan.values()].reduce((n,x)=>n+x.quota,0)>slots||new Set([...plan.values()].map(x=>x.target)).size!==hs.length||[...plan.values()].some(x=>!targets.includes(x.target)||!Number.isSafeInteger(x.quota)||x.quota<1))throw Error('Invalid initial joint ROI plan');
 const baseline=total(plan);let best=baseline;
 for(let i=0;i<maxPasses;i++){
  const rows=hs.map(h=>({host:h.host,values:values(h,plan.get(h.host).target)}));
  const q=optimizeQuotas(rows,slots);
  const next=new Map(hs.map(h=>[h.host,{target:plan.get(h.host).target,quota:q.quotas.get(h.host)}]));
  const matched=optimizeAssignments(hs,targets,(h,t)=>values(h,t)[next.get(h.host).quota]??0);
  // No unassigned host or duplicate target may be introduced by the search.
  if(matched.size===hs.length){for(const [host,a] of matched)next.get(host).target=a.target;}
  const v=total(next);if(!(v>best))break;plan=next;best=v;
 }
 return {baseline,value:best,plan,used:[...plan.values()].reduce((n,x)=>n+x.quota,0)};
}

/** Admit a positive, unique and budget-bounded joint plan for a cold fleet only.
 * The caller must independently verify that no managed workers are active. */
export function selectColdJointPlan(hosts, targets, initial, slots, curve, minGain=5) {
 if(!Number.isFinite(minGain)||minGain<0)throw Error('Invalid ROI threshold');
 const cached=new Map();
 const values=(h,t)=>{const key=JSON.stringify([h.host,t]);if(!cached.has(key))cached.set(key,curve(h,t));return cached.get(key);};
 const result=jointRoi(hosts,targets,initial,slots,values);
 const gain=result.baseline>0?100*(result.value-result.baseline)/result.baseline:null;
 if(gain===null||!Number.isFinite(gain)||gain<minGain||result.value<=result.baseline||result.plan.size!==initial.size||result.used>slots)return null;
 const plan=new Map(), seen=new Set();
 for(const h of hosts){const p=result.plan.get(h.host);if(!p)continue;
  const v=values(h,p.target)?.[p.quota];
  if(!targets.includes(p.target)||seen.has(p.target)||!Number.isSafeInteger(p.quota)||p.quota<1||p.quota>128||!Number.isFinite(v)||v<=0)return null;
  seen.add(p.target);plan.set(h.host,{target:p.target,quota:p.quota,value:v});
 }
 if(plan.size!==initial.size||[...plan.values()].reduce((n,p)=>n+p.quota,0)>slots)return null;
 return {plan,gain,baseline:result.baseline,value:result.value,used:result.used};
}

/** Select one independent move to a currently unassigned target. Require a
 * conservative modeled payback after preparation cost and a minimum gain. */
export function selectLiveMove(hosts,targets,assignments,score,prepSeconds,{minGain=10,horizon=1800}={}){
 if(!Number.isFinite(minGain)||minGain<0||!Number.isFinite(horizon)||horizon<=0)throw Error('Invalid migration policy');
 const taken=new Set([...assignments.values()].map(a=>a.target));let best=null;
 for(const h of hosts){const old=assignments.get(h.host);if(!old||!Number.isFinite(old.value)||old.value<=0)continue;
  for(const target of targets){if(taken.has(target))continue;
   const value=score(h,target),prep=prepSeconds(h,target);
   if(!Number.isFinite(value)||!Number.isFinite(prep)||prep<0||prep>=horizon||value<=old.value)continue;
   const gain=100*(value-old.value)/old.value,net=value*(horizon-prep)-old.value*horizon;
   if(gain<minGain||net<=0)continue;
   if(!best||net>best.net)best={host:h.host,target,value,gain,net,prep};
  }
 }
 return best;
}
