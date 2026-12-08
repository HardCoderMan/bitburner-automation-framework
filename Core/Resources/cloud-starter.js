// Exact, existing starter worker protocol; never claim arbitrary manual jobs.
export const isCloudStarter=p=>p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&p.args?.length===2&&typeof p.args[0]==='string'&&p.args[0].length>0&&(p.args[1]===7||(p.args[1]==='bootstrap'&&p.args[0]==='n00dles'));
export const isBatchController=p=>p.filename.replace(/^\//,'')==='Manager/Hacking/cloud-batch-manager.js'&&p.args?.length===0;
export function starterCloudAllowed(processes){return !processes.some(isBatchController);}
export function cloudSeedRam(workerRam){return Number.isFinite(workerRam)&&workerRam>0?Math.max(2,2**Math.ceil(Math.log2(workerRam))):null;}
