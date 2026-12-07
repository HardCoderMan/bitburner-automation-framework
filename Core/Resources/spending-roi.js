/** Read-only marginal ROI planner for independent, executable next-step offers.
 * All costs are player cash; gains are incremental cash per second in one epoch.
 * This is a bounded greedy policy, not an exact knapsack or a purchase executor.
 * Rebuild offers after every real purchase; never reuse a stale plan.
 */
export function planSpending(offers, {cash, reserve, budget, horizonSeconds, maxActions=32, now, maxAgeMs=15000}) {
  if (![cash,reserve,budget,horizonSeconds,now,maxAgeMs].every(Number.isFinite) ||
      cash<0 || reserve<0 || budget<0 || horizonSeconds<=0 || maxAgeMs<0 ||
      !Number.isSafeInteger(maxActions) || maxActions<0 || !Array.isArray(offers)) {
    throw Error('Invalid ROI spending inputs');
  }
  const limit=Math.min(budget,Math.max(0,cash-reserve));
  const seen=new Set(), eligible=[], rejected=[];
  for (const o of offers) {
    if (!o || typeof o.id!=='string' || !o.id || seen.has(o.id)) throw Error('Invalid or duplicate offer id');
    seen.add(o.id);
    if (typeof o.module!=='string' || !o.module ||
        ![o.cost,o.gainPerSecond,o.sampledAt].every(Number.isFinite) ||
        o.cost<=0 || o.gainPerSecond<=0 || o.sampledAt>now || now-o.sampledAt>maxAgeMs) {
      rejected.push({id:o.id,reason:'invalid or stale estimate'}); continue;
    }
    const paybackSeconds=o.cost/o.gainPerSecond;
    if (!Number.isFinite(paybackSeconds) || paybackSeconds>horizonSeconds) {
      rejected.push({id:o.id,reason:'payback horizon'}); continue;
    }
    eligible.push({...o,paybackSeconds});
  }
  eligible.sort((a,b)=>a.paybackSeconds-b.paybackSeconds || b.gainPerSecond-a.gainPerSecond || (a.id<b.id?-1:a.id>b.id?1:0));
  let spent=0, gainPerSecond=0;
  const selected=[], modules=new Set();
  for (const o of eligible) {
    // One offer per module per snapshot: successive costs/gains may depend on it.
    if (modules.has(o.module)) {rejected.push({id:o.id,reason:'module already selected'});continue;}
    if (selected.length>=maxActions || o.cost>limit-spent ||
        !Number.isFinite(spent+o.cost) || spent+o.cost>limit ||
        !Number.isFinite(gainPerSecond+o.gainPerSecond)) {
      rejected.push({id:o.id,reason:'budget or action limit'});continue;
    }
    selected.push(o);modules.add(o.module);spent+=o.cost;gainPerSecond+=o.gainPerSecond;
  }
  return {limit,spent,remaining:Math.max(0,limit-spent),gainPerSecond,selected,rejected};
}
