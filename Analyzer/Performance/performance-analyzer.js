import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';
export function summarize(rows){
 const total=rows.reduce((a,r)=>({max:a.max+r.max,used:a.used+r.used,processes:a.processes+r.processes,batch:a.batch+r.batch}),{max:0,used:0,processes:0,batch:0});
 return {...total,utilization:total.max?100*total.used/total.max:0};
}
export async function main(ns){
 const log=createLogger(ns,'PERFORMANCE',{output:'terminal'});
 if(ns.args.length)return log.warn('Usage: baf performance');
 const hosts=ns.cloud.getServerNames();
 const rows=hosts.map(host=>{const ps=ns.ps(host);return {host,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),processes:ps.length,batch:ps.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-worker.js').length,quota:ps.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-loop.js'&&Number.isSafeInteger(p.args[2])&&p.args[2]>0).reduce((n,p)=>n+p.args[2],0)};});
 const s=summarize(rows),budget=loadConfig(ns).batch.processBudget; const quota=rows.reduce((n,r)=>n+r.quota,0);
 log.info(`Cloud ${hosts.length} hosts; ${s.processes} processes; ${s.batch} batch workers; RAM ${s.utilization.toFixed(2)}%`);
 log.info(`Configured cloud process budget ${budget}; observed ${s.processes}/${budget}; running parent wave slots ${quota}; external jobs counted at planning time`);
 for(const r of rows.sort((a,b)=>b.batch-a.batch||a.host.localeCompare(b.host)))log.info(`${r.host}: ${r.batch} batch workers / ${r.processes} processes; RAM ${r.max?(100*r.used/r.max).toFixed(2):'0'}%`);
 const planned=rows.reduce((n,r)=>n+(r.quota>0?1+4*r.quota:0),0);
 log.info(`Parent wave allocation ${planned}; unallocated slots vs configured ceiling ${Math.max(0,budget-planned)} (excludes other processes); free RAM ${ns.format.number(Math.max(0,s.max-s.used))} GB`);
 const saturated=rows.filter(r=>r.quota>0 && r.batch>=4*r.quota && r.max>0 && r.used/r.max<0.5);
 if(saturated.length)log.info(`${saturated.length} hosts at nominal wave-worker count with RAM below 50%; inspect timing and wave limits before increasing budget`);
 const report=[`PERFORMANCE | ${new Date().toISOString()}`,`Cloud hosts: ${hosts.length} | RAM ${s.utilization.toFixed(2)}% | cloud process budget ${budget} | observed ${s.processes} | parent wave slots ${quota}`, 'HOST | WORKERS | PROCESSES | USED GB | MAX GB | WAVE SLOTS',...rows.map(r=>`${r.host} | ${r.batch} | ${r.processes} | ${r.used} | ${r.max} | ${r.quota}`),`Parent wave allocation: ${planned} | free RAM GB: ${Math.max(0,s.max-s.used)} | other processes not included in parent allocation`, 'Snapshot only; preparation workers may be included. Low RAM utilization alone does not imply low throughput.'];
 await ns.write('/BAF/performance-report.txt',report.join('\n'),'w');
 log.success('Read-only snapshot complete; no processes modified | /BAF/performance-report.txt');
}
