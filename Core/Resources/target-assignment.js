/** Maximum-weight one-to-one assignment for unassigned hosts. Existing feasible
 * assignments are fixed by the caller. Dummy columns permit leaving a host idle.
 * Hungarian algorithm, O(hosts^2 * (targets+hosts)); no game API or side effects. */
export function optimizeAssignments(hosts, targets, score) {
 const hs=[...hosts].sort((a,b)=>a.host.localeCompare(b.host)), ts=[...targets].sort();
 if(new Set(hs.map(h=>h.host)).size!==hs.length||new Set(ts).size!==ts.length)throw Error('Duplicate assignment input');
 const n=hs.length,m=ts.length+n;
 if(!n||!ts.length)return new Map();
 const values=hs.map(h=>ts.map(t=>{const v=score(h,t);return Number.isFinite(v)&&v>0?v:0;}));
 const max=values.reduce((a,row)=>row.reduce((b,v)=>Math.max(b,v),a),0);
 if(!max)return new Map();
 const cost=(i,j)=>j<=ts.length?1-values[i-1][j-1]/max:1;
 const u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{used[j0]=true;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){const cur=cost(i0,j)-u[i0]-v[j];if(cur<min[j]){min[j]=cur;way[j]=j0;}if(min[j]<delta){delta=min[j];j1=j;}}
   for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0!==0);
 }
 const out=new Map();
 for(let j=1;j<=ts.length;j++)if(p[j]&&values[p[j]-1][j-1]>0)out.set(hs[p[j]-1].host,{target:ts[j-1],value:values[p[j]-1][j-1]});
 return out;
}

/** Compare two feasible plans, not observed revenue. No mutations or game APIs. */
export function compareAssignments(baseline, candidate){
 const sum=plan=>[...plan.values()].reduce((a,r)=>a+(Number.isFinite(r.value)&&r.value>0?r.value:0),0);
 const before=sum(baseline),after=sum(candidate);
 const changes=[...new Set([...baseline.keys(),...candidate.keys()])].sort().flatMap(host=>{
  const from=baseline.get(host)?.target??null,to=candidate.get(host)?.target??null;
  return from===to?[]:[{host,from,to}];
 });
 return {baseline:before,candidate:after,gainPercent:before>0?100*(after-before)/before:null,changes};
}
