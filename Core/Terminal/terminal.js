import { createLogger } from '../Logger/logger.js';
export const TERMINAL_VERSION = '1.0.0';

/** Shortest visible network path, including origin and destination. */
export function findPath(scan, target, origin = 'home') {
    if (typeof target !== 'string' || !target.trim()) return null;
    const queue = [origin], parents = new Map([[origin, null]]);
    for (let i = 0; i < queue.length; i++) {
        const host = queue[i];
        if (host === target) {
            const path = [];
            for (let h = host; h !== null; h = parents.get(h)) path.push(h);
            return path.reverse();
        }
        for (const next of scan(host)) {
            if (!parents.has(next)) { parents.set(next, host); queue.push(next); }
        }
    }
    return null;
}

/** Explicit home prefix makes the route independent of terminal location. */
export function connectCommand(path) {
    if (!Array.isArray(path) || path[0] !== 'home' || !path.every(h => typeof h === 'string' && /^[A-Za-z0-9_.-]+$/.test(h))) throw new Error('Invalid home route');
    return ['home', ...path.slice(1).map(h => `connect ${h}`)].join('; ');
}

export function printServerLink(ns, target, options = {}) {
    const log = createLogger(ns, 'TERMINAL', { ...options.logger, output: 'terminal' });
    let path;
    try { path = findPath(h => ns.scan(h), target); }
    catch (error) { log.error(`Scan failed: ${String(error)}`); return { found: false, clickable: false, path: null }; }
    if (!path) { log.warn(`Server not found: ${target}`); return { found: false, clickable: false, path: null }; }
    const command = connectCommand(path);
    // AutoLink simulates connect commands. Connecting to home is always allowed.
    if (options.links !== false && ns.fileExists('AutoLink.exe', 'home')) {
        try {
            ns.tprintRaw(ns.ui.createConnectLink(path, options.label ?? `[CONNECT] ${target}`));
            return { found: true, clickable: true, path, command };
        } catch { /* Unsupported UI: retain a usable plain-text route. */ }
    }
    log.info(command);
    return { found: true, clickable: false, path, command };
}

/** Read-only smoke test / server finder. No action until the player clicks. */
export async function main(ns) {
    const target = String(ns.args[0] ?? 'n00dles');
    printServerLink(ns, target, { links: !ns.args.includes('--plain') });
}
