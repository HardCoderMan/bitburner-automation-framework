import {createLogger} from '../../Core/Logger/logger.js';
import {cacheFiles,collectLocal,explore} from '../../Worker/Darknet/explorer.js';
export {cacheFiles};
export async function main(ns){
 const log=createLogger(ns,'DARKNET',{output:'terminal'}),mode=ns.args[0]??'--check',depth=Number(ns.args[1]??2);
 if(!['--check','--collect','--explore'].includes(mode)||ns.args.length>(mode==='--explore'?2:1)||!Number.isSafeInteger(depth)||depth<0||depth>2)return log.warn('Usage: baf darknet [--check|--collect|--explore [depth 0-2]]; collect is local');
 try{if(!ns.fileExists('DarkscapeNavigator.exe','home'))return log.warn('LOCKED: obtain DarkscapeNavigator.exe');
 const host=ns.getHostname(),neighbors=ns.dnet.probe();log.info(`Adjacent Darknet hosts from ${host}: ${neighbors.join(', ')||'none'}`);
 for(const target of neighbors){try{const d=ns.dnet.getServerDetails(target);log.info(`${target}: ${d.isOnline===false?'offline':'discovered'}, depth ${d.depth??'unknown'}, model ${d.modelId??'unknown'}`);}catch(e){log.warn(`${target}: details unavailable`);}}
 if(mode==='--explore'){if(ns.ps(host).some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')==='Manager/Darknet/darknet-manager.js'))return log.warn('Exploration already running');await explore(ns,{depth},s=>log.info(s));return log.info('Bounded exploration complete; unsupported puzzles remain manual');}
 if(!ns.dnet.isDarknetServer(host))return log.info('Local collection requires a Darknet host; no caches opened');
 const files=cacheFiles(ns.ls(host));log.info(`${files.length} local caches`);if(mode==='--check')return;
 await collectLocal(ns,host,s=>log.info(s));
 }catch(e){log.warn(`Darknet API unavailable: ${String(e)}`);}
}
