import {setLock,isLocked} from '../../Core/State/state.js';
/** Bitburner 3.x | Augmentation Manager v1 | safe manual reset preparation. @param {NS} ns */
export async function main(ns) {
    const LOCK = "augmentation-stock-lock.txt";
    const STOCK = "Manager/Stock/stock-manager.js";
    const traders = [STOCK,"stock-manager.js"];
    const mode = String(ns.args[0] ?? "--status").replace("--check","--status");
    ns.disableLog("ALL");
    if (ns.getHostname() !== "home") { ns.tprint("ERROR: Run on home"); return; }
    if (ns.ps("home").some(p => p.filename === ns.getScriptName() && p.pid !== ns.pid)) {
        ns.tprint("BLOCKED: Another augmentation manager is running"); return;
    }
    if (!["--status", "--prepare", "--cancel"].includes(mode)) {
        ns.tprint("Usage: --status | --prepare | --cancel"); return;
    }
    const epoch = ns.getResetInfo().lastAugReset;
    function readLock() {
        try { return JSON.parse(ns.read(LOCK) || "null"); } catch { return null; }
    }
    function activeLock() {
        if (isLocked(ns,"augmentation-lock")) return true;
        if (!ns.fileExists(LOCK,"home")) return false;
        const l = readLock();
        return !l || !Number.isFinite(l.lastAugReset) || l.lastAugReset >= epoch;
    }
    if (mode === "--cancel") {
        if (ns.fileExists(LOCK,"home") && !ns.rm(LOCK,"home")) {
            ns.tprint("ERROR: Lock could not be removed"); return;
        }
        await setLock(ns,"augmentation-lock",false,"cancelled");
        ns.tprint("CANCELLED: Trading unlocked. Restart stock-manager.js in live mode if not running.");
        return;
    }
    function positions() {
        return ns.stock.getSymbols().map(s => {
            const [long,,short] = ns.stock.getPosition(s);
            return {s,long,short};
        }).filter(p => p.long > 0 || p.short > 0);
    }
    if (mode === "--status") {
        ns.tprint(`AUGMENTATION | Lock: ${activeLock()?"ACTIVE":"OFF"} | Cash: $${ns.format.number(ns.getServerMoneyAvailable("home"))}`);
        if (!ns.stock.hasTixApiAccess()) { ns.tprint("TIX unavailable: positions cannot be verified"); return; }
        const open = positions();
        ns.tprint(`Open positions: ${open.length}`);
        for (const p of open) ns.tprint(`${p.s} | Long ${p.long} | Short ${p.short}`);
        return;
    }
    // Verify the installed source understands the persistent lock before selling.
    if (traders.some(path=>ns.fileExists(path,"home") && !ns.read(path).includes("augmentation-stock-lock.txt")) || !ns.fileExists(STOCK,"home")) {
        ns.tprint("BLOCKED: Install Stock Manager v2.2 first"); return;
    }
    if (!ns.stock.hasTixApiAccess()) { ns.tprint("BLOCKED: TIX required to verify liquidation"); return; }
    await setLock(ns,"augmentation-lock",true,"liquidation");
    await ns.write(LOCK, JSON.stringify({lastAugReset:epoch, phase:"preparing", started:Date.now()}), "w");
    if (!activeLock() || !ns.fileExists(LOCK,"home") || readLock()?.lastAugReset!==epoch) { ns.tprint("BLOCKED: Could not verify lock"); return; }
    // All instances of the known stock manager on home, regardless of arguments.
    for (const p of ns.ps("home")) if (traders.includes(p.filename.replace(/^\//,""))) ns.kill(p.pid);
    await ns.sleep(100);
    try {
        for (let attempt=0; attempt<3; attempt++) {
            const open = positions();
            if (!open.length) break;
            for (const p of open) {
                if (p.long>0) {
                    const price=ns.stock.sellStock(p.s,p.long);
                    ns.tprint(`${price>0?"SOLD":"FAILED"} LONG ${p.s} | ${p.long}`);
                }
                if (p.short>0) {
                    const price=ns.stock.sellShort(p.s,p.short);
                    ns.tprint(`${price>0?"CLOSED":"FAILED"} SHORT ${p.s} | ${p.short}`);
                }
            }
            if (positions().length) await ns.sleep(500);
        }
        const remaining=positions();
        if (remaining.length) {
            ns.tprint("BLOCKED: Positions remain: "+remaining.map(p=>p.s).join(", "));
            ns.tprint("Do NOT install augmentations. Lock remains active; retry --prepare."); return;
        }
        await ns.write(LOCK,JSON.stringify({lastAugReset:epoch,phase:"ready",verified:Date.now()}),"w");
        if (!activeLock() || positions().length) { ns.tprint("BLOCKED: Final verification failed"); return; }
        ns.tprint("READY FOR AUGMENTATION | All positions closed | New manager purchases locked");
        ns.tprint("Cash: $"+ns.format.number(ns.getServerMoneyAvailable("home")));
        ns.tprint("Install purchased augmentations manually when ready. Do not buy stocks manually or claim stock caches before reset.");
    } catch(e) {
        ns.tprint("BLOCKED: Liquidation error: "+String(e));
        ns.tprint("Do NOT install augmentations. Lock remains active.");
    }
}
