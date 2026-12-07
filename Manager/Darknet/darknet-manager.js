import {createLogger} from '../../Core/Logger/logger.js';
export function cacheFiles(files){return [...new Set(files.filter(f=>typeof f==='string'&&f.endsWith('.cache')))].sort();}
export async function main(ns){
 const log=createLogger(ns,'DARKNET',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--collect'].includes(mode))return log.warn('Usage: baf darknet [--check|--collect]; run locally on a Darknet server to collect');
 try{if(!ns.fileExists('DarkscapeNavigator.exe','home'))return log.warn('DarkscapeNavigator.exe required');
 const host=ns.getHostname(),neighbors=ns.dnet.probe();log.info(`Adjacent Darknet hosts from ${host}: ${neighbors.join(', ')||'none'}`);
 for(const target of neighbors){try{const d=ns.dnet.getServerDetails(target);log.info(`${target}: ${d.isOnline===false?'offline':'discovered'}, depth ${ns.dnet.getDepth(target)}`);}catch(e){log.warn(`${target}: details unavailable`);}}
 if(!ns.dnet.isDarknetServer(host))return log.info('Local collection requires a Darknet host; no caches opened');
 const files=cacheFiles(ns.ls(host));log.info(`${files.length} local caches`);if(mode==='--check')return;
 for(const file of files){try{await ns.dnet.openCache(file);log.info(`Cache request completed: ${file}`);}catch(e){log.warn(`${file}: ${String(e)}`);}}
 }catch(e){log.warn(`Darknet API unavailable: ${String(e)}`);}
}
