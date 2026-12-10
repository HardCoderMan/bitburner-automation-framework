import {advancedEntry,ADVANCED_LIGHT_PATHS} from '../../Core/Resources/advanced-entrypoints.js';
import {placementAudit,remoteBrokerPath,placementPolicy} from '../../Core/Resources/module-placement.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {controlPlaneReserve} from '../../Core/Resources/command-reserve.js';
import {isCloudStarter,managedStarterControllers} from '../../Core/Resources/cloud-starter.js';
import {xpTargetReservation} from '../../Core/Resources/engine.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';
export function summarize(rows){
 const total=rows.reduce((a,r)=>({max:a.max+r.max,used:a.used+r.used,processes:a.processes+r.processes,batch:a.batch+r.batch}),{max:0,used:0,processes:0,batch:0});
 return {...total,utilization:total.max?100*total.used/total.max:0};
}

// Snapshot audit of cooperating BAF process protocols. Foreign scripts are
// reported separately; this does not claim control of arbitrary manual jobs.
export function inspectResourceOwnership(rows,cloudHosts,budget,reservation){
 const cloud=new Set(cloudHosts),issues=[],targets=new Map(),parents=new Map(),seen=new Set();
 let observed=0,planned=0,foreign=0;
 const managedStarter=managedStarterControllers(rows.find(r=>r.host==='home')?.processes??[]);
 const norm=name=>name.startsWith('/')?name.slice(1):name;
 const own=(host,p,domain)=>{
  const t=p.args[0];if(!targets.has(t))targets.set(t,new Set());
  targets.get(t).add(domain==='cloud'?'cloud:'+host:domain);
 };
 if(!reservation?.ok)issues.push('Invalid XP target reservation');
 for(const r of rows){
  if(![r.max,r.used].every(Number.isFinite)||r.max<0||r.used<0||r.used>r.max+0.001)issues.push('Invalid RAM: '+r.host);
  if(seen.has(r.host))issues.push('Duplicate host: '+r.host);seen.add(r.host);
  if(cloud.has(r.host))observed+=r.processes.length;
  for(const p of r.processes){
   const name=norm(p.filename),a=p.args??[];
   if(name==='Worker/Batch/batch-loop.js'&&cloud.has(r.host)&&a.length===3&&typeof a[0]==='string'&&a[1]===14&&Number.isSafeInteger(a[2])&&a[2]>=1&&a[2]<=128){
    const key=r.host+':'+p.pid;parents.set(key,{target:a[0],quota:a[2],children:0});own(r.host,p,'cloud');planned+=1+4*a[2];
   }
  }
 }
 for(const r of rows)for(const p of r.processes){
  const name=norm(p.filename),a=p.args??[],isCloud=cloud.has(r.host);
  if(name==='Worker/Batch/batch-loop.js'){
   if(!parents.has(r.host+':'+p.pid))issues.push('Unverified batch parent: '+r.host+' PID '+p.pid);
  }else if(name==='Worker/Batch/batch-worker.js'){
   const parent=typeof a[3]==='string'?parents.get(r.host+':'+a[3].split(':')[0]):null;
   if(!parent||a.length!==5||a[0]!==parent.target||!['hack','grow','weaken'].includes(a[1]))issues.push('Unverified batch child: '+r.host+' PID '+p.pid);
   else parent.children++;
  }else if(name==='Worker/Hacking/worker.js'){
   const valid=a.length===2&&typeof a[0]==='string'&&a[1]===(isCloud?14:7);
   if(valid){own(r.host,p,isCloud?'cloud':'scheduler');if(isCloud)planned++;}
   else if(isCloud&&managedStarter&&isCloudStarter(p)){own(r.host,p,'scheduler');planned++;}
   else if(a.length===2&&a[1]==='bootstrap'&&r.host==='home'){own(r.host,p,'bootstrap');}
   else issues.push('Unverified income worker: '+r.host+' PID '+p.pid);
  }else if(name==='Worker/XP/xp-worker.js'){
   if(a.length!==4||a[1]!=='XPBOOST-V3'||!reservation?.ok||a[0]!==reservation.target)issues.push('Unverified XP worker: '+r.host+' PID '+p.pid);
   else own(r.host,p,'xp');
   if(isCloud)planned++;
  }else{
   if(isCloud)planned++;
   if(!name.startsWith('Core/')&&!name.startsWith('Manager/')&&!name.startsWith('Worker/')&&!name.startsWith('Booster/')&&!name.startsWith('Analyzer/'))foreign++;
  }
 }
 for(const [key,p] of parents)if(p.children>4*p.quota)issues.push('Wave quota exceeded: '+key);
 for(const [t,domains] of targets)if(domains.size>1)issues.push('Target conflict: '+t+' ('+[...domains].sort().join(', ')+')');
 if(reservation?.ok&&reservation.target&&[...(targets.get(reservation.target)??[])].some(d=>d!=='xp'))issues.push('Reserved XP target used by income: '+reservation.target);
 if(!Number.isSafeInteger(budget)||budget<100||observed>budget||planned>budget)issues.push('Cloud process budget exceeded or invalid: '+observed+'/'+planned+'/'+budget);
 if([...cloud].some(h=>!seen.has(h)))issues.push('Incomplete cloud inventory');
 return {status:issues.length?'FAIL':'PASS',issues,observed,planned,foreign,hosts:seen.size,targets:targets.size};
}

