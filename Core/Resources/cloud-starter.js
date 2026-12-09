// Exact, existing starter worker protocol; never claim arbitrary manual jobs.
export const isCloudStarter=p=>p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&p.args?.length===2&&typeof p.args[0]==='string'&&p.args[0].length>0&&(p.args[1]===7||(p.args[1]==='bootstrap'&&p.args[0]==='n00dles'));
export const isBatchController=p=>p.filename.replace(/^\//,'')==='Manager/Hacking/cloud-batch-manager.js'&&p.args?.length===0;
export function starterCloudAllowed(processes){return !processes.some(isBatchController);}
export function cloudSeedRam(workerRam){return Number.isFinite(workerRam)&&workerRam>0?Math.max(2,2**Math.ceil(Math.log2(workerRam))):null;}

// During managed handoff the Scheduler may resize an existing starter, but
// never claim an empty cloud or a batch-owned/foreign worker while Batch is live.
const clean=p=>p.filename.replace(/^\//,'');
export function managedStarterControllers(home){return home.some(p=>clean(p)==='Core/Supervisor/supervisor.js'&&p.args?.length===1&&p.args[0]==='--managed')&&home.some(p=>clean(p)==='Manager/Hacking/scheduler.js'&&p.args?.length===0);}
export function starterCloudHostAllowed(home,remote){
 if(starterCloudAllowed(home))return true;
 if(!managedStarterControllers(home))return false;
 const income=remote.filter(p=>['Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js'].includes(clean(p)));
 return income.length===1&&isCloudStarter(income[0]);
}
