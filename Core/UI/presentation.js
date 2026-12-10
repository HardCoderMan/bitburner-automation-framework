import {cloudIncomeKind} from '../Resources/income-worker.js';
export function statusTone(status){return ({ACTIVE:'success',AVAILABLE:'success',LOCKED:'warning','NOT RUNNING':'warning',UNKNOWN:'warning',DISABLED:'muted','ON DEMAND':'muted',SCHEDULED:'accent',QUEUED:'accent','WAITING RAM':'accent'})[status]??'muted';}
export function valueTone(value){return /^[-−]\$/.test(String(value))?'error':['CHECK REQUIRED','UNKNOWN','LOCKED','CAPACITY LIMITED','STALLED','UNAVAILABLE','BACKOFF','FAILED'].includes(value)?'warning':['N/A','—','Measuring…','OBSERVING','PAUSED','DISABLED'].includes(value)?'muted':'success';}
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

// Verified against Bitburner 3.0.2 (5b36fe2), Server/data/Constants and
// Hacknet/data/Constants. Cloud caps and node count are live API values.
export const HOME_RAM_LIMIT=1073741824;
export const HACKNET_NODE_LIMITS=Object.freeze({level:200,ram:64,cores:16});
export const HACKNET_SERVER_LIMITS=Object.freeze({level:300,ram:8192,cores:128,cache:15});
const validPositive=v=>Number.isFinite(v)&&v>0;
export function cloudAssignment(processes){
 const targets=new Set();
 for(const p of processes){
  const a=p?.args,name=String(p?.filename??'').replace(/^\//,'');
  if(cloudIncomeKind(p)&&cloudIncomeKind(p)!=='batch'||name==='Worker/Batch/batch-loop.js'&&a?.length===3&&a[1]===14&&typeof a[0]==='string'&&a[0]&&Number.isSafeInteger(a[2])&&a[2]>=1&&a[2]<=128)targets.add(a[0]);
 }
 return targets.size?[...targets].sort().join(', '):null;
}
export function usageTone(used,max){
 if(!validPositive(max)||!Number.isFinite(used)||used<0||used>max+.001)return 'muted';
 return used===0?'muted':used/max>.9?'warning':'success';
}
export function capacitySummary(rows,limit,slots){
 const values=rows.map(r=>r.max),valid=values.every(validPositive);
 const known=valid&&validPositive(limit)&&values.every(v=>v<=limit);
 const maxed=known?values.filter(v=>v===limit).length:null;
 return {count:rows.length,limit:validPositive(limit)?limit:null,slots:Number.isSafeInteger(slots)&&slots>=0?slots:null,min:valid&&values.length?Math.min(...values):null,max:valid&&values.length?Math.max(...values):null,maxed,allExistingMaxed:known&&values.length>0&&maxed===values.length,fleetMaxed:known&&values.length>0&&maxed===values.length&&Number.isSafeInteger(slots)&&slots===values.length};
}
export function sortCloudRows(rows,key='host',descending=false){
 const cmp=(a,b)=>String(a??'').localeCompare(String(b??''),undefined,{numeric:true});
 const value=r=>key==='ram'?r.max:key==='usage'?(r.max>0?r.used/r.max:-1):key==='processes'?r.processes.length:key==='target'?r.target??'':r.host;
 return [...rows].sort((a,b)=>{const x=value(a),y=value(b);return (typeof x==='number'&&typeof y==='number'?x-y:cmp(x,y))*(descending?-1:1)||cmp(a.host,b.host);});
}
export function hacknetCapacity(nodes,slots){
 const valid=Array.isArray(nodes)&&nodes.every(s=>s&&['level','ram','cores'].every(k=>validPositive(s[k])));
 if(!valid)return null;
 const mode=nodes.length===0?'unknown':nodes.every(s=>Object.hasOwn(s,'cache'))?'server':nodes.every(s=>!Object.hasOwn(s,'cache'))?'node':'unknown';
 const limits=mode==='server'?HACKNET_SERVER_LIMITS:mode==='node'?HACKNET_NODE_LIMITS:null;
 const fields=limits?Object.keys(limits):['level','ram','cores'];
 const known=Boolean(limits)&&nodes.every(s=>fields.every(k=>validPositive(s[k])&&s[k]<=limits[k]));
 const ranges=Object.fromEntries(fields.map(k=>[k,nodes.length&&nodes.every(s=>validPositive(s[k]))?[Math.min(...nodes.map(s=>s[k])),Math.max(...nodes.map(s=>s[k]))]:null]));
 const isMaxed=s=>known&&fields.every(k=>s[k]===limits[k]);
 const maxed=known?nodes.filter(isMaxed).length:null;
 return {count:nodes.length,slots:slots===Infinity?Infinity:Number.isSafeInteger(slots)&&slots>=0?slots:null,mode,limits,ranges,maxed,allExistingMaxed:known&&nodes.length>0&&maxed===nodes.length,fleetMaxed:known&&nodes.length>0&&maxed===nodes.length&&slots===nodes.length,nodes:nodes.map((s,i)=>({...s,index:i,maxed:known?isMaxed(s):null})),production:nodes.every(s=>Number.isFinite(s.production)&&s.production>=0)?nodes.reduce((n,s)=>n+s.production,0):null};
}
export function portfolioRateLabel(stockAvailable,value,format){
 return stockAvailable===false?'LOCKED':stockAvailable!==true?'N/A':Number.isFinite(value)?format(value):'Measuring…';
}

// Format only the verified structured budget reason; unknown reasons remain
// text. This is a recorded attempt, not a live balance or a completion claim.
// Read current ownership independently of the historical purchase attempt.
// A cache reward or manually created program is not a BAF purchase.
export function programAttemptOwnership(ns,record){
 const id=record?.status==='active'?record.data?.id:null;
 if(typeof id!=='string'||!id)return null;
 try{
  const owned=id==='TOR'?ns.hasTorRouter():ns.fileExists(id,'home');
  return typeof owned==='boolean'?owned:null;
 }catch{return null;}
}
export function programAttemptSummary(record,format,owned=null){
 if(record?.status!=='active'||typeof record.data?.id!=='string')return null;
 const d=record.data,reason=typeof d.reason==='string'?d.reason:'No recorded reason';
 if(owned===true)return {id:d.id,at:null,status:'OWNED',detail:'Current ownership verified; no purchase needed'};
 if(owned===false&&d.ok===true)return {id:d.id,at:null,status:'NOT OWNED',detail:'Previously purchased; current ownership not detected'};
 const match=reason.match(/^budget: need \$(\d+(?:\.\d+)?); available \$(\d+(?:\.\d+)?)$/);
 const amounts=match?match.slice(1).map(Number):[];
 const budget=amounts.length===2&&amounts.every(Number.isFinite)&&amounts[0]>0&&amounts[1]>=0;
 return {id:d.id,at:Number.isFinite(d.at)?d.at:null,status:d.ok===true?'PURCHASED':budget?'WAITING BUDGET':'DEFERRED',detail:budget?'Available '+format(amounts[1])+' / '+format(amounts[0])+' required':reason};
}

// Each plotted value is a rolling rate, not an instantaneous transaction.
// Preserve missing intervals; never connect across a reset or a sampling gap.
export const INCOME_HISTORY_MS=6*60*60*1000;
export const INCOME_HISTORY_LIMIT=10810;
export const INCOME_WINDOWS=Object.freeze([2,5,10,30,60,180,360]);
export function chartWindow(history,minutes=2,anchor=null){
 if(!INCOME_WINDOWS.includes(minutes)||!Array.isArray(history))return null;
 let first=Infinity,last=-Infinity;
 for(const r of history){if(Number.isFinite(r?.time)){first=Math.min(first,r.time);last=Math.max(last,r.time);}}
 if(!Number.isFinite(first))return null;
 const duration=minutes*60000,earliest=Math.min(last,first+duration),end=anchor===null||!Number.isFinite(anchor)?last:Math.max(earliest,Math.min(last,anchor));
 return {start:end-duration,end,earliest,last,canBack:end>earliest,canForward:end<last};
}
export function retainIncomeHistory(history,row){
 if(!Number.isFinite(row?.time))return [];
 const last=history.at(-1)?.time;
 if(Number.isFinite(last)&&row.time<last)return [row];
 return [...history.filter(r=>r.time>=row.time-INCOME_HISTORY_MS&&r.time<row.time),row].slice(-INCOME_HISTORY_LIMIT);
}
// Preserve extrema and chronology when compressing long plotted series.
export function chartPlotPoints(segment,start,end){
 if(segment.length<=600)return segment;
 const buckets=new Map(),width=(end-start)/240;
 for(const r of segment){const key=Math.floor((r.time-start)/width);const b=buckets.get(key);if(!b)buckets.set(key,{first:r,last:r,min:r,max:r});else{b.last=r;if(r.value<b.min.value)b.min=r;if(r.value>b.max.value)b.max=r;}}
 return [...buckets.values()].flatMap(b=>[...new Set([b.first,b.min,b.max,b.last])].sort((a,c)=>a.time-c.time));
}
export function chartSeries(history,metric,minutes=2,anchor=null){
 if(!['hacking','hacknet','contracts','cash','cashSample','stock','wealth'].includes(metric)||!INCOME_WINDOWS.includes(minutes)||!Array.isArray(history))return null;
 const ordered=[...new Map(history.filter(r=>Number.isFinite(r?.time)).map(r=>[r.time,r])).values()].sort((a,b)=>a.time-b.time);
 if(!ordered.length)return null;
 const viewport=chartWindow(ordered,minutes,anchor);if(!viewport)return null;
 const {start,end}=viewport;
 const rows=ordered.filter(r=>r.time>=start&&r.time<=end),values=rows.filter(r=>Number.isFinite(r[metric]));
 if(!values.length)return null;
 const segments=[];let segment=[];
 for(const r of rows){
  if(!Number.isFinite(r[metric])||(segment.length&&r.time-segment.at(-1).time>10000)){
   if(segment.length)segments.push(segment);segment=[];
  }
  if(Number.isFinite(r[metric]))segment.push({time:r.time,value:r[metric]});
 }
 if(segment.length)segments.push(segment);
 const nums=values.map(r=>r[metric]),low=Math.min(...nums),high=Math.max(...nums),min=Math.min(0,low),max=Math.max(0,high);
 // Mean of the observed rolling samples, not a total or time-weighted rate.
 const avg=nums.reduce((n,v)=>n+v/nums.length,0);
 if(!Number.isFinite(max-min)||!Number.isFinite(avg))return null;
 const all=segments.flat(),selected=all.length>964?new Set(chartPlotPoints(all,start,end)):null;
 const plotted=selected?segments.map(s=>s.filter(r=>selected.has(r))).filter(s=>s.length):segments;
 return {start,end,min,max:max===min?min+1:max,low,high,avg,current:Number.isFinite(rows.at(-1)[metric])?rows.at(-1)[metric]:null,count:nums.length,segments:plotted};
}
