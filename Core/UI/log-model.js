export function processLogKey(p){return JSON.stringify([p.host??p.server,p.pid,String(p.filename??'').replace(/^\//,''),p.args??[]]);}
export function logSources(active,recent,query='',selected=''){
 const q=query.trim().toLowerCase();
 const rows=[...new Map([...recent.map(p=>({...p,host:p.server,ended:true})),...active.map(p=>({...p,ended:false}))].map(p=>[processLogKey(p),p])).values()].filter(p=>Number.isSafeInteger(p.pid)&&p.pid>0&&typeof p.host==='string'&&typeof p.filename==='string');
 const matching=rows.filter(p=>[p.host,p.filename,p.pid,...(p.args??[])].join(' ').toLowerCase().includes(q)).sort((a,b)=>Number(a.ended)-Number(b.ended)||a.host.localeCompare(b.host)||a.pid-b.pid).slice(0,200);
 const chosen=rows.find(p=>processLogKey(p)===selected);if(chosen&&!matching.some(p=>processLogKey(p)===selected))matching.unshift(chosen);
 return matching;
}
export function logLines(lines,level='ALL',query=''){
 const q=query.trim().toLowerCase();
 return (Array.isArray(lines)?lines:[]).slice(-200).map(raw=>{
  const text=String(raw).replace(/\x1b\[[0-9;]*m/g,'').slice(0,2000);
  const m=text.match(/^(?:(?:\d{2}:\d{2}:\d{2}|\d{4}-\d{2}-\d{2}T[^|]+)\s*\|\s*)?(?:[^\w\s]\s*)?(DEBUG|INFO|SUCCESS|WARNING|ERROR)\b/);
  return {text,level:m?.[1]??'OTHER'};
 }).filter(r=>(level==='ALL'||r.level===level)&&r.text.toLowerCase().includes(q));
}
export function selectedLogs(ns,active,recent,key){
 if(!key)return {key,status:'select',lines:[]};
 const p=active.find(x=>processLogKey(x)===key);
 if(p){try{const lines=ns.getScriptLogs(p.pid);return {key,status:Array.isArray(lines)?'live':'unavailable',lines:Array.isArray(lines)?lines.slice(-200):[]};}catch{return {key,status:'unavailable',lines:[]};}}
 const ended=recent.find(x=>processLogKey(x)===key);
 return ended?{key,status:'recent',lines:Array.isArray(ended.logs)?ended.logs.slice(-200):[]}:{key,status:'expired',lines:[]};
}
