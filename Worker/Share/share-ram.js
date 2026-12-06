/** @param {NS} ns */
export async function main(ns) {
    ns.disableLog("ALL");

    ns.print("FACTION SHARE ACTIVE");

    while (true) {
        await ns.share();
    }
}