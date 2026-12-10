// Serialize managed periodic player-cash buyers in ordinary admission mode.
// Continuous trading, manual commands and corporate funds are not held under
// this process-lifetime queue; their own synchronous guards still apply.
const BUYERS=new Set(['home-auto-ram','programs','hacknet','hacknet-seed','cloud','cloud-seed','aug-purchase']);
export const investmentBuyer=id=>BUYERS.has(id);
export function investmentBusy(modules,processes){
 const paths=new Set(modules.filter(m=>investmentBuyer(m.id)).map(m=>m.script));
 return processes.some(p=>paths.has(String(p.filename).replace(/^\//,'')));
}
