import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {cacheFiles,collectLocal,explore} from '../../Worker/Darknet/explorer.js';
export {cacheFiles};
export function parseDarknetArgs(args){
 const [mode='--check',rawDepth=2,rawRounds=3]=args,depth=Number(rawDepth),rounds=Number(rawRounds);
 if(!['--check','--hints','--collect','--explore','--watch','--service'].includes(mode)||args.length>(mode==='--watch'?3:['--explore','--service'].includes(mode)?2:1)||!Number.isSafeInteger(depth)||depth<0||depth>4||!Number.isSafeInteger(rounds)||rounds<1||rounds>20)return null;
 return {mode,depth,rounds:mode==='--service'?Infinity:mode==='--watch'?rounds:1};
}
export function darknetRetryDelay(failures){return Math.min(300000,15000*2**Math.max(0,Math.min(5,failures)));}
export function nextDarknetRound(record){
 if(['missing','stale'].includes(record.status))return 0;
 if(record.status!=='active'||!Number.isSafeInteger(record.data?.nextRound)||record.data.nextRound<0||record.data.nextRound>1000)throw Error('Invalid Darknet rotation state');
 return record.data.nextRound;
}

const RETRY_MS=Object.freeze({'unsupported':300000,'auth-failed':120000,'auth-timeout':30000,'session-lost':15000,'copy-failed':30000,'launch-failed':30000,'disconnected':15000,'deferred':30000,'launched':0});
export function createVisitLedger(record,clock=Date.now){
 const rows=new Map(),now=clock();
 if(record.status==='active'){
  if(!Array.isArray(record.data)||record.data.length>256)throw Error('Invalid Darknet visit ledger');
  for(const r of record.data){
   if(typeof r?.host!=='string'||!r.host||r.host.length>128||!Object.hasOwn(RETRY_MS,r.result)||
      !Number.isSafeInteger(r.at)||r.at<0||r.at>now||rows.has(r.host))throw Error('Invalid Darknet visit entry');
   rows.set(r.host,{host:r.host,result:r.result,at:r.at});
  }
 }else if(!['missing','stale'].includes(record.status))throw Error('Unsafe Darknet visit ledger');
 return {
  eligible(host){const r=rows.get(host);return !r||clock()-r.at>=RETRY_MS[r.result];},
  note(host,result){
   if(typeof host!=='string'||!host||host.length>128||!Object.hasOwn(RETRY_MS,result))return;
   rows.delete(host);rows.set(host,{host,result,at:clock()});
   while(rows.size>256)rows.delete(rows.keys().next().value);
  },
  snapshot(){return [...rows.values()];}
 };
}
export async function watchDarknet(ns,{depth,rounds},report,permitted=()=>true,{reserveRound=null,visitLedger=null,saveVisits=null}={}){
 let failures=0,visitsPending=false,pendingChild=null;
 const paused=async()=>{report('Exploration paused by safety lock');if(rounds!==Infinity)return false;await ns.sleep(15000);return true;};
 for(let round=0;round<rounds;round++) {
  if(pendingChild!==null){
   let running=true;try{running=ns.isRunning(pendingChild);}catch{/* unknown is still unsafe */}
   if(running){report('Exploration deferred: previous worker exit unverified');if(rounds!==Infinity)return;await ns.sleep(15000);continue;}
   pendingChild=null;
  }
  if(!permitted()){if(!await paused())return;continue;}
  report(`Exploration pass ${round+1}/${rounds}`);
  try{
   // Retry the previous observation checkpoint before reserving another pass.
   if(visitsPending){await saveVisits();visitsPending=false;}
   if(!permitted()){if(!await paused())return;continue;}
   const rotation=reserveRound?await reserveRound():round%1001;
   if(!permitted()){if(!await paused())return;continue;}
   try{const result=await explore(ns,{depth,round:rotation},report,permitted,visitLedger??{});
    if(result?.status==='cleanup-unverified')pendingChild=result.childPid;
   }
   finally{if(saveVisits){visitsPending=true;await saveVisits();visitsPending=false;}}
   failures=0;
  }catch(e){failures=Math.min(5,failures+1);report(`Pass deferred: ${String(e)}`);}
  if(round+1<rounds)await ns.sleep(darknetRetryDelay(failures));
 }
}
export async function main(ns){
 const log=createLogger(ns,'DARKNET',{output:'terminal'}),options=parseDarknetArgs(ns.args);
 if(!options)return log.warn('Usage: baf darknet [--check|--hints|--collect|--explore [depth 0-4]|--watch [depth 0-4] [passes 1-20]|--service [depth 0-4]]');
 const {mode}=options;
 try{if(!ns.fileExists('DarkscapeNavigator.exe','home'))return log.warn('LOCKED: obtain DarkscapeNavigator.exe');
 const host=ns.getHostname(),neighbors=ns.dnet.probe();log.info(`Adjacent Darknet hosts from ${host}: ${neighbors.join(', ')||'none'}`);
 for(const target of neighbors){try{const d=ns.dnet.getServerDetails(target);log.info(`${target}: ${d.isOnline===false?'offline':'discovered'}, depth ${d.depth??'unknown'}, model ${d.modelId??'unknown'}`);if(mode==='--hints')log.info(`${target}: puzzle format ${d.passwordFormat??'unknown'}, length ${d.passwordLength??'unknown'}, hint ${String(d.passwordHint??'none').slice(0,300)}, data ${String(d.data??'none').slice(0,300)}`);}catch(e){log.warn(`${target}: details unavailable`);}}
 if(mode==='--hints')return;
 if(mode==='--explore'||mode==='--watch'||mode==='--service'){
  if(host!=='home')return log.warn('Start exploration on home');
  if(ns.ps(host).some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')==='Manager/Darknet/darknet-manager.js'))return log.warn('Exploration already running');
  const permitted=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!ns.ps('home').some(p=>/^(Tools\/(Updater|Installer|Rollback)\/|Core\/Supervisor\/system\.js$)/.test(p.filename.replace(/^\//,'')))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
  // Reserve the next rotation before exploration so interrupted passes advance fairly.
  const reserveRound=async()=>{const round=nextDarknetRound(readState(ns,'darknet-rotation'));await writeState(ns,'darknet-rotation',{nextRound:(round+1)%1001});return round;};
  const visitLedger=createVisitLedger(readState(ns,'darknet-visits'));
  const saveVisits=()=>writeState(ns,'darknet-visits',visitLedger.snapshot());
  await watchDarknet(ns,options,s=>log.info(s),permitted,{reserveRound,visitLedger,saveVisits});return log.info('Bounded exploration ended; unsupported puzzles remain manual');
 }
 if(!ns.dnet.isDarknetServer(host))return log.info('Local collection requires a Darknet host; no caches opened');
 const files=cacheFiles(ns.ls(host));log.info(`${files.length} local caches`);if(mode==='--check')return;
 await collectLocal(ns,host,s=>log.info(s));
 }catch(e){log.warn(`Darknet API unavailable: ${String(e)}`);}
}
