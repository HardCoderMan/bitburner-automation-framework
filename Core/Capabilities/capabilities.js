import { createLogger } from '../Logger/logger.js';
export const CAPABILITIES_VERSION = '1.0.0';
// null means unknown, not denied. Never probe by performing a mutation.
export function safeRead(fn) { try { return fn() ?? null; } catch { return null; } }
export function deriveCapabilities(input = {}) {
    const node = input.currentNode ?? null;
    const sf = input.sourceFiles ?? null;
    const unlock = (...ids) => ids.includes(node) || ids.some(i => (sf?.[i] ?? 0) > 0) ? true : node === null || sf === null ? null : false;
    return { singularity: unlock(4), gang: unlock(2), corporation: unlock(3),
        bladeburner: unlock(6, 7), sleeve: unlock(10), stanek: unlock(13),
        formulas: input.formulas ?? null, autoLink: input.autoLink ?? null,
        tor: input.tor ?? null, tix: input.tix ?? null, fourS: input.fourS ?? null,
        cloud: input.cloud ?? null, darknet: input.darknet ?? null,
        ipvgo: input.ipvgo ?? null, hacknet: input.hacknet ?? null };
}
export function collectCapabilities(ns) {
    const reset = safeRead(() => ns.getResetInfo());
    const sourceFiles = safeRead(() => Object.fromEntries(reset.ownedSF));
    const program = name => safeRead(() => ns.fileExists(name, 'home'));
    const input = { currentNode: reset?.currentNode ?? null, sourceFiles,
        formulas: program('Formulas.exe'), autoLink: program('AutoLink.exe'),
        tor: safeRead(() => ns.hasTorRouter()),
        tix: safeRead(() => ns.stock.hasTixApiAccess()),
        fourS: safeRead(() => ns.stock.has4SDataTixApi()),
        cloud: safeRead(() => Array.isArray(ns.cloud.getServerNames())),
        hacknet: safeRead(() => Number.isFinite(ns.hacknet.numNodes())) };
    return { version: CAPABILITIES_VERSION, sampledAt: Date.now(), currentNode: input.currentNode,
        sourceFiles, lastAugReset: reset?.lastAugReset ?? null, lastNodeReset: reset?.lastNodeReset ?? null,
        flags: deriveCapabilities(input) };
}
export function checkRequirements(snapshot, requirements = []) {
    const missing = [], unknown = [];
    for (const key of requirements) {
        const value = snapshot?.flags?.[key];
        if (value === false) missing.push(key); else if (value !== true) unknown.push(key);
    }
    return { ready: !missing.length && !unknown.length, missing, unknown };
}
export async function main(ns) {
    const log = createLogger(ns, 'CAPABILITIES', { output: 'terminal' });
    const data = collectCapabilities(ns);
    log.info(`BitNode ${data.currentNode ?? '?'} | read-only capability report`);
    for (const [key, value] of Object.entries(data.flags)) {
        if (value === true) log.success(`${key}: AVAILABLE / ELIGIBLE`);
        else log.info(`${key}: ${value === false ? 'LOCKED / UNAVAILABLE' : 'UNKNOWN'}`);
    }
}
