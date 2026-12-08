import { colorize, PALETTE } from './colors.js';
import { ICONS } from './icons.js';
import { timestamp } from './formatter.js';
export const LOGGER_VERSION = '1.2.2';
export const LEVELS = Object.freeze({ DEBUG: 10, INFO: 20, SUCCESS: 25, WARNING: 30, ERROR: 40 });
const palette = Object.freeze({ DEBUG: 'mutedGray', INFO: 'mutedCyan', SUCCESS: 'mutedGreen', WARNING: 'mutedYellow', ERROR: 'mutedRed' });
export const STATUSES = Object.freeze({ AVAILABLE: Object.freeze({ level: 'SUCCESS', color: PALETTE.success }), LOCKED: Object.freeze({ level: 'INFO', color: PALETTE.locked }), UNKNOWN: Object.freeze({ level: 'INFO', color: PALETTE.unknown }) });
export function createLogger(ns, moduleName = 'SYSTEM', options = {}) {
    const { level = 'INFO', colors = true, icons = true, timestamps = true, output = 'log', format = 'compact', timeFormat = 'local' } = options;
    if (!Object.hasOwn(LEVELS, level)) throw new Error(`Invalid log level: ${level}`);
    if (!['log', 'terminal', 'both'].includes(output)) throw new Error(`Invalid log output: ${output}`);
    const module = String(moduleName).toUpperCase();
    function emit(severity, label, color, values) {
        if (!Object.hasOwn(LEVELS, severity)) throw new Error(`Invalid log severity: ${severity}`);
        if (LEVELS[severity] < LEVELS[level]) return false;
        const message = values.map(v => {
            if (v instanceof Error) return v.message;
            if (typeof v !== 'object' || v === null) return String(v);
            try { return JSON.stringify(v); } catch { return String(v); }
        }).join(' ');
        const badge = `${icons ? ICONS[label] + ' ' : ''}${label.padEnd(7)}`;
        const legacy = `${timestamps ? colorize(timestamp(), PALETTE.timestamp, colors) + ' | ' : ''}${colorize(badge, color, colors)} | ${colorize(module, PALETTE.module, colors)} | ${colorize(message, label === severity ? PALETTE.text : color, colors)}`;
        const clock = timeFormat === 'utc' ? timestamp() : new Date().toLocaleTimeString('en-GB', {hour12:false});
        const line = format === 'legacy' ? legacy : [timestamps ? colorize(clock, PALETTE.timestamp, colors) + ' |' : '', colorize(`${icons ? ICONS[label] + ' ' : ''}${label}`, color, colors), colorize(module, PALETTE.module, colors) + ' |', colorize(message, label === severity ? 'white' : color, colors)].filter(Boolean).join(' ');
        if (output === 'log' || output === 'both' || (output === 'terminal' && severity === 'ERROR' && typeof ns.print === 'function')) ns.print(line);
        if (output === 'terminal' || output === 'both') ns.tprint(line);
        return true;
    }
    function write(severity, ...values) { return emit(severity, severity, palette[severity], values); }
    function status(label, ...values) {
        if (!Object.hasOwn(STATUSES, label)) throw new Error(`Invalid status: ${label}`);
        const { level: severity, color } = STATUSES[label];
        return emit(severity, label, color, values);
    }
    return Object.freeze({ status, debug: (...v) => write('DEBUG', ...v), info: (...v) => write('INFO', ...v), success: (...v) => write('SUCCESS', ...v), warn: (...v) => write('WARNING', ...v), error: (...v) => write('ERROR', ...v), write });
}
/** Optional in-game smoke test. */
export async function main(ns) {
    const log = createLogger(ns, 'LOGGER', { level: 'DEBUG', output: 'both' });
    log.debug('Debug output'); log.info('Framework online'); log.success('Logger ready'); log.warn('Sample warning'); log.error('Sample error (test only)');
    log.status('AVAILABLE', 'Formulas'); log.status('LOCKED', 'Singularity'); log.status('UNKNOWN', 'Darknet');
}
