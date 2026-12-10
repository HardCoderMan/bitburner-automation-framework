import {sameManagerEntry} from './advanced-entrypoints.js';
import {advancedAccess} from '../Capabilities/advanced-access.js';
import {isLocked} from '../State/state.js';
/** All advanced mutations require home, confirmed access and no reset/booster lock. */
export function advancedReady(ns,key,log,mutating){
 if(ns.getHostname()!=='home'){log.warn('Run on home');return false;}
 const access=advancedAccess(ns,key);
 if(access!==true){log.warn(`${key}: ${access===false?'LOCKED':'UNKNOWN'}; see baf capabilities`);return false;}
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&sameManagerEntry(p.filename,ns.getScriptName()))){log.warn('Manager already running');return false;}
 if(mutating&&['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))){log.warn('Safety lock active');return false;}
 return true;
}
