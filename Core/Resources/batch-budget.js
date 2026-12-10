// A deterministic allocation of the HWGW wave budget, not a reservation of RAM.
export function batchQuota(processBudget, hosts) {
    if (!Number.isSafeInteger(processBudget) || processBudget < 100 || !Number.isSafeInteger(hosts) || hosts < 1) throw Error('Invalid batch process budget');
    return Math.min(128, Math.max(1, Math.floor(processBudget / (4 * hosts))));
}
export function waveLimit(quota, waveSlots, capacity, required) {
    if (![quota,waveSlots,capacity,required].every(Number.isFinite) || required <= 0) return 0;
    return Math.max(0, Math.min(128, Math.floor(quota), Math.floor(waveSlots), Math.floor(capacity / required)));
}

/** Distribute a global wave process cap using deterministic largest remainder.
 * Zero-quota machines must not launch a wave. No claim about prep/other processes. */
export function allocateBatchQuotas(processBudget,machines){
 if(!Number.isSafeInteger(processBudget)||processBudget<100)throw Error('Invalid batch process budget');
 const rows=machines.filter(m=>Number.isFinite(m.ram)&&m.ram>0).map(m=>({host:m.host,weight:m.ram,quota:0})).sort((a,b)=>a.host.localeCompare(b.host));
 let left=Math.min(Math.floor(processBudget/4),128*rows.length);
 while(left>0){const active=rows.filter(r=>r.quota<128);if(!active.length)break;const sum=active.reduce((n,r)=>n+r.weight,0);const count=left;
 const ranked=active.map(r=>{const ideal=count*r.weight/sum,add=Math.min(128-r.quota,Math.floor(ideal));r.quota+=add;left-=add;return {r,rem:ideal-Math.floor(ideal)};}).sort((a,b)=>b.rem-a.rem||a.r.host.localeCompare(b.r.host));
 for(const {r} of ranked){if(!left)break;if(r.quota<128){r.quota++;left--;}}
 }
 return new Map(rows.map(r=>[r.host,r.quota]));
}

// Launch a synchronous group. Every successfully returned PID is retained,
// even when cancellation fails or throws. The caller must drain the entire
// returned group before another preparation or wave may start.
export function launchBatchGroup(jobs,launch,stop){
 const pids=[];
 for(const job of jobs){
  let pid=0;
  try{pid=launch(job);}catch{/* treat as incomplete */}
  if(!Number.isSafeInteger(pid)||pid<=0||pids.includes(pid))break;
  pids.push(pid);
 }
 const complete=pids.length===jobs.length;
 if(!complete)for(const pid of pids)try{stop(pid);}catch{/* caller still waits for PID */}
 return {complete,pids};
}
export function validBatchTiming(ht,gt,wt){return [ht,gt,wt].every(n=>Number.isFinite(n)&&n>0)&&ht<=wt&&gt<=wt;}
export function batchChildPids(processes,target){
 return processes.filter(p=>String(p.filename).replace(/^\//,'')==='Worker/Batch/batch-worker.js'&&p.args?.[0]===target&&Number.isSafeInteger(p.pid)&&p.pid>0).map(p=>p.pid);
}

// Reject inconsistent target observations rather than entering a zero-yield
// preparation loop or deriving threads from invalid measurements.
export function batchTargetState(security,minimum,money,max){
 if(![security,minimum,money,max].every(Number.isFinite)||minimum<=0||security<minimum-0.000001||max<=0||money<0||money>max*1.000001)return null;
 const sec=Math.max(0,security-minimum);
 return {sec,money,max,ready:sec<=0.000001&&money>=max*0.999999};
}
