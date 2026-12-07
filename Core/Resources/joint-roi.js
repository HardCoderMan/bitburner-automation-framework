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
