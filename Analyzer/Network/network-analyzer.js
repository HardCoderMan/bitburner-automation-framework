import {backdoorStatus} from '../../Core/UI/network-status.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
/** Bitburner 3.0.2 Network Analyzer v1 | @param {NS} ns */
export async function main(ns) {
    ns.disableLog('ALL');
    const queue = ['home'], seen = new Set(queue);
    const clouds = new Set(ns.cloud.getServerNames());
    for (let i = 0; i < queue.length; i++) {
        for (const h of ns.scan(queue[i])) {
            if (!seen.has(h)) { seen.add(h); queue.push(h); }
        }
    }
    const scanned = seen.size;
    for (const h of clouds) seen.add(h);
    const rows = [];
    const workerRam = ns.getScriptRam('Worker/Hacking/worker.js', 'home');
    for (const h of seen) {
        const root = ns.hasRootAccess(h);
        const max = ns.getServerMaxRam(h);
        const used = ns.getServerUsedRam(h);
        const free = Math.max(0, max - used);
        const processes = ns.ps(h);
        const active = processes.length > 0;
        const type = h === 'home' ? 'HOME' : clouds.has(h) ? 'CLOUD' : 'NETWORK';
        const status = !root ? 'NO ROOT' : max <= 0 ? 'NO RAM' : !active ? 'IDLE' : 'ACTIVE';
        rows.push({h, type, root, backdoor:backdoorStatus(ns,h,clouds.has(h)), max, used, free, active, status, processes: processes.length});
    }
    const sum = (list, key) => list.reduce((n, r) => n + r[key], 0);
    const rooted = rows.filter(r => r.root && r.max > 0);
    const remote = rooted.filter(r => r.h !== 'home');
    const fmt = n => `${n.toFixed(2)} GB`;
    const active = rows.filter(r => r.active);
    const lines = [
        'NETWORK ANALYZER v1.1 | READ ONLY',
        `Scan: ${scanned} | Union with cloud: ${rows.length} | Cloud: ${clouds.size}`,
        `Active: ${active.length} | Inactive: ${rows.length - active.length}`,
        `Rooted with RAM: ${rooted.length} | No root: ${rows.filter(r => !r.root).length} | Zero RAM: ${rows.filter(r => r.max <= 0).length}`,
        `Rooted RAM: ${fmt(sum(rooted,'used'))} / ${fmt(sum(rooted,'max'))} | Free: ${fmt(sum(rooted,'free'))}`,
        `Remote free RAM: ${fmt(sum(remote,'free'))} | Home excluded from worker estimate`,
        `Additional worker threads (theoretical): ${workerRam > 0 ? remote.reduce((n,r) => n + Math.floor(r.free / workerRam),0) : 'worker.js missing'}`,
        '', 'INACTIVE SERVERS (exclusive status):'
    ];
    const detail = r => `${r.h} | ${r.type} | ${r.status} | root=${r.root} | backdoor=${r.backdoor} | RAM ${fmt(r.used)}/${fmt(r.max)} | free ${fmt(r.free)} | processes ${r.processes}`;
    for (const r of rows.filter(r => !r.active).sort((a,b) => b.free-a.free)) lines.push(detail(r));
    lines.push('', 'ROOTED REMOTE SERVERS WITH FREE RAM:');
    for (const r of remote.filter(r => r.free >= (workerRam > 0 ? workerRam : 1)).sort((a,b) => b.free-a.free)) lines.push(detail(r));
    lines.push('', 'ALL SERVERS:');
    for (const r of rows.sort((a,b) => a.h.localeCompare(b.h))) lines.push(detail(r));
    await ns.write('/BAF/network-report.txt', lines.join('\n'), 'w');
    for (const line of lines.slice(0,7)) moduleOutput(ns,'NETWORK')(line);
    moduleOutput(ns,'NETWORK')('Full report: /BAF/network-report.txt | use cat /BAF/network-report.txt');
}
