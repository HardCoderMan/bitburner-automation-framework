// Shared game-process coordination. Only the managed Supervisor restarts services.
export const FULL_SERVICES = ['Manager/Hacking/scheduler.js','Manager/Hacking/cloud-batch-manager.js','Manager/Share/home-share-manager.js'];
export const FULL_WORKERS = ['Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Share/share-ram.js'];
const norm=s=>s.replace(/^\//,'');
export function fullSession(ns){
 for(const path of ['/BAF/rep-booster-state.txt','/BAF/xp-booster-state.txt']){
  if(!ns.fileExists(path,'home'))continue;
  try{if(JSON.parse(ns.read(path)).mode!=='adaptive')return true;}catch{return true;}
 }
 return false;
}
export function managedFullReady(ns){return ns.ps('home').some(p=>norm(p.filename)==='Core/Supervisor/supervisor.js'&&p.args.includes('--managed'))&&!ns.ps('home').some(p=>norm(p.filename)==='startup.js');}
export function suspendIncome(ns,hosts){
 const stop=(host,names)=>{for(const p of ns.ps(host))if(names.includes(norm(p.filename))&&ns.isRunning(p.pid)&&!ns.kill(p.pid))throw Error('Cannot suspend '+p.filename);};
 stop('home',FULL_SERVICES);
 for(const h of hosts)stop(h,['Worker/Batch/batch-loop.js']);
 for(const h of hosts)stop(h,FULL_WORKERS);
}
export function availableBudget(cash,reserve,fraction){return Math.max(0,cash-reserve)*Math.max(0,Math.min(1,fraction));}

// Shared admission for cooperating boosters. Recheck after every awaited copy.
export function boosterHostEligible(ns,host,mode){
 if(!['adaptive','full'].includes(mode)||!ns.serverExists(host)||!ns.hasRootAccess(host))return false;
 return mode==='full'||!ns.cloud.getServerNames().includes(host);
}
export function incomeWorkerPresent(processes){
 const names=new Set(['worker.js','batch-loop.js','batch-worker.js','Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js']);
 return processes.some(p=>names.has(norm(p.filename)));
}
