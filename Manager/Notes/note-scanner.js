import {createLogger} from '../../Core/Logger/logger.js';
/** @param {NS} ns */
export async function main(ns) {
const INTERVAL = 120000;
const log = createLogger(ns,'NOTES',{output:'terminal'});
if(ns.getHostname()!=='home') return log.warn('Run on home');
if(ns.args.length&&!(ns.args.length===1&&['--check','--once'].includes(ns.args[0])))return log.warn('Usage: note-scanner.js [--check|--once]');
if(ns.args.includes('--check')) { log.info('Read-only check: note scanner available; legacy files and BAF state excluded'); return; }
if(ns.ps('home').some(p=>p.pid!==ns.pid&&['startup.js','note-scanner.js','Manager/Notes/note-scanner.js'].includes(p.filename.replace(/^\//,'')))) return log.warn('Legacy note supervision detected; migration required');
const STATE_FILE = "note-scanner-state.json";
const REPORT_FILE = "notes-report.txt";
const EXTENSIONS = [".lit", ".msg", ".txt"];

// Bu dosyalar not değildir; taramaya dahil etme.
const IGNORE_FILES = [
    STATE_FILE,
    REPORT_FILE,
    "stock-manager-paper.txt",
    "stock-manager-live.txt",
    "stock-manager-watch.txt"
];

// Yeni stock-manager modları da otomatik hariç tutulur.
const IGNORE_PREFIXES = [
    "stock-manager-", "xp-booster-", "rep-booster-", "income-report", "contract-solver-", "augmentation-"
];

ns.disableLog("ALL");

let state = { seen: {}, blocked: {} };

if (ns.fileExists(STATE_FILE, "home")) {
    try {
        state = JSON.parse(ns.read(STATE_FILE));
    } catch {
        ns.tprint("UYARI: Eski tarama kaydı okunamadı.");
        return;
    }
}

function hash(text) {
    let h = 2166136261;

    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }

    return `${text.length}:${h >>> 0}`;
}

function discover() {
    const visited = new Set(["home"]);
    const queue = ["home"];

    while (queue.length) {
        const host = queue.shift();

        for (const server of ns.scan(host)) {
            if (!visited.has(server)) {
                visited.add(server);
                queue.push(server);
            }
        }
    }

    return [...visited];
}

function shouldScan(file) {
    return isNote(file) &&
        !IGNORE_FILES.includes(file.replace(/^\//,'')) &&
        !IGNORE_PREFIXES.some(prefix => file.replace(/^\//,'').startsWith(prefix)) &&
        !file.replace(/^\//,'').startsWith("notes-report");
}

while (true) {
    const servers = discover();
    let added = 0;

    for (const host of servers) {
        const files = ns.ls(host).filter(shouldScan);

        for (const file of files) {
            const key = JSON.stringify([host, file]);
            let copied = false;

            try {
                if (host !== "home") {
                    if (ns.fileExists(file, "home")) {
                        if (!state.blocked[key]) {
                            await ns.write(
                                REPORT_FILE,
                                `\n[ÇAKIŞMA] ${host} / ${file}\n` +
                                "home üzerinde aynı isimli dosya var; " +
                                "orijinal dosyaya dokunulmadı.\n",
                                "a"
                            );
                            state.blocked[key] = true;
                        }
                        continue;
                    }

                    copied = await ns.scp(file, "home", host);
                    if (!copied) continue;
                }

                const content = ns.read(file);
                const signature = hash(content);

                if (state.seen[key] === signature) {
                    continue;
                }

                const record =
                    `\n${"=".repeat(50)}\n` +
                    `TARİH: ${new Date().toLocaleString()}\n` +
                    `SUNUCU: ${host}\n` +
                    `DOSYA: ${file}\n` +
                    `${"=".repeat(50)}\n\n` +
                    content + "\n";

                await ns.write(REPORT_FILE, record, "a");

                state.seen[key] = signature;
                delete state.blocked[key];
                added++;

            } catch (error) {
                ns.print(`HATA: ${host}/${file}: ${error}`);
            } finally {
                if (copied) {
                    ns.rm(file, "home");
                }
            }
        }
    }

    await ns.write(
        STATE_FILE,
        JSON.stringify(state),
        "w"
    );

    if (added > 0) {
        log.success(`${added} new or changed notes`);
    }

    ns.print(
        `${servers.length} sunucu tarandı. ` +
        `${added} yeni/değişmiş not.`
    );

    if(ns.args.includes('--once'))return;
    await ns.sleep(INTERVAL);
}

}
export function isNote(file){const name=file.replace(/^\//,'');return !/^(BAF|Core|Manager|Booster|Worker|Analyzer|Tools)\//i.test(name)&&/\.(lit|msg|txt)$/.test(name);}
