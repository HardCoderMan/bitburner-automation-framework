/** ANSI palette shared by all BAF modules. */
export const COLORS = Object.freeze({ reset: '\x1b[0m', gray: '\x1b[90m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', white: '\x1b[37m' });
export function colorize(value, color, enabled = true) {
    return enabled && COLORS[color] && color !== 'reset' ? `${COLORS[color]}${value}${COLORS.reset}` : String(value);
}
