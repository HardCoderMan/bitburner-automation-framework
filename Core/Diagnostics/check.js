import {VERSION} from '../Version/version.js';
import {createLogger} from '../Logger/logger.js';
const norm=s=>String(s).replace(/^\//,'');
export const CHECK_STEPS=Object.freeze([
 Object.freeze({id:'status',path:'Core/Supervisor/system.js',args:Object.freeze(['status'])}),
 Object.freeze({id:'health',path:'Core/Diagnostics/health.js',args:Object.freeze([])}),
 Object.freeze({id:'performance',path:'Analyzer/Performance/performance-analyzer.js',args:Object.freeze([])})
]);
const packageActive=ps=>ps.some(p=>/^Tools\/(Installer|Updater|Rollback)\//.test(norm(p.filename))||
 (norm(p.filename)==='Core/Supervisor/system.js'&&p.args?.[0]!=='status'));
const available=ns=>ns.getServerMaxRam('home')-ns.getServerUsedRam('home');
// Read-only orchestration: never kill another diagnostic, never stop income
// workers, and do not equate process exit with a passed diagnostic.
export async function runChecks(ns,{report=()=>{},clock=Date.now,waitMs=15000,timeoutMs=30000,steps=CHECK_STEPS}={}){
 const results=[];
 for(const step of steps){
  if(packageActive(ns.ps('home')))return {results,interrupted:'maintenance'};
  if(!ns.fileExists(step.path,'home')){results.push({id:step.id,status:'missing'});continue;}
  const ram=ns.getScriptRam(step.path,'home');
  if(!Number.isFinite(ram)||ram<=0){results.push({id:step.id,status:'invalid-ram'});continue;}
  const end=clock()+waitMs;
  while(Number.isFinite(available(ns))&&available(ns)<ram&&clock()<end){
   if(packageActive(ns.ps('home')))return {results,interrupted:'maintenance'};
   await ns.sleep(Math.min(250,end-clock()));
  }
  if(packageActive(ns.ps('home')))return {results,interrupted:'maintenance'};
  if(!Number.isFinite(available(ns))||available(ns)<ram){results.push({id:step.id,status:'insufficient-ram'});report(step.id+': skipped; needs '+ram.toFixed(2)+' GB free');continue;}
  if(ns.ps('home').some(p=>norm(p.filename)===step.path)){results.push({id:step.id,status:'already-running'});return {results,interrupted:'another diagnostic already running'};}
  report(step.id+': starting');
  const pid=ns.exec(step.path,'home',1,...step.args);
  if(!pid){results.push({id:step.id,status:'launch-failed'});continue;}
  const deadline=clock()+timeoutMs;
  while(ns.isRunning(pid)&&clock()<deadline){
   if(packageActive(ns.ps('home')))return {results:[...results,{id:step.id,status:'interrupted',pid}],interrupted:'maintenance'};
   await ns.sleep(Math.min(250,deadline-clock()));
  }
  if(ns.isRunning(pid))return {results:[...results,{id:step.id,status:'timeout',pid}],interrupted:'diagnostic still running; not killed'};
  results.push({id:step.id,status:'exited',pid});
 }
 return {results,interrupted:null};
}
export async function main(ns){
 const log=createLogger(ns,'CHECK',{output:'terminal'});
 if(ns.getHostname()!=='home'||ns.args.length)return log.warn('Usage: baf check (home)');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&norm(p.filename)==='Core/Diagnostics/check.js'))return log.warn('Check already running');
 log.info('BAF '+VERSION+' | sequential read-only diagnostics');
 const r=await runChecks(ns,{report:log.info});
 for(const x of r.results.filter(x=>x.status!=='exited'))log.warn(x.id+': '+x.status);
 if(r.interrupted)log.warn('Check interrupted: '+r.interrupted);
 log.info('Home RAM '+ns.getServerUsedRam('home').toFixed(2)+' / '+ns.getServerMaxRam('home').toFixed(2)+' GB (includes check runner)');
 for(const p of ns.ps('home').filter(p=>p.pid!==ns.pid))log.info('PID '+p.pid+' | '+p.filename+' | '+JSON.stringify(p.args));
 log.info('Diagnostics exited: '+r.results.filter(x=>x.status==='exited').length+'/'+CHECK_STEPS.length+'; read their own verdicts above. No system changes.');
}
