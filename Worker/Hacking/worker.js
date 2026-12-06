/** @param {NS} ns */
export async function main(ns) {
    const target = String(ns.args[0]);

    const SECURITY_BUFFER = 2;
    const MONEY_THRESHOLD = 0.95;
    const HACK_FRACTION = 0.005;

    ns.disableLog("ALL");

    const running = ns.getRunningScript();
    const maxThreads = running?.threads ?? 1;

    while (true) {
        const security = ns.getServerSecurityLevel(target);
        const minSecurity = ns.getServerMinSecurityLevel(target);

        const money = ns.getServerMoneyAvailable(target);
        const maxMoney = ns.getServerMaxMoney(target);

        if (security > minSecurity + SECURITY_BUFFER) {
            await ns.weaken(target);
            continue;
        }

        if (money < maxMoney * MONEY_THRESHOLD) {
            await ns.grow(target);
            continue;
        }

        const hackPercent = ns.hackAnalyze(target);

        if (!Number.isFinite(hackPercent) || hackPercent <= 0) {
            await ns.sleep(1000);
            continue;
        }

        const hackThreads = Math.max(
            1,
            Math.min(
                maxThreads,
                Math.floor(HACK_FRACTION / hackPercent)
            )
        );

        await ns.hack(target, {
            threads: hackThreads
        });
    }
}