export async function main(ns){
 const log=createLogger(ns,'PERFORMANCE',{output:'terminal'});
 if(ns.args.length)return log.warn('Usage: baf performance');
 const hosts=ns.cloud.getServerNames();
 const rows=hosts.map(host=>{const ps=ns.ps(host);return {host,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),processes:ps.length,batch:ps.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-worker.js').length,quota:ps.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-loop.js'&&Number.isSafeInteger(p.args[2])&&p.args[2]>0).reduce((n,p)=>n+p.args[2],0)};});
 const s=summarize(rows),budget=loadConfig(ns).batch.processBudget; const quota=rows.reduce((n,r)=>n+r.quota,0);
 log.info(`Cloud ${hosts.length} hosts; ${s.processes} processes; ${s.batch} batch workers; RAM ${s.utilization.toFixed(2)}%`);
 const cloudProcesses=hosts.flatMap(h=>ns.ps(h));const starterCount=cloudProcesses.filter(isCloudStarter).length,normalCount=cloudProcesses.filter(p=>p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&p.args?.length===2&&p.args[1]===14).length,parentCount=cloudProcesses.filter(p=>p.filename.replace(/^\//,'')==='Worker/Batch/batch-loop.js').length;
 const modeLine='Cloud mode: '+(ns.fileExists('Formulas.exe','home')?'Formulas available':'NORMAL fallback (Formulas.exe unavailable)')+' | starter '+starterCount+' | managed normal '+normalCount+' | batch parents '+parentCount;
 log.info(modeLine);
 log.info(`Configured cloud process budget ${budget}; observed ${s.processes}/${budget}; running parent wave slots ${quota}; external jobs counted at planning time`);
 for(const r of rows.sort((a,b)=>b.batch-a.batch||a.host.localeCompare(b.host)))log.info(`${r.host}: ${r.batch} batch workers / ${r.processes} processes; RAM ${r.max?(100*r.used/r.max).toFixed(2):'0'}%`);
 const planned=rows.reduce((n,r)=>n+(r.quota>0?1+4*r.quota:0),0);
 log.info(`Parent wave allocation ${planned}; unallocated slots vs configured ceiling ${Math.max(0,budget-planned)} (excludes other processes); free RAM ${ns.format.number(Math.max(0,s.max-s.used))} GB`);
 const saturated=rows.filter(r=>r.quota>0 && r.batch>=4*r.quota && r.max>0 && r.used/r.max<0.5);
 if(saturated.length)log.info(`${saturated.length} hosts at nominal wave-worker count with RAM below 50%; inspect timing and wave limits before increasing budget`);
 const discovered=new Set(['home',...hosts]),queue=['home'];
 for(let i=0;i<queue.length;i++)for(const h of ns.scan(queue[i]))if(!discovered.has(h)){discovered.add(h);queue.push(h);}
 const network=[...discovered].filter(h=>ns.hasRootAccess(h)).map(host=>({host,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),processes:ns.ps(host)}));
 const audit=inspectResourceOwnership(network,hosts,budget,xpTargetReservation(ns));
 const home=network.find(r=>r.host==='home'),reserve=controlPlaneReserve(ns,loadConfig(ns).resources.homeReserveGb);
 const quotePaths=[...new Set(MODULES.flatMap(m=>{const p=placementPolicy(m);return [m.script,p.broker,p.job].filter(Boolean);} ))];
 const quotes=Object.fromEntries([...new Set([...quotePaths,...ADVANCED_LIGHT_PATHS])].map(p=>[p,ns.fileExists(p,'home')?ns.getScriptRam(p,'home'):null]));
 const capacity=home?Math.max(0,home.max-home.used-reserve):null;
 const configuredAdvanced=loadConfig(ns).automation.advancedManagement;
 const selectedModules=MODULES.map(m=>({...m,script:configuredAdvanced?m.script:advancedEntry(m.script,m.args)}));
 const placement=placementAudit(selectedModules,quotes,network,hosts,capacity,{brokerBusy:home?.processes.some(p=>remoteBrokerPath(p.filename))===true});
 const entryLines=MODULES.filter(m=>advancedEntry(m.script,m.args)!==m.script).map(m=>{const light=advancedEntry(m.script,m.args),a=quotes[m.script],b=quotes[light];return 'ENTRY RAM | '+m.id+' | full '+(a??'unknown')+' GB | routine '+(b??'unknown')+' GB | saving '+(Number.isFinite(a)&&Number.isFinite(b)&&a>0&&b>0?(a-b).toFixed(2):'unknown')+' GB';});
 for(const line of entryLines)log.info(line);
 const placementLines=['MODULE PLACEMENT | free Home after control reserve '+(capacity===null?'unknown':capacity.toFixed(2)+' GB')+' (includes analyzer RAM)','MODULE | POLICY | PRIMARY GB | BROKER GB | CHILD GB | HOME SAVING GB | FREE REMOTE HOSTS | SNAPSHOT',...placement.map(r=>[r.id,r.mode,r.primaryRam??'—',r.brokerRam??'—',r.jobRam??'—',r.homeSavingGb??'—',r.freeRemoteHosts??'—',r.readiness].join(' | ')),'Placement is a read-only quote and inventory snapshot; no reclaim, profile, capability or live execution certification.'];
 for(const r of placement.filter(r=>r.broker&&r.id!=='contracts-remote'))log.info('PLACEMENT | '+r.id+' | '+r.readiness+' | primary '+(r.primaryRam??'unknown')+' GB; broker '+(r.brokerRam??'unknown')+' GB; child '+(r.jobRam??'unknown')+' GB; free hosts '+(r.freeRemoteHosts??'unknown'));
 log.info('Placement inventory: '+placement.length+' modules; unclassified '+placement.filter(r=>r.mode==='UNCLASSIFIED').length);
 const auditLine='RESOURCE OWNERSHIP | '+audit.status+' | '+audit.hosts+' rooted hosts | '+audit.targets+' targets | cloud observed/planned '+audit.observed+'/'+audit.planned+' | other scripts '+audit.foreign;
 (audit.status==='PASS'?log.success:log.warn)(auditLine);for(const issue of audit.issues)log.warn(issue);
 const report=[`PERFORMANCE | ${new Date().toISOString()}`,`Cloud hosts: ${hosts.length} | RAM ${s.utilization.toFixed(2)}% | cloud process budget ${budget} | observed ${s.processes} | parent wave slots ${quota}`, modeLine,'HOST | WORKERS | PROCESSES | USED GB | MAX GB | WAVE SLOTS',...rows.map(r=>`${r.host} | ${r.batch} | ${r.processes} | ${r.used} | ${r.max} | ${r.quota}`),`Parent wave allocation: ${planned} | free RAM GB: ${Math.max(0,s.max-s.used)} | other processes not included in parent allocation`, 'Snapshot only; preparation workers may be included. Low RAM utilization alone does not imply low throughput.',auditLine,...audit.issues,'Ownership is a sampled cooperating-script protocol check, not proof of global atomicity.',...placementLines,...entryLines];
 await ns.write('/BAF/performance-report.txt',report.join('\n'),'w');
 log.success('Read-only snapshot complete; no processes modified | /BAF/performance-report.txt');
}
