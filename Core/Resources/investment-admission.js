// Serialize managed periodic player-cash buyers in ordinary admission mode.
// Only spending modes of advanced managers participate; routine recovery and
// recruitment do not occupy the cash-buyer queue.
const BUYERS=new Set(['home-auto-ram','programs','hacknet','hacknet-seed','cloud','cloud-seed','aug-purchase']);
export function investmentBuyer(id,args=[]){
 return BUYERS.has(id)||Array.isArray(args)&&args.length===1&&(id==='gang'&&args[0]==='--develop'||id==='sleeve'&&args[0]==='--manage');
}
export function investmentBusy(modules,processes){
 return processes.some(p=>modules.some(m=>m.script===String(p.filename).replace(/^\//,'')&&investmentBuyer(m.id,p.args)));
}
