import { colorize } from './colors.js';
import { ICONS } from './icons.js';
import { timestamp } from './formatter.js';
export const LOGGER_VERSION = '1.0.0';
export const LEVELS = Object.freeze({ DEBUG: 10, INFO: 20, SUCCESS: 25, WARNING: 30, ERROR: 40 });
const palette = Object.freeze({ DEBUG: 'gray', INFO: 'cyan', SUCCESS: 'green', WARNING: 'yellow', ERROR: 'red' });
export function createLogger(ns, moduleName = 'SYSTEM', options = {}) {
    const { level = 'INFO', colors = true, icons = true, timestamps = true, output = 'log' } = options;
    if (!Object.hasOwn(LEVELS, level)) throw new Error(`Invalid log level: ${level}`);
    if (!['log', 'terminal', 'both'].includes(output)) throw new Error(`Invalid log output: ${output}`);
    const module = String(moduleName).toUpperCase();
    function write(severity, ...values) {
        if (!Object.hasOwn(LEVELS, severity)) throw new Error(`Invalid log severity: ${severity}`);
        if (LEVELS[severity] < LEVELS[level]) return false;
        const message = values.map(v => {
            if (v instanceof Error) return v.message;
            if (typeof v !== 'object' || v === null) return String(v);
            try { return JSON.stringify(v); } catch { return String(v); }
        }).join(' ');
        const badge = `${icons ? ICONS[severity] + ' ' : ''}${severity.padEnd(7)}`;
        const line = `${timestamps ? timestamp() + ' | ' : ''}${colorize(badge, palette[severity], colors)} | ${colorize(module, 'cyan', colors)} | ${message}`;
        if (output === 'log' || output === 'both') ns.print(line);
        if (output === 'terminal' || output === 'both') ns.tprint(line);
        return true;
    }
    return Object.freeze({ debug: (...v) => write('DEBUG', ...v), info: (...v) => write('INFO', ...v), success: (...v) => write('SUCCESS', ...v), warn: (...v) => write('WARNING', ...v), error: (...v) => write('ERROR', ...v), write });
}
/** Optional in-game smoke test. */
export async function main(ns) {
    const log = createLogger(ns, 'LOGGER', { level: 'DEBUG', output: 'both' });
    log.debug('Debug output'); log.info('Framework online'); log.success('Logger ready'); log.warn('Sample warning'); log.error('Sample error (test only)');
}
