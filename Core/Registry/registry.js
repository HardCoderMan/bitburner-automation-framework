import { checkRequirements } from '../Capabilities/capabilities.js';
export const REGISTRY_VERSION = '1.0.0';
const ID = /^[a-z][a-z0-9-]*$/;
const PATH = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.js$/;
function strings(value, name) {
    if (!Array.isArray(value) || value.some(x => typeof x !== 'string' || !/^[A-Za-z][A-Za-z0-9-]*$/.test(x)) || new Set(value).size !== value.length) throw new Error(`Invalid ${name}`);
    return Object.freeze([...value]);
}
function normalize(m) {
    if (!m || !ID.test(m.id ?? '') || !PATH.test(m.script ?? '')) throw new Error('Invalid module id or script');
    if (!['service','periodic','manual'].includes(m.kind)) throw new Error(`Invalid kind: ${m.id}`);
    if (m.enabled !== undefined && typeof m.enabled !== 'boolean') throw new Error(`Invalid enabled: ${m.id}`);
    if (m.kind === 'periodic' && (!Number.isSafeInteger(m.intervalMs) || m.intervalMs <= 0)) throw new Error(`Invalid interval: ${m.id}`);
    const args = m.args ?? [];
    if (!Array.isArray(args) || args.some(a => !['string','boolean','number'].includes(typeof a) || (typeof a === 'number' && !Number.isFinite(a)))) throw new Error(`Invalid args: ${m.id}`);
    return Object.freeze({id:m.id, script:m.script, kind:m.kind, enabled:m.enabled ?? false, intervalMs:m.kind === 'periodic' ? m.intervalMs : null, dependencies:strings(m.dependencies ?? [], 'dependencies'), requires:strings(m.requires ?? [], 'requirements'), args:Object.freeze([...args])});
}
export function createRegistry(entries = []) {
    if (!Array.isArray(entries)) throw new Error('Registry requires an array');
    const modules = new Map(), paths = new Set();
    for (const entry of entries) {
        const m = normalize(entry);
        if (modules.has(m.id) || paths.has(m.script)) throw new Error(`Duplicate module: ${m.id}`);
        modules.set(m.id,m); paths.add(m.script);
    }
    const ordered = [], visiting = new Set(), done = new Set();
    function visit(id) {
        if (done.has(id)) return;
        if (visiting.has(id)) throw new Error(`Dependency cycle: ${id}`);
        const m = modules.get(id);
        if (!m) throw new Error(`Unknown dependency: ${id}`);
        visiting.add(id);
        for (const dep of m.dependencies) visit(dep);
        visiting.delete(id); done.add(id); ordered.push(m);
    }
    for (const id of modules.keys()) visit(id);
    return Object.freeze({get:id=>modules.get(id) ?? null, list:()=>[...ordered], plan(snapshot, {enabled={}, activeIds=[], completedIds=[], availableScripts=[]} = {}) {
        const active = new Set(activeIds), completed = new Set(completedIds), files = new Set(availableScripts), results = new Map();
        for (const m of ordered) {
            const req = checkRequirements(snapshot,m.requires);
            const blockedBy = m.dependencies.filter(id => {
                const dep = modules.get(id), result = results.get(id);
                return !result.eligible || !(dep.kind === 'service' ? active.has(id) : completed.has(id));
            });
            const on = Object.hasOwn(enabled,m.id) ? enabled[m.id] === true : m.enabled;
            const reasons = [];
            if (!on) reasons.push('disabled');
            if (!files.has(m.script)) reasons.push('missing-script');
            if (req.missing.length) reasons.push('capability-denied');
            if (req.unknown.length) reasons.push('capability-unknown');
            if (blockedBy.length) reasons.push('dependency-not-ready');
            const eligible = reasons.length === 0;
            results.set(m.id,{module:m, eligible, autoStart:eligible && m.kind !== 'manual' && !active.has(m.id), reasons, missing:req.missing, unknown:req.unknown, blockedBy});
        }
        return [...results.values()];
    }});
}
