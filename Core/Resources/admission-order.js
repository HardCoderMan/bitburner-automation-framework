// Core income/root remain first; share is opportunistic. A waiting task
// ages ahead of new work. Full/fallback and buyer/advisor pairs keep their
// existing internal order even when one member has been waiting longer.
const groups={
 'hacknet-seed':'hacknet','cloud-seed':'cloud','home-growth':'home-auto-ram',
 'program-create':'programs','faction-advice':'faction-join','contracts-remote':'contracts'
};
const group=id=>groups[id]??id;
export function admissionOrder(plan,waiting){
 const first=new Map(),age=new Map();
 plan.forEach(({module:m},i)=>{
  const g=group(m.id);if(!first.has(g))first.set(g,i);
  if(waiting.has(m.id))age.set(g,Math.min(age.get(g)??Infinity,waiting.get(m.id)));
 });
 const tier=id=>id==='hacking'?0:id==='root'?1:id==='share'?4:id==='telemetry'?3:2;
 return [...plan].sort((a,b)=>{
  const x=a.module.id,y=b.module.id,gx=group(x),gy=group(y);
  const t=tier(x)-tier(y);if(t)return t;
  if(gx===gy){if(gx==='contracts')return Number(x==='contracts-remote')-Number(y==='contracts-remote');return 0;} // stable registry order except Home-first contracts
  const ax=age.get(gx)??Infinity,ay=age.get(gy)??Infinity;
  return ax<ay?-1:ax>ay?1:first.get(gx)-first.get(gy);
 });
}
export function periodicBurstLimit(homeRam){
 // Limit only transient launches on small and early-stage Home servers.
 return Number.isFinite(homeRam)&&homeRam>0&&homeRam<=128?4:Infinity;
}

// One aged, opportunistic service admission opportunity before ordinary
// periodic bursts. Never reorder when another enabled service needs launch.
// Root remains first, and all normal RAM/admission checks still apply.
export const SHARE_WAIT_MS=60000;
export function agedShareOrder(plan,waiting,now){
 const since=waiting.get('share'),share=plan.find(x=>x.module.id==='share'&&x.autoStart);
 if(!share||!Number.isFinite(since)||!Number.isFinite(now)||now-since<SHARE_WAIT_MS||plan.some(x=>x.autoStart&&x.module.kind==='service'&&x.module.id!=='share'))return plan;
 const next=plan.filter(x=>x!==share);
 const index=next.findIndex(x=>x.module.kind==='periodic'&&x.module.id!=='root');
 if(index<0)return plan;
 next.splice(index,0,share);
 return next;
}
