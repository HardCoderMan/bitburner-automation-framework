/** Read-only server metadata; absence is distinct from a negative result. */
export function backdoorStatus(ns, host, cloud = false) {
    if (host === 'home' || cloud) return 'N/A';
    try {
        const value = ns.getServer(host).backdoorInstalled;
        return value === true ? 'INSTALLED' : value === false ? 'MISSING' : 'UNKNOWN';
    } catch { return 'UNKNOWN'; }
}
