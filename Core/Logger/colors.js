/** ANSI palette shared by all BAF modules. */
export const COLORS = Object.freeze({ reset: '\x1b[0m', gray: '\x1b[90m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', white: '\x1b[37m' });
// Muted 256-color palette, separate from legacy ANSI color names.
export const PALETTE = Object.freeze({ text: 'mutedGreen', module: 'mutedCyan', timestamp: 'mutedGray', success: 'mutedGreen', locked: 'mutedYellow', unknown: 'mutedGray' });
export const MUTED_COLORS = Object.freeze({ mutedGreen: '\x1b[38;5;35m', mutedYellow: '\x1b[38;5;179m', mutedGray: '\x1b[38;5;246m', mutedCyan: '\x1b[38;5;37m', mutedRed: '\x1b[38;5;167m' });
export function colorize(value, color, enabled = true) {
    const code = MUTED_COLORS[color] ?? COLORS[color];
    return enabled && code && color !== 'reset' ? `${code}${value}${COLORS.reset}` : String(value);
}
