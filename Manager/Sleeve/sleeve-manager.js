import {createLogger} from '../../Core/Logger/logger.js';
export function recoveryPlan(sleeves){return sleeves.map((s,i)=>({i,task:s.shock>0?'shock':s.sync<100?'sync':null})).filter(x=>x.task);}
export async function main(ns){
 if(ns.ps(ns.getHostname()).some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return;
const log=createLogger(ns,'SLEEVE',{output:'terminal'});const mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--recover'].includes(mode))return log.warn('Usage: baf sleeve [--check|--recover]');try{const sleeves=Array.from({length:ns.sleeve.getNumSleeves()},(_,i)=>ns.sleeve.getSleeve(i));for(const [i,s] of sleeves.entries())log.info(`Sleeve ${i} · shock ${s.shock} · sync ${s.sync}`);if(mode==='--recover'){let n=0;for(const {i,task} of recoveryPlan(sleeves)){if(task==='shock'?ns.sleeve.setToShockRecovery(i):ns.sleeve.setToSynchronize(i))n++;}log.success(`${n} recovery tasks assigned`);}}catch(e){log.error(String(e));}}
