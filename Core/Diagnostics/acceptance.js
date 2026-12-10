import {loadIncomeHistory} from '../UI/income-history.js';
import {telemetryAcceptance,TELEMETRY_SCRIPT} from '../Telemetry/policy.js';
import {acceptanceModules,acceptanceEpoch,sameAcceptanceEpoch,startupCapacity} from './acceptance-context.js';
import {MODULES} from '../Registry/modules.js';
import {RUNTIME_KEY,readRuntimeStatus} from '../Supervisor/runtime-recovery.js';
import {auditPaths} from './release-audit.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {ADMISSION_KEY,waitingRam} from '../Supervisor/admission-status.js';
import {inspectHealth} from './health.js';
import {inventory} from '../Supervisor/system.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
import {loadConfig} from '../Config/config.js';
import {readState,isLocked} from '../State/state.js';
import {fullSession} from '../Resources/engine.js';
import {createLogger} from '../Logger/logger.js';
import {contractCoverage as coverageFor} from '../../Manager/Contract/contract-solver.js';
import {VERSION} from '../Version/version.js';

const journalPath=/^\/?BAF\/update-journal-\d+-\d+\.txt$/;
const sourcePath=/^\/(Core|Manager|Booster|Worker|Analyzer)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.js$/;
// Validate metadata only; never print the backed-up source or change the journal.
export function inspectJournals(ns){
 const paths=ns.ls('home','update-journal-').filter(p=>p.replace(/^\//,'').startsWith('BAF/update-journal-'));
 let committed=0,restored=0;const issues=[];
 for(const path of paths){
  try{
   const j=JSON.parse(ns.read(path));
   if(!journalPath.test(path)||j?.schema!==1||!['pending','committed','restored'].includes(j.status)||!Array.isArray(j.entries)||!j.entries.length||j.entries.length>500)throw Error('invalid metadata');
   const seen=new Set();
   for(const e of j.entries){if(!e||typeof e.path!=='string'||!sourcePath.test(e.path)||seen.has(e.path)||!(e.before===null||typeof e.before==='string')||typeof e.after!=='string'||e.before===e.after)throw Error('invalid entry');seen.add(e.path);}
   if(j.status==='pending')issues.push(`${path}: unfinished operation`);else if(j.status==='committed')committed++;else restored++;
  }catch{issues.push(`${path}: invalid journal`);}
 }
 return {committed,restored,issues};
}
export function sampleAcceptanceRam(ns){
 const max=ns.getServerMaxRam('home'),used=ns.getServerUsedRam('home');
 return {max,free:used<0||used>max?NaN:max-used,supervisor:ns.getScriptRam('Core/Supervisor/supervisor.js','home')};
}
export function evaluateAcceptance({rows,configError,profile,health,journals,cloud,contractCoverage,ram,runtime=null}){
 const bad=rows.filter(r=>!r.present||!Number.isFinite(r.ram)||r.ram<=0);
 const ramValid=[ram.max,ram.free,ram.supervisor].every(Number.isFinite)&&ram.max>=0&&ram.free>=0&&ram.free<=ram.max&&ram.supervisor>=0;
 const cloudValid=cloud===null||[cloud.observed,cloud.budget].every(Number.isSafeInteger)&&cloud.observed>=0&&cloud.budget>0;
 const fmt=n=>Number.isFinite(n)?n.toFixed(2):'unknown';
 return [
  {id:'entry-points',status:bad.length?'FAIL':'PASS',detail:`${rows.length-bad.length}/${rows.length} valid`},
  {id:'configuration',status:configError?'FAIL':'PASS',detail:configError||'Configuration parsed; no settings changed'},
  {id:'profile',status:['invalid','unknown'].includes(profile.status)?'FAIL':profile.status==='active'?'PASS':'PENDING',detail:profile.status},
  {id:'process-health',status:health.conflict||health.duplicates.length||health.supervisors>1||runtime&&runtime.tick.status!=='ok'?'FAIL':health.healthy&&!health.paused?'PASS':health.paused||health.capacityLimited||health.supervisors===0?'PENDING':'FAIL',detail:`${health.supervisors} managed supervisor(s); ${health.legacy} legacy; missing ${health.missing.join(', ')||'none'}; duplicate ${health.duplicates.join(', ')||'none'}; paused ${health.paused}${runtime&&runtime.tick.status!=='ok'?'; admission '+runtime.tick.status: ''}`},
  {id:'update-journals',status:journals.issues.length?'FAIL':'PASS',detail:`${journals.committed} committed; ${journals.restored} restored${journals.issues.length?'; '+journals.issues.join('; '):''}`},
  {id:'cloud-budget',status:!cloudValid?'FAIL':cloud===null?'PENDING':cloud.observed>cloud.budget?'WARN':'PASS',detail:cloud===null?'Unavailable / config invalid':`${cloud.observed}/${cloud.budget} processes at sample time`},
  {id:'home-ram',status:!ramValid?'FAIL':ram.supervisor>0&&ram.max>=ram.supervisor?'PASS':'PENDING',detail:`${fmt(ram.free)} GB free / ${fmt(ram.max)} GB total; supervisor ${fmt(ram.supervisor)} GB; actual full startup not verified`},
  {id:'contract-coverage',status:contractCoverage===null?'PENDING':contractCoverage.missing.length?'FAIL':'PASS',detail:contractCoverage===null?'Type list unavailable; run contract-solver.js --check separately':`${contractCoverage.supported}/${contractCoverage.total} registered; missing ${contractCoverage.missing.join(', ')||'none'}`},
 ];
}
export async function main(ns){
 const log=createLogger(ns,'ACCEPTANCE',{output:'terminal'});
 if(ns.getHostname()!=='home'||ns.args.length)return log.warn('Usage: baf acceptance (home)');
 let config=null,configError=null;try{config=loadConfig(ns);}catch(e){configError=String(e);}
 const rows=auditPaths(ns),profile=readState(ns,'system-profile'),processes=inventory(ns),caps=collectCapabilities(ns);
 const waiting=waitingRam(readState(ns,ADMISSION_KEY),processes);
 const health=inspectHealth(processes,profile,caps,maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)),waiting);
 let cloud=null;try{if(config){const hosts=new Set(ns.cloud.getServerNames());cloud={observed:processes.filter(p=>hosts.has(p.host)).length,budget:config.batch.processBudget};}}catch{}
 const ram=sampleAcceptanceRam(ns),runtime=readRuntimeStatus(readState(ns,RUNTIME_KEY),processes);
 let contractCoverage=null;try{const types=ns.codingcontract.getContractTypes();if(Array.isArray(types)&&types.length&&types.every(t=>typeof t==='string')){const c=coverageFor([...new Set(types)]);contractCoverage={supported:c.supported.length,total:c.supported.length+c.unsupported.length,missing:c.unsupported};}}catch{}
 const checks=evaluateAcceptance({rows,configError,profile,health,journals:inspectJournals(ns),cloud,contractCoverage,ram,runtime});
 const counts=Object.fromEntries(['PASS','FAIL','WARN','PENDING'].map(k=>[k,checks.filter(c=>c.status===k).length]));
 for(const c of checks)(c.status==='PASS'?log.success:c.status==='FAIL'?log.error:log.warn)(`${c.id}: ${c.status} — ${c.detail}`);
 const epoch=acceptanceEpoch(caps);
 const extraPaths=['Core/Commands/commands.js','Core/Bootstrap/bootstrap.js','Core/Supervisor/supervisor.js','Manager/Hacking/scheduler.js','Manager/Root/root-manager.js','Core/Supervisor/system.js','Core/Diagnostics/health.js'];
 const startup=startupCapacity(auditPaths(ns,extraPaths),ram.max);
 const modules=acceptanceModules(MODULES,profile,caps,rows,processes,ram.free,waiting,config?.automation.advancedManagement===true);
 const sampledAt=Date.now();
 const telemetry=telemetryAcceptance(loadIncomeHistory(ns,sampledAt),processes.filter(p=>p.host==='home'),sampledAt,{max:ram.max,ram:rows.find(r=>r.path===TELEMETRY_SCRIPT)?.ram,waiting});
 (telemetry.status==='PASS'?log.info:telemetry.status==='FAIL'?log.error:log.warn)('Income telemetry: '+telemetry.status+' — '+telemetry.observation+(telemetry.reason?' · '+telemetry.reason:'')+' · '+telemetry.rows+' saved samples; separate diagnostic, not live chart acceptance');
 let finalEpoch=null;try{finalEpoch=ns.getResetInfo();}catch{}
 const coherent=sameAcceptanceEpoch(epoch,finalEpoch);
 const report={telemetry,version:VERSION,time:new Date().toISOString(),bitNode:caps.currentNode,epoch,coherent,checks,counts,capabilities:caps.flags,sourceFiles:caps.sourceFiles,ram,startup,profileStatus:profile.status,modules,liveAcceptance:'PENDING: fresh save, unlocked APIs, reset, rollback apply and sustained throughput require separate evidence'};
 if(!coherent)log.warn('Reset epoch changed or unknown; do not use this report as acceptance evidence');
 log.info('Bootstrap static RAM: '+(startup.bootstrap??'unknown')+' GB; estimated control minimum: '+(startup.controlMinimum??'unknown')+' GB; fresh startup not tested');
 for(const m of modules)log.info(m.id+' | '+m.readiness+' | '+(m.ram===null?'RAM unknown':m.ram.toFixed(2)+' GB')+' | live acceptance not tested');
 await ns.write('/BAF/acceptance-report.txt',JSON.stringify(report,null,2),'w');
 log.info(`Snapshot ${counts.PASS} PASS / ${counts.FAIL} FAIL / ${counts.WARN} WARN / ${counts.PENDING} PENDING; /BAF/acceptance-report.txt`);
 log.info('Read-only diagnostic (report file only); not release certification.');
}
