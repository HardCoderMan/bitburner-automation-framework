import {pilotAllowed} from '../pilot-guard.js';
import {isLocked} from '../../Core/State/state.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';
/** @param {NS} ns */
export async function main(ns) {
    const check = ns.args.includes('--check');
    if (ns.getHostname() !== 'home') return;
    const log = createLogger(ns, 'HACKING', {...loadConfig(ns).logger,output:'terminal'});
    const WORKER = "Worker/Hacking/worker.js";
    const INTERVAL = 30000;
    const HOME_RESERVE = 256;
    const VERSION = 7;

    // Küçük network sunucuları bu hedeflerde çalışacak.
    // Cloud yöneticisi bu hedefleri kullanmayacak.
    const TARGET_POOL = [
        "joesguns",
        "sigma-cosmetics",
        "foodnstuff"
    ];

    ns.disableLog("ALL");

    function discover() {
        const visited = new Set(["home"]);
        const queue = ["home"];

        while (queue.length > 0) {
            const host = queue.shift();

            for (const next of ns.scan(host)) {
                if (!visited.has(next)) {
                    visited.add(next);
                    queue.push(next);
                }
            }
        }

        return [...visited];
    }

    function getTargets() {
        const level = ns.getHackingLevel();

        const eligible = TARGET_POOL.filter(host =>
            ns.serverExists(host) &&
            ns.hasRootAccess(host) &&
            ns.getServerRequiredHackingLevel(host) <= level &&
            ns.getServerMaxMoney(host) > 0
        );
        if(eligible.length)return eligible;
        return ["n00dles"].filter(host=>ns.serverExists(host)&&ns.hasRootAccess(host)&&ns.getServerRequiredHackingLevel(host)<=level&&ns.getServerMaxMoney(host)>0);
    }

    function getWorkers(servers, ramCost) {
        const purchased = new Set(
            ns.cloud.getServerNames()
        );

        return servers
            .filter(host =>
                host !== "home" &&
                !purchased.has(host) &&
                ns.hasRootAccess(host) &&
                ns.getServerMaxRam(host) >= ramCost
            )
            .sort((a, b) =>
                a.localeCompare(b)
            );
    }

    while (true) {
        const servers = discover();

        // Root acquisition belongs to Root Manager.

        const targets = getTargets();

        const ramCost = ns.getScriptRam(
            WORKER,
            "home"
        );

        if (!targets.length || ramCost <= 0) {
            if(check){log.warn("Read-only: no targets or worker missing");return;}
            ns.print("WAITING: No valid targets or worker RAM.");
            await ns.sleep(INTERVAL);
            continue;
        }

        const workers = getWorkers(servers, ramCost);

        if(check){log.info(`Read-only: ${workers.length} worker hosts, ${targets.length} targets; no changes`);return;}
        if (!pilotAllowed(ns,['scheduler.js','cloud-batch-manager.js','rep-booster.js','hacker-booster.js']) || isLocked(ns,'augmentation-lock') || isLocked(ns,'rep-booster-lock') || isLocked(ns,'xp-booster-lock')) {log.warn('Legacy system or safety lock active');return;}
        if (discover().some(h=>ns.hasRootAccess(h)&&ns.ps(h).some(p=>['worker.js','batch-loop.js','batch-worker.js','xp-worker.js'].includes(p.filename.replace(/^\//,''))))) {log.warn('Legacy workers still active; migration blocked');return;}
        let running = 0;
        let failed = 0;

        for (let i = 0; i < workers.length; i++) {
            const host = workers[i];

            const processes = ns.ps(host);
            const managed = processes.filter(p =>
                p.filename.replace(/^\//,'') === WORKER
            );

            const existing = managed.find(p =>
                targets.includes(String(p.args[0]))
            );

            const target = existing
                ? String(existing.args[0])
                : targets[i % targets.length];

            const reserve = host === "home"
                ? HOME_RESERVE
                : 0;

            const managedRam = managed.reduce(
                (sum, p) =>
                    sum + p.threads * ns.getScriptRam(
                        p.filename,
                        host
                    ),
                0
            );

            const otherRam = Math.max(
                0,
                ns.getServerUsedRam(host) - managedRam
            );

            const maxThreads = Math.max(
                0,
                Math.floor(
                    (
                        ns.getServerMaxRam(host) -
                        otherRam -
                        reserve
                    ) / ramCost
                )
            );

            const correct =
                managed.length === 1 &&
                managed[0].args[0] === target &&
                managed[0].args[1] === VERSION &&
                managed[0].threads === maxThreads;

            if (correct) {
                running++;
                continue;
            }

            for (const p of managed) {
                ns.kill(p.pid);
            }

            if (host !== "home") {
                const copied = await ns.scp(
                    WORKER,
                    host,
                    "home"
                );

                if (!copied) {
                    failed++;
                    continue;
                }
            }

            const freeRam = Math.max(
                0,
                ns.getServerMaxRam(host) -
                ns.getServerUsedRam(host) -
                reserve
            );

            const threads = Math.floor(
                freeRam / ramCost
            );

            if (threads < 1) continue;

            const pid = ns.exec(
                WORKER,
                host,
                threads,
                target,
                VERSION
            );

            if (pid > 0) {
                running++;

                ns.print(
                    `WORKER: ${host} -> ${target} | ` +
                    `${threads} threads`
                );
            } else {
                failed++;

                ns.print(
                    `FAILED: ${host} -> ${target}`
                );
            }
        }

        ns.print(
            `SCHEDULER | ` +
            `Level: ${ns.getHackingLevel()} | ` +
            `Workers: ${running}/${workers.length} | ` +
            `Failed: ${failed} | ` +
            `Targets: ${targets.join(", ")}`
        );

        await ns.sleep(INTERVAL);
    }
}