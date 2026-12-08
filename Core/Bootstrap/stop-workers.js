import {ownsBootstrap,bootstrapConflict} from './bootstrap.js';
import {discover} from '../../Manager/Root/root-manager.js';
import {fullSession} from '../Resources/engine.js';
import {isLocked} from '../State/state.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length)return;
 const all=discover(ns).filter(h=>ns.hasRootAccess(h)).flatMap(h=>ns.ps(h));
 if(bootstrapConflict(all,ns.pid)||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return ns.tprint('Bootstrap stop blocked by conflict or lock');
 for(const p of all.filter(ownsBootstrap))if(!ns.kill(p.pid))return ns.tprint('Bootstrap stop failed: '+p.pid);
 ns.tprint('Bootstrap workers stopped');
}
