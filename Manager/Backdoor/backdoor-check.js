import {createLogger} from '../../Core/Logger/logger.js';
export const TARGETS=['CSEC','avmnite-02h','I.I.I.I','run4theh111z'];
// Retain exported progression catalogs for callers; eligibility is now
// ordinary network inventory, not a hardcoded progression allowlist.
export const COMPANY_TARGETS=['fulcrumassets','ecorp','megacorp','kuai-gong','4sigma','nwo','blade','omnitek','b-and-a','clarkinc','fulcrumtech'];
export function backdoorEligible(ns,h){
 if(typeof h!=='string'||!h||['home','w0r1d_d43m0n','darkweb'].includes(h))return false;
 try{
  if(!ns.serverExists(h)||!ns.hasRootAccess(h))return false;
  const s=ns.getServer(h),level=ns.getHackingLevel(),required=ns.getServerRequiredHackingLevel(h);
  return s.purchasedByPlayer===false&&s.backdoorInstalled===false&&Number.isFinite(level)&&Number.isFinite(required)&&required>=0&&level>=required;
 }catch{return false;}
}
export function candidates(ns){
 const queue=['home'],seen=new Set(queue);
 for(let i=0;i<queue.length;i++){
  for(const h of ns.scan(queue[i]))if(typeof h==='string'&&!seen.has(h)){seen.add(h);queue.push(h);}
 }
 return queue.filter(h=>backdoorEligible(ns,h));
}
export async function main(ns){const log=createLogger(ns,'BACKDOOR',{output:'terminal'});if(ns.args.some(a=>a!=='--check'))return log.warn('Read-only check');const hosts=candidates(ns);log.info(`${hosts.length} eligible normal servers: ${hosts.join(', ')||'none'}`);}
