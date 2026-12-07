/** Allocate wave slots by useful demand, keeping the configured hard process ceiling. */
export function allocateDemandQuotas(budget, rows) {
 if(!Number.isSafeInteger(budget)||budget<100)throw Error('Invalid process budget');
 const ordered=rows.filter(r=>Number.isFinite(r.demand)&&r.demand>0).map(r=>({...r,demand:Math.min(128,Math.floor(r.demand)),quota:0})).sort((a,b)=>a.host.localeCompare(b.host));
 let remaining=Math.floor(budget/4);
 while(remaining>0){const active=ordered.filter(r=>r.quota<r.demand);if(!active.length)break;for(const r of active){if(!remaining)break;r.quota++;remaining--;}}
 return new Map(ordered.map(r=>[r.host,r.quota]));
}
/** Estimate useful concurrent waves from the completion window, not installed RAM alone. */
export function timingDemand(weakenMs,gap=200,lead=1000){return Number.isFinite(weakenMs)&&weakenMs>0&&gap>0?Math.min(128,Math.max(1,Math.floor((weakenMs+lead-gap)/(4*gap)))):0;}
