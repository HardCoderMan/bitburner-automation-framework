import {ALIASES} from './commands.js';
import {createLogger} from '../Logger/logger.js';
/** Only install missing aliases; never replace user aliases. */
export function installAliases(ns) {
    const existing = ns.ui.getAllAliases();
    const results = {};
    for (const [name, substitution] of Object.entries(ALIASES)) {
        if (existing.has(name)) {
            const current = existing.get(name);
            results[name] = current.substitution === substitution && !current.isGlobal ? 'unchanged' : 'conflict';
            continue;
        }
        try {
            ns.ui.alias(name, substitution, false);
            const actual = ns.ui.getAllAliases().get(name);
            results[name] = actual?.substitution === substitution && !actual.isGlobal ? 'installed' : 'failed';
        } catch { results[name] = 'failed'; }
    }
    return results;
}

/** Remove only matching BAF aliases. */
export function removeAliases(ns) {
    const existing = ns.ui.getAllAliases();
    const results = {};
    for (const [name, substitution] of Object.entries(ALIASES)) {
        const current = existing.get(name);
        if (!current) { results[name] = 'absent'; continue; }
        if (current.substitution !== substitution || current.isGlobal) { results[name] = 'conflict'; continue; }
        try { ns.ui.unalias(name); results[name] = ns.ui.getAllAliases().has(name) ? 'failed' : 'removed'; }
        catch { results[name] = 'failed'; }
    }
    return results;
}

export async function main(ns){
 const log=createLogger(ns,'COMMANDS',{output:'terminal'});
 const args=ns.args;

            if (ns.getHostname() !== 'home') { log.warn('Run alias management on home.'); return; }
            if (args.length !== 1 || !['install','remove'].includes(args[0])) { log.warn('Usage: baf aliases install|remove'); return; }
            try {
                const results = args[0] === 'install' ? installAliases(ns) : removeAliases(ns);
                for (const [name, result] of Object.entries(results)) {
                    if (['conflict','failed'].includes(result)) log.warn(`${name}: ${result}`);
                    else log.info(`${name}: ${result}`);
                }
            } catch (error) { log.error(`Alias API unavailable: ${String(error)}`); }
            return;

}
