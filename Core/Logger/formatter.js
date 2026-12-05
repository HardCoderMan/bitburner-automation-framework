/** Pure formatters: no Netscript RAM or external dependencies. */
export function number(value, digits = 2) {
    if (!Number.isFinite(value)) return 'N/A';
    const units = ['', 'k', 'm', 'b', 't', 'q', 'Q'];
    let n = Math.abs(value), i = 0;
    while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
    if (n >= 1000) return value.toExponential(digits);
    return `${value < 0 ? '-' : ''}${n.toFixed(digits)}${units[i]}`;
}
export function money(value, digits = 2) { return Number.isFinite(value) ? `${value < 0 ? '-' : ''}$${number(Math.abs(value), digits)}` : 'N/A'; }
export function ram(gb, digits = 2) {
    if (!Number.isFinite(gb) || gb < 0) return 'N/A';
    const units = ['GB', 'TB', 'PB', 'EB']; let i = 0;
    while (gb >= 1024 && i < units.length - 1) { gb /= 1024; i++; }
    return `${gb.toFixed(digits)} ${units[i]}`;
}
export function percent(ratio, digits = 2) { return Number.isFinite(ratio) ? `${(ratio * 100).toFixed(digits)}%` : 'N/A'; }
export function duration(ms) {
    if (!Number.isFinite(ms) || ms < 0) return 'N/A';
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`;
}
export function timestamp(date = new Date()) { return date.toISOString(); }
