import {readState,writeState} from '../State/state.js';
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

// Each producer owns its own reset-scoped snapshot; absence is not a zero return.
export function freshRate(sample,now,maxAge=120000){
 if(!sample||![sample.rate,sample.at,now,maxAge].every(Number.isFinite)||maxAge<0||sample.rate<0||sample.at<0||sample.at>now||now-sample.at>maxAge)return null;
 return sample.rate;
}
export function measuredRatio(sample,now){
 const rate=freshRate(sample,now);
 return rate!==null&&Number.isFinite(sample.model)&&sample.model>0?Math.min(1,rate/sample.model):null;
}
export async function publishOffer(ns,module,offer){
 await writeState(ns,'roi-'+module,{offer,at:Date.now()});
}
export function pendingProductiveOffers(ns,module,now=Date.now()){
 const offers=[];
 for(const other of ['hacknet','cloud']){
  if(other===module)continue;
  const s=readState(ns,'roi-'+other);
  const o=s.data?.offer;
  if(s.status==='active'&&o?.module===other&&o.id===other&&[now,s.data.at,o.sampledAt,o.cost,o.gainPerSecond].every(Number.isFinite)&&o.cost>0&&o.gainPerSecond>0&&o.sampledAt>=0&&o.sampledAt<=s.data.at&&s.data.at<=now&&now-o.sampledAt<=90000)offers.push(o);
 }
 return offers;
}
// The requesting manager's own budget is not a ceiling on a competing
// manager's already quoted offer. Both still share the current cash reserve.
export function preferredProductiveOffer(offer,others,cash,reserve,budget,now){
 if(!offer||!Array.isArray(others)||!Number.isFinite(budget)||budget<0||!Number.isFinite(offer.cost)||offer.cost<=0||offer.cost>budget)return null;
 return planSpending([offer,...others],{cash,reserve,budget:Math.max(0,cash-reserve),horizonSeconds:86400,maxActions:1,now,maxAgeMs:90000}).selected[0]??null;
}
export function competingOffer(ns,module,offer,cash,reserve,budget,now=Date.now()){
 return preferredProductiveOffer(offer,pendingProductiveOffers(ns,module,now),cash,reserve,budget,now)?.module===module;
}

/** A stable assignment and a fresh, positive observed/model ratio are required
 * before coordinated live migration. This is a confidence guard, not a gain proof. */
export function migrationFeedbackReady(sample,signature,now,minRatio=0.5){
 const ratio=measuredRatio(sample,now);
 return typeof signature==='string'&&sample?.signature===signature&&ratio!==null&&ratio>=minRatio&&ratio>0;
}
/** Bootstrap a previously empty cloud fleet without inventing an income estimate. */
export function cloudBootstrapOption(options,hostCount){
 if(hostCount!==0)return null;
 return options.filter(o=>o.kind==='buy'&&Number.isFinite(o.cost)&&o.cost>0).sort((a,b)=>a.cost-b.cost||a.ram-b.ram)[0]??null;
}

/** Nonproductive purchases leave enough available cash for the best fresh
 * affordable productive offer; no speculative cash-flow assumption. */
export function productiveCashReserve(offers,cash,reserve,now){
 const plan=planSpending(offers,{cash,reserve,budget:Math.max(0,cash-reserve),horizonSeconds:86400,maxActions:1,now,maxAgeMs:90000});
 return reserve+plan.spent;
}
