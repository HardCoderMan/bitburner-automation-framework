import {allocateBatchQuotas} from './batch-budget.js';
import {allocateDemandQuotas} from './adaptive-budget.js';
/** Budget includes one parent per admitted cloud; prep uses <=2 of its wave slots.
 * External jobs are counted at planning time; BAF cannot constrain unrelated later launches. */
export function planCloudCapacity(total,machines,{formulas=true,adaptive=false}={}) {
 if(!Number.isSafeInteger(total)||total<100)throw Error('Invalid cloud process budget');
 if(!Array.isArray(machines)||new Set(machines.map(m=>m.host)).size!==machines.length)throw Error('Duplicate or invalid cloud inventory');
 for(const m of machines)if(!Number.isSafeInteger(m.external)||m.external<0||typeof m.host!=='string')throw Error('Invalid cloud process inventory');
 const external=machines.reduce((n,m)=>n+m.external,0), free=Math.max(0,total-external);
 const eligible=machines.filter(m=>Number.isFinite(m.ram)&&m.ram>0&&m.feasible!==false&&(!adaptive||!formulas||(Number.isFinite(m.demand)&&m.demand>=1))).sort((a,b)=>b.ram-a.ram||a.host.localeCompare(b.host));
 const parents=eligible.slice(0,Math.floor(free/(formulas?5:1)));
 const budget=free-parents.length, result=new Map();
 if(!formulas){for(const m of parents)result.set(m.host,1);}
 else if(parents.length){
  // The existing allocators accept a >=100 budget. Allocate the first wave fairly,
  // then distribute remaining slots ourselves when the remainder is small.
  const slots=Math.floor(budget/4);
  const quotas=new Map(parents.map(m=>[m.host,1]));
  const extra=slots-parents.length;
  const rows=parents.map(m=>({...m,demand:Math.min(127,Math.max(0,Math.floor(m.demand??128)-1))}));
  const limits=new Map(rows.map(m=>[m.host,adaptive?m.demand+1:128]));
  const candidate=extra>=25?(adaptive?allocateDemandQuotas(extra*4,rows):allocateBatchQuotas(extra*4,rows)):new Map();
  let left=extra;
  for(const m of parents){const add=Math.min(left,limits.get(m.host)-1,candidate.get(m.host)??0);quotas.set(m.host,1+add);left-=add;}
  while(left>0){const active=parents.filter(m=>quotas.get(m.host)<limits.get(m.host));if(!active.length)break;for(const m of active){if(!left)break;quotas.set(m.host,quotas.get(m.host)+1);left--;}}
  for(const [host,quota] of quotas)result.set(host,quota);
 }
 return {quotas:result,external,planned:external+[...result.values()].reduce((n,q)=>n+(formulas?1+4*q:1),0),available:free};
}
