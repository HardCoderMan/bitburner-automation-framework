import { DEFAULTS, CONFIG_VERSION } from './defaults.js';
export const CONFIG_PATH = '/BAF/State/config.txt';
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const plain = o => o !== null && typeof o === 'object' && !Array.isArray(o) && (Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null);
const enums = { 'logger.level': ['DEBUG','INFO','SUCCESS','WARNING','ERROR'], 'logger.output': ['log','terminal','both'] };
function merge(base, patch, path = '') {
  if (!plain(patch)) throw new Error(`Expected object: ${path || 'config'}`);
  for (const key of Object.keys(patch)) if (!own(base,key)) throw new Error(`Unknown setting: ${path}${key}`);
  const result = {};
  for (const [key, value] of Object.entries(base)) {
    const p = path + key;
    const next = own(patch,key) ? patch[key] : value;
    if (plain(value)) result[key] = merge(value,next,p+'.');
    else {
      if (typeof next !== typeof value) throw new Error(`Invalid type: ${p}`);
      if (typeof next === 'number' && (!Number.isFinite(next) || next < 0)) throw new Error(`Invalid number: ${p}`);
      if (enums[p] && !enums[p].includes(next)) throw new Error(`Invalid option: ${p}`);
      result[key] = next;
    }
  }
  return Object.freeze(result);
}
export function resolveConfig(overrides = {}) {
  const c = merge(DEFAULTS,overrides);
  if (c.version !== CONFIG_VERSION) throw new Error('Unsupported config version');
  for (const n of [c.resources.cashReserveFraction,c.stock.capitalFraction]) if (n > 1) throw new Error('Fraction must be between 0 and 1');
  for (const n of [c.supervisor.intervalMs,c.supervisor.rootIntervalMs,c.booster.trialMs]) if (!Number.isSafeInteger(n) || n < 1000) throw new Error('Interval must be an integer >= 1000 ms');
  if (!Number.isSafeInteger(c.batch.processBudget) || c.batch.processBudget < 100 || c.batch.processBudget > 12800) throw new Error('Batch process budget must be an integer from 100 to 12800');
  if (c.booster.minGainPercent > 100) throw new Error('Invalid booster threshold');
  return c;
}
export function loadConfig(ns, path = CONFIG_PATH) {
  if (ns.getHostname() !== 'home') throw new Error('Config must be loaded on home');
  if (!ns.fileExists(path,'home')) return resolveConfig();
  return resolveConfig(JSON.parse(ns.read(path)));
}
export async function saveConfig(ns, overrides, path = CONFIG_PATH) {
  if (ns.getHostname() !== 'home') throw new Error('Config must be saved on home');
  const c = resolveConfig(overrides);
  await ns.write(path,JSON.stringify(c,null,2),'w');
  return c;
}
