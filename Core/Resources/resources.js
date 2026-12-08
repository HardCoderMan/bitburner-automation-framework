import { resolveConfig } from '../Config/config.js';
export const RESOURCES_VERSION = '1.0.0';
const nonnegative = (n, label) => { if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid ${label}`); return n; };
export function cashCapacity(cash, config = resolveConfig()) {
    nonnegative(cash, 'cash');
    const r = config.resources;
    const reserve = Math.min(cash, nonnegative(r.cashReserveCap,'cash reserve cap'), cash * nonnegative(r.cashReserveFraction,'cash reserve fraction'));
    return {cash, reserve, available: Math.max(0,cash-reserve)};
}
export function ramCapacity(max, used, host, config = resolveConfig()) {
    nonnegative(max,'max RAM'); nonnegative(used,'used RAM');
    const reserve = host === 'home' ? Math.min(max,nonnegative(config.resources.homeReserveGb,'home reserve')) : 0;
    return {max, used, reserve, available:Math.max(0,max-used-reserve)};
}
export function threadCapacity(available, scriptRam) {
    nonnegative(available,'available RAM');
    if (!Number.isFinite(scriptRam) || scriptRam <= 0) throw new Error('Invalid script RAM');
    return Math.floor(available/scriptRam);
}
export function readCapacity(ns, hosts, config = resolveConfig()) {
    if (ns.getHostname() !== 'home') throw new Error('Resource coordinator requires home');
    const ram = new Map();
    for (const host of new Set(hosts)) {
        if (!ns.serverExists(host) || !ns.hasRootAccess(host)) continue;
        ram.set(host,ramCapacity(ns.getServerMaxRam(host),ns.getServerUsedRam(host),host,config));
    }
    return {cash:cashCapacity(ns.getServerMoneyAvailable('home'),config),ram};
}

// Shared worker admission: use actual free RAM after any awaited copy.
export function workerThreads(max,used,scriptRam,reserve=0){
 if(![max,used,scriptRam,reserve].every(Number.isFinite)||max<0||used<0||scriptRam<=0||reserve<0)return 0;
 return Math.max(0,Math.floor((max-used-reserve)/scriptRam));
}
export function availableWorkerThreads(ns,host,scriptRam,reserve=0){
 return workerThreads(ns.getServerMaxRam(host),ns.getServerUsedRam(host),scriptRam,reserve);
}

// Reclaimable RAM must be backed by observed owned processes.
export function replacementCapacity(max,used,owned,reserve=0){
 if(![max,used,owned,reserve].every(Number.isFinite)||max<0||used<0||used>max+0.001||owned<0||owned>used+0.001||reserve<0)return null;
 return Math.max(0,max-Math.max(0,used-owned)-reserve);
}
