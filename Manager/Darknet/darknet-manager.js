import {createLogger} from '../../Core/Logger/logger.js';
import {isLocked} from '../../Core/State/state.js';
import {cacheFiles,collectLocal,explore} from '../../Worker/Darknet/explorer.js';
export {cacheFiles};
export function parseDarknetArgs(args){
 const [mode='--check',rawDepth=2,rawRounds=3]=args,depth=Number(rawDepth),rounds=Number(rawRounds);
 if(!['--check','--hints','--collect','--explore','--watch','--service'].includes(mode)||args.length>(mode==='--watch'?3:['--explore','--service'].includes(mode)?2:1)||!Number.isSafeInteger(depth)||depth<0||depth>4||!Number.isSafeInteger(rounds)||rounds<1||rounds>20)return null;
 return {mode,depth,rounds:mode==='--service'?Infinity:mode==='--watch'?rounds:1};
}
export function darknetRetryDelay(failures){return Math.min(300000,15000*2**Math.max(0,Math.min(5,failures)));}
export async function watchDarknet(ns,{depth,rounds},report,permitted=()=>true){
 let failures=0;
 for(let round=0;round<rounds;round++) {
  if(!permitted()){report('Exploration paused by safety lock');if(rounds!==Infinity)return;await ns.sleep(15000);continue;}
  report(`Exploration pass ${round+1}/${rounds}`);
  try{await explore(ns,{depth,round:round%1001},report,permitted);failures=0;}catch(e){failures=Math.min(5,failures+1);report(`Pass deferred: ${String(e)}`);}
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
  const permitted=()=>!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
  await watchDarknet(ns,options,s=>log.info(s),permitted);return log.info('Bounded exploration ended; unsupported puzzles remain manual');
 }
 if(!ns.dnet.isDarknetServer(host))return log.info('Local collection requires a Darknet host; no caches opened');
 const files=cacheFiles(ns.ls(host));log.info(`${files.length} local caches`);if(mode==='--check')return;
 await collectLocal(ns,host,s=>log.info(s));
 }catch(e){log.warn(`Darknet API unavailable: ${String(e)}`);}
}
