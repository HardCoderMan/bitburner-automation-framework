// A deterministic allocation of the HWGW wave budget, not a reservation of RAM.
export function batchQuota(processBudget, hosts) {
    if (!Number.isSafeInteger(processBudget) || processBudget < 100 || !Number.isSafeInteger(hosts) || hosts < 1) throw Error('Invalid batch process budget');
    return Math.min(128, Math.max(1, Math.floor(processBudget / (4 * hosts))));
}
export function waveLimit(quota, window, capacity, required) {
    if (![quota,window,capacity,required].every(Number.isFinite) || required <= 0) return 0;
    return Math.max(0, Math.min(128, Math.floor(quota), Math.floor(window), Math.floor(capacity / required)));
}
