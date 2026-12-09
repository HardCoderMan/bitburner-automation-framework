// Placement is per host, never pooled across hosts for a single script/thread.
// Pure planner: only rooted, valid, unoccupied candidates with actual free RAM.
export function planWorkerPlacement(rows,ram){
 if(!Array.isArray(rows)||!Number.isFinite(ram)||ram<=0)return [];
 const seen=new Set(),result=[];
 for(const r of rows){
  if(!r||typeof r.host!=='string'||!r.host||seen.has(r.host))continue;
  seen.add(r.host);
  if(r.rooted!==true||r.occupied!==false||![r.max,r.used,r.reserve].every(Number.isFinite)||r.max<0||r.used<0||r.used>r.max||r.reserve<0)continue;
  const threads=Math.floor((r.max-r.used-r.reserve)/ram);
  if(threads>0&&Number.isSafeInteger(threads))result.push({host:r.host,threads});
 }
 return result.sort((a,b)=>Number(a.host==='home')-Number(b.host==='home')||b.threads-a.threads||a.host.localeCompare(b.host));
}
export function canHandoff({max,free,bootstrap,system,supervisor,scheduler,root,commands}){
 return [max,free,bootstrap,system,supervisor,scheduler,root,commands].every(x=>Number.isFinite(x)&&x>0)&&free<=max&&free+bootstrap<=max+1e-6&&free>=system+supervisor&&free+bootstrap>=supervisor+scheduler+root+commands;
}

// A spawned phase releases the current single-thread controller first.
// Do not count a missing script or impossible self RAM as reclaimable.
export function canReplacePhase({max,used,current,next}){
 return [max,used,current,next].every(Number.isFinite)&&max>0&&used>=0&&used<=max+1e-6&&current>0&&current<=used+1e-6&&next>0&&next<=max-Math.max(0,used-current)+1e-6;
}
