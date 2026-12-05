/** BAF State: home-only, single writer per key, reset-scoped JSON snapshots. */
export const STATE_VERSION = '1.0.0';
export const STATE_DIRECTORY = '/BAF/State/';
const scopes = ['augmentation', 'bitnode', 'persistent'];
const validEpoch = e => e && Number.isSafeInteger(e.currentNode) && e.currentNode > 0 && Number.isFinite(e.lastNodeReset) && e.lastNodeReset >= 0 && Number.isFinite(e.lastAugReset) && e.lastAugReset >= 0;
export function resetEpoch(ns) {
    const {currentNode,lastNodeReset,lastAugReset} = ns.getResetInfo();
    const epoch = {currentNode,lastNodeReset,lastAugReset};
    if (!validEpoch(epoch)) throw new Error('Unknown reset epoch');
    return epoch;
}
export function statePath(key) {
    if (typeof key !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(key) || key === 'config') throw new Error('Invalid or reserved state key');
    return `${STATE_DIRECTORY}${key}.txt`;
}
function home(ns) { if (ns.getHostname() !== 'home') throw new Error('State requires home'); }
function scopeCheck(scope) { if (!scopes.includes(scope)) throw new Error('Invalid state scope'); }
export function inspectSnapshot(raw, scope, epoch) {
    scopeCheck(scope);
    if (!validEpoch(epoch)) return {status:'unknown',data:null};
    let v;
    try { v = JSON.parse(raw); } catch { return {status:'invalid',data:null}; }
    if (!v || v.version !== STATE_VERSION || v.scope !== scope || !validEpoch(v.epoch) || !Object.prototype.hasOwnProperty.call(v,'data')) return {status:'invalid',data:null};
    const sameNode = v.epoch.currentNode === epoch.currentNode && v.epoch.lastNodeReset === epoch.lastNodeReset;
    if (v.epoch.lastNodeReset > epoch.lastNodeReset || v.epoch.lastAugReset > epoch.lastAugReset) return {status:'invalid',data:null};
    if (scope !== 'persistent' && (!sameNode || (scope === 'augmentation' && v.epoch.lastAugReset !== epoch.lastAugReset))) return {status:'stale',data:null};
    return {status:'active',data:v.data};
}
export function readState(ns,key,scope='augmentation') {
    home(ns); scopeCheck(scope); const path=statePath(key);
    let epoch; try { epoch=resetEpoch(ns); } catch { return {status:'unknown',data:null}; }
    if (!ns.fileExists(path,'home')) return {status:'missing',data:null};
    return inspectSnapshot(ns.read(path),scope,epoch);
}
export async function writeState(ns,key,data,scope='augmentation') {
    home(ns); scopeCheck(scope); const path=statePath(key);
    const epoch=resetEpoch(ns);
    const previous=readState(ns,key,scope);
    if (['invalid','unknown'].includes(previous.status)) throw new Error('Unsafe existing state; manual recovery required');
    if (data === undefined) throw new Error('Undefined state data');
    const raw=JSON.stringify({version:STATE_VERSION,scope,epoch,updatedAt:Date.now(),data});
    if (inspectSnapshot(raw,scope,epoch).status !== 'active') throw new Error('Invalid snapshot');
    await ns.write(path,raw,'w');
    if (ns.read(path)!==raw) throw new Error('State write verification failed');
    return readState(ns,key,scope);
}
/** Fail closed for corrupted or unreadable lock records. */
export function isLocked(ns,key) {
    const s=readState(ns,key,'augmentation');
    if (s.status==='active') return s.data?.locked !== false;
    return !['missing','stale'].includes(s.status);
}
export async function setLock(ns,key,locked,reason='') {
    if (typeof locked !== 'boolean') throw new Error('Invalid lock value');
    return writeState(ns,key,{locked,reason:String(reason)},'augmentation');
}
