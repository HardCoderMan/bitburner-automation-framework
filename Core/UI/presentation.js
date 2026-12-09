export function statusTone(status){return ({ACTIVE:'success',AVAILABLE:'success',LOCKED:'warning','NOT RUNNING':'warning',UNKNOWN:'warning',DISABLED:'muted','ON DEMAND':'muted',SCHEDULED:'accent','WAITING RAM':'accent'})[status]??'muted';}
export function valueTone(value){return /^[-−]\$/.test(String(value))?'error':['CHECK REQUIRED','UNKNOWN','CAPACITY LIMITED','STALLED','UNAVAILABLE','BACKOFF','FAILED'].includes(value)?'warning':['N/A','—','Measuring…','OBSERVING','PAUSED','DISABLED'].includes(value)?'muted':'success';}
export function runtimeLabels(runtime){return {income:runtime?.income?.status?.toUpperCase()??'UNKNOWN',admission:runtime?.tick?.status?.toUpperCase()??'UNKNOWN',detail:runtime?.tick?.message??'No verified retry error'};}
export function moduleTiming(module,history={},errors={},paused=false){const last=history[module.id];return {last:Number.isFinite(last)?last:null,error:errors[module.id]??null,next:!paused&&module.status==='SCHEDULED'&&Number.isFinite(last)?last+module.intervalMs:null};}
export function seriesDomain(history){const rows=history.filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.hacking)).sort((a,b)=>a.time-b.time);if(rows.length<2||rows.at(-1).time===rows[0].time)return null;return {rows,start:rows[0].time,end:rows.at(-1).time,min:Math.min(0,...rows.map(x=>x.hacking)),max:Math.max(1,...rows.map(x=>x.hacking))};}

// Explicit error lines only; do not infer a crash from a process disappearing.
export function lastLoggedError(logs){
 if(!Array.isArray(logs))return null;
 for(let i=logs.length-1;i>=0;i--){
  const line=String(logs[i]).replace(/\x1b\[[0-9;]*m/g,'').replace(/^\[[^\]\r\n]{1,60}\]\s*/,'').trim();
  const m=line.match(/^(?:(?:\d{2}:\d{2}:\d{2}|\d{4}-\d{2}-\d{2}T[^|]+)\s*\|\s*)?(?:✖\s*)?ERROR\s+(?:\|\s*)?([A-Z0-9 _-]+)\s*\|\s*(.+)$/);
  // Older cloud-manager versions misclassified the exact zero-failure summary.
  if(m&&m[1].trim()==='HACKING'&&/^CLOUD v\d+ \| (?:BATCH|NORMAL) \| Active \d+\/\d+ \| Idle \d+ \| Failed 0 \| RAM [\d.]+% \| Potential \$[^|]+\/s$/.test(m[2]))continue;
  if(m)return {line:line.slice(0,500),message:m[2].slice(0,400)};
 }
 return null;
}
// Session-local bounded observations. Recent process logs are best effort.
export function observeModuleErrors(modules,scripts,previous={},now=Date.now()){
 const out={...previous},byPath=new Map(modules.map(m=>[m.script,m.id]));
 for(const p of scripts){
  if(p?.server!=='home'||!Number.isSafeInteger(p.pid)||typeof p.filename!=='string')continue;
  const id=byPath.get(p.filename.replace(/^\//,''));if(!id)continue;
  const e=lastLoggedError(p.logs);if(!e)continue;
  const key=p.pid+':'+e.line,seen=out[id]?.seen??[];
  if(seen.includes(key))continue;
  out[id]={pid:p.pid,time:now,message:e.message,seen:[...seen,key].slice(-64)};
 }
 return out;
}
