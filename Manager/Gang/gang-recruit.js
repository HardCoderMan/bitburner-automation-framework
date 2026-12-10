import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {recruitGang} from './recruit-policy.js';
export async function main(ns){
 const log=createLogger(ns,'GANG',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--recruit'].includes(mode))return log.warn('Usage: baf gang [--check|--recruit]');
 try{
  if(!advancedReady(ns,'gang',log,mode!=='--check'))return;
  const api=ns.gang,permitted=()=>advancedReady(ns,'gang',log,true)&&!maintenanceActive(ns.ps('home'));
  if(!api.inGang())return log.warn('Gang membership required');
  const g=api.getGangInformation(),members=api.getMemberNames();
  log.info(`${g.faction} · ${members.length} members · wanted ${g.wantedLevel} · territory ${(g.territory*100).toFixed(1)}%`);
  if(mode==='--recruit'&&permitted())recruitGang(api,log,permitted);
 }catch(e){log.warn(String(e));}
}
