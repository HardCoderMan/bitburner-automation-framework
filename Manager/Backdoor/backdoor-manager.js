import {createLogger} from '../../Core/Logger/logger.js';
import {isLocked} from '../../Core/State/state.js';
const TARGETS=['CSEC','avmnite-02h','I.I.I.I','run4theh111z'];
export function pathTo(ns,from,to){const q=[[from]],seen=new Set([from]);for(let i=0;i<q.length;i++){const p=q[i],h=p.at(-1);if(h===to)return p;for(const n of ns.scan(h))if(!seen.has(n)){seen.add(n);q.push([...p,n]);}}return null;}
export async function main(ns){const log=createLogger(ns,'BACKDOOR',{output:'terminal'});const apply=ns.args.includes('--apply');if(ns.getHostname()!=='home'||ns.args.length>1||ns.args.some(a=>!['--check','--apply'].includes(a)))return log.warn('Usage: baf backdoor [--check|--apply]');
 try{const candidates=TARGETS.filter(h=>ns.serverExists(h)&&ns.hasRootAccess(h)&&!ns.getServer(h).backdoorInstalled&&ns.getHackingLevel()>=ns.getServerRequiredHackingLevel(h));log.info(`${candidates.length} eligible faction servers: ${candidates.join(', ')||'none'}`);if(!apply)return;
 const r=ns.getResetInfo();if(r.currentNode!==4&&!(r.ownedSF.get(4)>0))return log.warn('Singularity locked');if(['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return log.warn('Safety lock active');if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return log.warn('Already running');
 const origin=ns.singularity.getCurrentServer();const travel=to=>{const p=pathTo(ns,ns.singularity.getCurrentServer(),to);if(!p)throw Error('No route');for(const h of p.slice(1))if(!ns.singularity.connect(h))throw Error(`Cannot connect ${h}`);};
 try{for(const h of candidates){travel(h);log.info(`Installing backdoor: ${h}`);await ns.singularity.installBackdoor();if(ns.getServer(h).backdoorInstalled)log.success(h);else log.warn(`Not installed: ${h}`);}}finally{travel(origin);}
 }catch(e){log.error(String(e));}}
