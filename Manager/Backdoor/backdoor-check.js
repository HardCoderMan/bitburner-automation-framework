import {createLogger} from '../../Core/Logger/logger.js';
export const TARGETS=['CSEC','avmnite-02h','I.I.I.I','run4theh111z'];
export function candidates(ns){return TARGETS.filter(h=>ns.serverExists(h)&&ns.hasRootAccess(h)&&!ns.getServer(h).backdoorInstalled&&ns.getHackingLevel()>=ns.getServerRequiredHackingLevel(h));}
export async function main(ns){const log=createLogger(ns,'BACKDOOR',{output:'terminal'});if(ns.args.some(a=>a!=='--check'))return log.warn('Read-only check');const hosts=candidates(ns);log.info(`${hosts.length} eligible faction servers: ${hosts.join(', ')||'none'}`);}
