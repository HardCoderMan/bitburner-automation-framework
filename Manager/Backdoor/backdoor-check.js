import {createLogger} from '../../Core/Logger/logger.js';
export const TARGETS=['CSEC','avmnite-02h','I.I.I.I','run4theh111z'];
// Only progression-relevant normal servers, never the world daemon or
// player-owned hosts. Order faction unlocks before company discounts.
export const COMPANY_TARGETS=['fulcrumassets','ecorp','megacorp','kuai-gong','4sigma','nwo','blade','omnitek','b-and-a','clarkinc','fulcrumtech'];
export function candidates(ns){return [...TARGETS,...COMPANY_TARGETS].filter(h=>{
 if(!ns.serverExists(h)||!ns.hasRootAccess(h))return false;
 const s=ns.getServer(h);return s.purchasedByPlayer!==true&&s.backdoorInstalled===false&&ns.getHackingLevel()>=ns.getServerRequiredHackingLevel(h);
});}
export async function main(ns){const log=createLogger(ns,'BACKDOOR',{output:'terminal'});if(ns.args.some(a=>a!=='--check'))return log.warn('Read-only check');const hosts=candidates(ns);log.info(`${hosts.length} eligible progression servers: ${hosts.join(', ')||'none'}`);}
