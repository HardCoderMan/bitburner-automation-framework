import {createLogger} from '../../Core/Logger/logger.js';
import {bladeContext,recoverBlade} from './recovery-policy.js';
export async function main(ns){
 const log=createLogger(ns,'BLADEBURNER',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--recover'].includes(mode))return log.warn('Usage: baf bladeburner [--check|--recover]');
 try{const ctx=bladeContext(ns,log,mode);if(ctx)recoverBlade(ns,log,ctx,mode);}catch(e){log.warn(String(e));}
}
