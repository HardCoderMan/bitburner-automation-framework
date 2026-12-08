import {capabilityInfo} from '../UI/control.js';
import { colorize } from '../Logger/colors.js';
export const CAPABILITIES_VERSION = '1.2.0';
// null means unknown, not denied. Never probe by performing a mutation.
export function safeRead(fn) { try { return fn() ?? null; } catch { return null; } }
export function deriveCapabilities(input = {}) {
    const node = input.currentNode ?? null;
    const sf = input.sourceFiles ?? null;
    const unlock = (...ids) => ids.includes(node) || ids.some(i => (sf?.[i] ?? 0) > 0) ? true : node === null || sf === null ? null : false;
    return { singularity: unlock(4), gang: unlock(2), corporation: unlock(3),
        bladeburner: node === 6 ? true : unlock(7), sleeve: unlock(10), stanek: unlock(13),
        formulas: input.formulas ?? null, autoLink: input.autoLink ?? null,
        tor: input.tor ?? null, tix: input.tix ?? null, fourS: input.fourS ?? null,
        cloud: input.cloud ?? null, darknet: input.darknet ?? null,
        ipvgo: input.ipvgo ?? null, hacknet: input.hacknet ?? null };
}
// Automatic module admission does not need the manual IPvGO probe.
export function collectAutomationCapabilities(ns) {
    const reset = safeRead(() => ns.getResetInfo());
    const sourceFiles = safeRead(() => Object.fromEntries(reset.ownedSF));
    const program = name => safeRead(() => ns.fileExists(name, 'home'));
    const input = { currentNode: reset?.currentNode ?? null, sourceFiles,
        formulas: program('Formulas.exe'), autoLink: program('AutoLink.exe'),
        tor: safeRead(() => ns.hasTorRouter()),
        tix: safeRead(() => ns.stock.hasTixApiAccess()),
        fourS: safeRead(() => ns.stock.has4SDataTixApi()),
        cloud: safeRead(() => Array.isArray(ns.cloud.getServerNames())),
        darknet: program('DarkscapeNavigator.exe') === false ? false : safeRead(() => typeof ns.dnet.isDarknetServer('darkweb') === 'boolean'),
        ipvgo: null,
        hacknet: safeRead(() => Number.isFinite(ns.hacknet.numNodes())) };
    return { version: CAPABILITIES_VERSION, sampledAt: Date.now(), currentNode: input.currentNode,
        sourceFiles, lastAugReset: reset?.lastAugReset ?? null, lastNodeReset: reset?.lastNodeReset ?? null,
        flags: deriveCapabilities(input) };
}
export function collectCapabilities(ns) {
    const snapshot=collectAutomationCapabilities(ns);
    return {...snapshot,flags:{...snapshot.flags,ipvgo:safeRead(()=>Array.isArray(ns.go.getBoardState()))}};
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
    const started = Date.now();
    const data = collectCapabilities(ns);
    ns.tprint(colorize(`Player capabilities — BitNode ${data.currentNode ?? '?'}`, 'mutedCyan'));
    for (const [label, value, icon, color] of [['AVAILABLE',true,'✔','mutedGreen'],['LOCKED',false,'◷','mutedYellow'],['UNKNOWN',null,'?','mutedGray']]) {
        const keys = Object.keys(data.flags).filter(k=>data.flags[k]===value);
        ns.tprint(colorize(`${label} (${keys.length})`, color));
        for (const key of keys) ns.tprint(colorize(`  ${icon} ${key}${value!==true?' — '+(capabilityInfo[key]?.[1]??'verify API access'):''}`,color));
    }
    ns.tprint(colorize(`✔ Scan completed (${((Date.now()-started)/1000).toFixed(2)}s)`, 'mutedGreen'));
}
