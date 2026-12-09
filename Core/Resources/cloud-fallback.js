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
