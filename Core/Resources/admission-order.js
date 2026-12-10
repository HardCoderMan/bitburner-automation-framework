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
