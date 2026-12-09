// Serialize the managed early growth buyers, without reserving or clearing
// any game port. Manual/advanced economy modules are not globally locked.
const BUYERS=new Set(['home-auto-ram','programs','hacknet','hacknet-seed','cloud','cloud-seed']);
export const investmentBuyer=id=>BUYERS.has(id);
export function investmentBusy(modules,processes){
 const paths=new Set(modules.filter(m=>investmentBuyer(m.id)).map(m=>m.script));
 return processes.some(p=>paths.has(String(p.filename).replace(/^\//,'')));
}
