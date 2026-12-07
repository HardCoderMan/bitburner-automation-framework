/** Exact discrete allocation for a fixed set of unique targets. Each selected host
 * retains its parent and at least one batch slot. This is a model, not measured ROI. */
export function optimizeQuotas(rows, slots) {
 if(!Number.isSafeInteger(slots)||slots<0||slots>3200||!Array.isArray(rows)||new Set(rows.map(r=>r.host)).size!==rows.length)throw Error('Invalid ROI inventory');
 if(!rows.length)return {quotas:new Map(),value:0,used:0};
 if(slots<rows.length)throw Error('Insufficient quota slots');
 for(const r of rows)if(typeof r.host!=='string'||!Array.isArray(r.values)||r.values.length<2||r.values.length>129||r.values.some(v=>!Number.isFinite(v)||v<0))throw Error('Invalid ROI curve');
 const ordered=[...rows].sort((a,b)=>a.host.localeCompare(b.host));
 let dp=new Float64Array(slots+1).fill(-Infinity);dp[0]=0;const history=[];
 for(const r of ordered){const next=new Float64Array(slots+1).fill(-Infinity),pick=new Uint8Array(slots+1);
  for(let used=0;used<=slots;used++){if(!Number.isFinite(dp[used]))continue;for(let q=1;q<r.values.length&&used+q<=slots;q++){const score=dp[used]+r.values[q];if(score>next[used+q]){next[used+q]=score;pick[used+q]=q;}}}
  dp=next;history.push(pick);
 }
 let used=0;for(let i=1;i<=slots;i++)if(dp[i]>dp[used])used=i;
 if(!Number.isFinite(dp[used]))throw Error('No feasible ROI plan');
 const value=dp[used],total=used,quotas=new Map();for(let i=ordered.length-1;i>=0;i--){const q=history[i][used];quotas.set(ordered[i].host,q);used-=q;}
 return {quotas,value,used:total};
}
export function quotaGain(before,after){return before>0&&Number.isFinite(before)&&Number.isFinite(after)?100*(after-before)/before:null;}
