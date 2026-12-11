import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {cacheFiles,collectLocal,explore,createVisitLedger,graphFile,graphSeed,createGameNoteBank} from '../../Worker/Darknet/explorer.js';
export {cacheFiles,createVisitLedger};
export function parseDarknetArgs(args){
 const [mode='--check',rawDepth=2,rawRounds=3]=args,depth=Number(rawDepth),rounds=Number(rawRounds);
 if(!['--check','--hints','--collect','--explore','--watch','--service'].includes(mode)||args.length>(mode==='--watch'?3:['--explore','--service'].includes(mode)?2:1)||!Number.isSafeInteger(depth)||depth<0||depth>4||!Number.isSafeInteger(rounds)||rounds<1||rounds>20)return null;
 return {mode,depth,rounds:mode==='--service'?Infinity:mode==='--watch'?rounds:1};
}
// Read-only diagnostics are not exploration owners. Unknown or mutating
// invocations still conflict, including manual collection.
export function darknetOwners(processes){
 return processes.filter(p=>{
  if(String(p.filename).replace(/^\//,'')!=='Manager/Darknet/darknet-manager.js')return false;
  const parsed=Array.isArray(p.args)?parseDarknetArgs(p.args):null;
  return !parsed||!['--check','--hints'].includes(parsed.mode);
 });
}
export function darknetRetryDelay(failures){return Math.min(300000,15000*2**Math.max(0,Math.min(5,failures)));}
export function nextDarknetRound(record){
 if(['missing','stale'].includes(record.status))return 0;
 if(record.status!=='active'||!Number.isSafeInteger(record.data?.nextRound)||record.data.nextRound<0||record.data.nextRound>1000)throw Error('Invalid Darknet rotation state');
 return record.data.nextRound;
}

export const DARKNET_PASS_KEY='darknet-pass';
export const DARKNET_PASS_MS=180000;
export const DARKNET_GRAPH_KEY='darknet-graph-summary';
export const DARKNET_NOTE_KEY='darknet-game-notes';
export function graphSummary(record,now=Date.now()){
 if(['missing','stale'].includes(record.status))return {status:record.status};
 const d=record.data;
 if(record.status!=='active'||!d||!Number.isSafeInteger(d.at)||d.at<0||d.at>now||!Number.isSafeInteger(d.hosts)||d.hosts<1||d.hosts>256||!Number.isSafeInteger(d.round)||d.round<0||d.round>1000||!['complete','incomplete'].includes(d.status))return {status:'unknown'};
 return {status:d.status,at:d.at,hosts:d.hosts,round:d.round};
}
// A reset-scoped write-ahead pass barrier prevents immediate replay after a
// killed manager. A pending direct child is identified by the exact launch
// arguments, not merely its filename. Unknown inventory is not proof of exit.
export function darknetPassReadiness(record,now,processes){
 if(['missing','stale'].includes(record.status))return {status:'ready'};
 const d=record.data;
 if(record.status!=='active'||!d||!Number.isSafeInteger(d.started)||d.started<0||!Number.isSafeInteger(d.deadline)||d.deadline!==d.started+DARKNET_PASS_MS||!Number.isSafeInteger(d.owner)||d.owner<1||!['pending','complete'].includes(d.status)||!Number.isSafeInteger(now)||now<d.started)return {status:'unknown'};
 if(d.child!==null){
  const c=d.child;
  if(!c||typeof c.host!=='string'||!c.host||c.host.length>128||!Array.isArray(c.args)||![5,8].includes(c.args.length)||!Number.isSafeInteger(c.args[0])||c.args[0]<0||c.args[0]>3||c.args[1]!==JSON.stringify(['home'])||c.args[2]!==d.deadline||!Number.isSafeInteger(c.args[3])||c.args[3]<0||c.args[3]>1000||c.args[4]!==d.owner||(c.args.length===8&&(c.args[5]!==d.owner||!graphFile(c.args[6])||!graphSeed(c.args[7])?.hosts.includes(c.host)))||d.status==='complete')return {status:'unknown'};
  if(now<d.deadline)return {status:'waiting',until:d.deadline};
  try{
   const rows=processes(c.host);
   if(!Array.isArray(rows))return {status:'unknown'};
   if(rows.some(p=>String(p.filename).replace(/^\//,'')==='Worker/Darknet/explorer.js'&&JSON.stringify(p.args)===JSON.stringify(c.args)))return {status:'waiting-child'};
  }catch{return {status:'unknown'};}
 }
 return d.status==='complete'||now>=d.deadline?{status:'ready'}:{status:'waiting',until:d.deadline};
}
export async function watchDarknet(ns,{depth,rounds},report,permitted=()=>true,{reserveRound=null,visitLedger=null,saveVisits=null,passJournal=null,graphCoordination=false,saveGraph=null,loadClues=null,saveClues=null}={}){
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
   if(passJournal){const ready=passJournal.readiness();if(ready.status!=='ready'){report('Previous exploration pass '+ready.status+'; no replay');if(rounds!==Infinity)return;await ns.sleep(15000);continue;}}
   const rotation=reserveRound?await reserveRound():round%1001;
   if(!permitted()){if(!await paused())return;continue;}
   const pass=passJournal?await passJournal.begin():null;
   const observe=pass?{eligible:h=>visitLedger?.eligible(h)??true,note:(h,r)=>visitLedger?.note(h,r),beforeLaunch:(host,args)=>passJournal.stage(pass,host,args),afterExit:()=>passJournal.clearChild(pass)}:visitLedger??{};
   const graph=graphCoordination?new Set(['home']):null;
   const clueBank=graph&&loadClues?loadClues():null;
   try{const result=await explore(ns,{depth,round:rotation,...(pass?{deadline:pass.deadline}:{}) ,graph,clueBank},report,permitted,observe);
    if(result?.status==='cleanup-unverified')pendingChild=result.childPid;
    else if(pass&&!pass.child){if(result?.status==='graph-unverified')report('Graph result unavailable; remaining pass deferred');await passJournal.complete(pass);}
    if(clueBank&&saveClues&&!result&&permitted()&&(!pass||Date.now()<pass.deadline))await saveClues(clueBank.snapshot());
    if(graph&&saveGraph){const status=!result&&permitted()&&(!pass||Date.now()<pass.deadline)?'complete':'incomplete';await saveGraph({at:Date.now(),hosts:graph.size,round:rotation,status});report('Bounded graph '+status+' | '+graph.size+' observed hosts including home');}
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
 if(mode==='--check'&&host==='home'){
  const pass=readState(ns,DARKNET_PASS_KEY),ready=darknetPassReadiness(pass,Date.now(),h=>ns.ps(h));
  log.info('Exploration checkpoint: '+pass.status+' | readiness '+ready.status);
  const summary=graphSummary(readState(ns,DARKNET_GRAPH_KEY));
  log.info('Last bounded graph: '+summary.status+(summary.hosts===undefined?'':' | '+summary.hosts+' observed hosts including home | rotation '+summary.round+' | age '+Math.floor((Date.now()-summary.at)/1000)+'s'));
  try{const visits=createVisitLedger(readState(ns,'darknet-visits')).snapshot();const counts=new Map();for(const row of visits)counts.set(row.result,(counts.get(row.result)??0)+1);log.info('Home visit ledger: '+visits.length+' entries'+(counts.size?' | '+[...counts].sort().map(([k,n])=>k+' '+n).join(', '):''));}catch{log.warn('Home visit ledger unavailable');}
  try{const notes=createGameNoteBank(readState(ns,DARKNET_NOTE_KEY)).snapshot();log.info('Shared game notes: '+notes.length+' active named entries');}catch{log.warn('Shared game note bank unavailable');}
  return log.info('Read-only; no caches opened or authentication attempted');
 }
 if(mode==='--explore'||mode==='--watch'||mode==='--service'){
  if(host!=='home')return log.warn('Start exploration on home');
  if(darknetOwners(ns.ps(host)).some(p=>p.pid!==ns.pid))return log.warn('Exploration already running');
  const permitted=()=>{const owners=darknetOwners(ns.ps('home'));return owners.length===1&&owners[0].pid===ns.pid&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!ns.ps('home').some(p=>/^(Tools\/(Updater|Installer|Rollback)\/|Core\/Supervisor\/system\.js$)/.test(p.filename.replace(/^\//,'')))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));};
  // Reserve the next rotation before exploration so interrupted passes advance fairly.
  const reserveRound=async()=>{const round=nextDarknetRound(readState(ns,'darknet-rotation'));await writeState(ns,'darknet-rotation',{nextRound:(round+1)%1001});return round;};
  const visitLedger=createVisitLedger(readState(ns,'darknet-visits'));
  const saveVisits=()=>writeState(ns,'darknet-visits',visitLedger.snapshot());
  const savePass=async pass=>{const r=await writeState(ns,DARKNET_PASS_KEY,pass);if(r.status!=='active'||JSON.stringify(r.data)!==JSON.stringify(pass))throw Error('Darknet pass checkpoint unverified');};
  const passJournal={
   readiness:()=>darknetPassReadiness(readState(ns,DARKNET_PASS_KEY),Date.now(),h=>ns.ps(h)),
   async begin(){if(this.readiness().status!=='ready'||!permitted())throw Error('Previous Darknet pass not cleared');const started=Date.now(),pass={started,deadline:started+DARKNET_PASS_MS,owner:ns.pid,status:'pending',child:null};await savePass(pass);return pass;},
   async stage(pass,host,args){if(pass.child||!permitted())throw Error('Darknet child already pending or safety lock');pass.child={host,args};await savePass(pass);},
   async clearChild(pass){pass.child=null;await savePass(pass);},
   async complete(pass){if(pass.child)throw Error('Darknet child not verified');pass.status='complete';await savePass(pass);}
  };
  await watchDarknet(ns,options,s=>log.info(s),permitted,{reserveRound,visitLedger,saveVisits,passJournal,graphCoordination:true,saveGraph:d=>writeState(ns,DARKNET_GRAPH_KEY,d),loadClues:()=>createGameNoteBank(readState(ns,DARKNET_NOTE_KEY)),saveClues:d=>writeState(ns,DARKNET_NOTE_KEY,d)});return log.info('Bounded exploration ended; see per-host results and deferred models');
 }
 if(!ns.dnet.isDarknetServer(host))return log.info('Local collection requires a Darknet host; no caches opened');
 const files=cacheFiles(ns.ls(host));log.info(`${files.length} local caches`);if(mode==='--check')return;
 await collectLocal(ns,host,s=>log.info(s));
 }catch(e){log.warn(`Darknet API unavailable: ${String(e)}`);}
}
