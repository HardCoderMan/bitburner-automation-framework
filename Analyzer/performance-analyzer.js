import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';
import {batchQuota} from '../../Core/Resources/batch-budget.js';
export function summarize(rows){
 const total=rows.reduce((a,r)=>({max:a.max+r.max,used:a.used+r.used,processes:a.processes+r.processes,batch:a.batch+r.batch}),{max:0,used:0,processes:0,batch:0});
 return {...total,utilization:total.max?100*total.used/total.max:0};
}
export async function main(ns){
 const log=createLogger(ns,'PERFORMANCE',{output:'terminal'});
 if(ns.args.length)return log.warn('Usage: baf performance');
 const hosts=ns.cloud.getServerNames();
 const rows=hosts.map(host=>{const ps=ns.ps(host);return {host,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),processes:ps.length,batch:ps.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-worker.js').length};});
 const s=summarize(rows),budget=loadConfig(ns).batch.processBudget,quota=batchQuota(budget,Math.max(1,hosts.length));
 log.info(`Cloud ${hosts.length} hosts; ${s.processes} processes; ${s.batch} batch workers; RAM ${s.utilization.toFixed(2)}%`);
 log.info(`Configured wave budget ${budget}; max ${quota} batches/host; preparation and other jobs excluded from budget`);
 for(const r of rows.sort((a,b)=>b.batch-a.batch||a.host.localeCompare(b.host)))log.info(`${r.host}: ${r.batch} batch workers / ${r.processes} processes; RAM ${r.max?(100*r.used/r.max).toFixed(2):'0'}%`);
 log.success('Read-only snapshot complete; no processes modified');
}
