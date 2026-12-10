import {isCloudStarter} from './cloud-starter.js';
// Normal worker uses the standard 0.5% per-operation policy, not all allocated
// threads for hacking. This is a ranking heuristic, not measured income.
export function normalIncomeEstimate({money,fraction,chance,threads,weakenMs}){
 if(![money,fraction,chance,threads,weakenMs].every(Number.isFinite)||money<=0||fraction<=0||fraction>1||chance<=0||chance>1||!Number.isSafeInteger(threads)||threads<1||weakenMs<=0)return 0;
 const h=Math.max(1,Math.min(threads,Math.floor(.005/fraction)));
 return money*Math.min(1,h*fraction)*chance/Math.max(1,weakenMs/1000);
}
// Preserve only a singleton valid income process on a RAM-ineligible host.
// Normal targets are exclusive; starter targets belong to the Scheduler domain.
export function selectSmallCloudFallbacks(machines,processes,{formulas,minimum,targets,starterAllowed,adoptStarter}){
 const keep=new Map(),taken=new Set(),eligible=new Set(targets);
 if(!formulas||!Number.isFinite(minimum)||minimum<=0)return keep;
 for(const m of machines){
  if(!Number.isFinite(m.ram)||m.ram<0||m.ram>=minimum)continue;
  const ps=processes(m.host);
  if(ps.length!==1)continue;
  const p=ps[0],a=p.args;
  if(!Number.isSafeInteger(p.pid)||p.pid<=0||!Number.isSafeInteger(p.threads)||p.threads<1)continue;
  if(adoptStarter&&isCloudStarter(p)&&starterAllowed(a[0]))keep.set(m.host,{target:a[0],kind:'starter'});
  else if(String(p.filename).replace(/^\//,'')==='Worker/Hacking/worker.js'&&a?.length===2&&a[1]===14&&eligible.has(a[0])&&!taken.has(a[0])){
   taken.add(a[0]);keep.set(m.host,{target:a[0],kind:'normal'});
  }
 }
 return keep;
}

/** Existing large-host starters may keep earning only within the remaining
 * process budget after actual assigned parents, waves and small fallbacks. */
export function retainedStarterHosts(machines,processes,{assignments,fallback,quotas,external,budget,formulas,starterAllowed,adoptStarter}){
 const keep=new Set();
 if(!adoptStarter||!Number.isSafeInteger(external)||external<0||!Number.isSafeInteger(budget)||budget<0)return keep;
 let planned=external;
 for(const host of assignments.keys()){
  const q=quotas.get(host);
  if(!Number.isSafeInteger(q)||q<1||q>128)return new Set();
  planned+=formulas?1+4*q:1;
 }
 for(const m of machines){
  if(planned>=budget)break;
  if(assignments.has(m.host)||fallback.has(m.host)||keep.has(m.host))continue;
  const ps=processes(m.host);
  if(ps.length!==1||!isCloudStarter(ps[0])||!Number.isSafeInteger(ps[0].pid)||ps[0].pid<1||!Number.isSafeInteger(ps[0].threads)||ps[0].threads<1||!starterAllowed(ps[0].args[0]))continue;
  keep.add(m.host);planned++;
 }
 return keep;
}

/** Cold/restart recovery: the Batch controller may create starter-protocol
 * workers on unassigned hosts in either mode, while the Scheduler owns their
 * reserved target domain. Do not reserve more processes than remain. */
export function planIdleCloudStarters(machines,processes,{assignments,fallback,retained,external,budget,formulas,quotas,starterTargets,normalRam,adoptStarter}){
 const plan=new Map();
 if(!adoptStarter||!Number.isSafeInteger(external)||external<0||!Number.isSafeInteger(budget)||budget<0||!Number.isFinite(normalRam)||normalRam<=0)return plan;
 const targets=[...new Set(starterTargets)].filter(t=>typeof t==='string'&&t.length>0);
 if(!targets.length)return plan;
 let assignedCost=assignments.size;
 if(formulas){
  if(!(quotas instanceof Map))return plan;
  assignedCost=0;
  for(const host of assignments.keys()){
   const q=quotas.get(host);
   if(!Number.isSafeInteger(q)||q<1||q>128)return plan;
   assignedCost+=1+4*q;
  }
 }
 let remaining=budget-external-assignedCost-retained.size;
 const counts=new Map(targets.map(t=>[t,0]));
 for(const h of retained){const p=processes(h)[0];if(p&&counts.has(p.args?.[0]))counts.set(p.args[0],counts.get(p.args[0])+1);}
 for(const m of machines){
  if(remaining<1)break;
  if(assignments.has(m.host)||fallback.has(m.host)||retained.has(m.host)||plan.has(m.host)||!Number.isFinite(m.ram)||m.ram<normalRam||processes(m.host).length!==0)continue;
  const target=targets.reduce((a,b)=>counts.get(b)<counts.get(a)?b:a);
  plan.set(m.host,target);counts.set(target,counts.get(target)+1);remaining--;
 }
 return plan;
}
