import {createProgress} from '../../Core/UI/progress.js';
import { assertStopped, restoreEntries } from '../Updater/updater.js';
const PATTERN = /^\/?BAF\/update-journal-(\d+)-(\d+)\.txt$/;
const FILE = /^\/(Core|Manager|Booster|Worker|Analyzer)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.js$/;
export function listJournals(ns) {
    return ns.ls('home','update-journal-').filter(p=>PATTERN.test(p)).map(path=>{
        const match=path.match(PATTERN); let journal;
        try { journal=JSON.parse(ns.read(path)); } catch { throw Error(`Unreadable journal: ${path}`); }
        if(journal?.schema!==1 || !['pending','committed','restored'].includes(journal.status) || !Array.isArray(journal.entries) || !journal.entries.length || journal.entries.length>500) throw Error(`Invalid journal: ${path}`);
        const seen=new Set();
        for(const e of journal.entries){
            if(!e || typeof e.path!=='string' || !FILE.test(e.path) || seen.has(e.path) || !(e.before===null || typeof e.before==='string') || typeof e.after!=='string' || e.before===e.after) throw Error(`Invalid journal entry: ${path}`);
            seen.add(e.path);
        }
        return {path,journal,time:Number(match[1]),pid:Number(match[2])};
    }).sort((a,b)=>b.time-a.time || b.pid-a.pid);
}
export async function rollback(ns,{apply=false}={}) {
    const journals=listJournals(ns).filter(x=>x.journal.status!=='restored');
    if(!journals.length) return {status:'none',files:0};
    const pending=journals.filter(x=>x.journal.status==='pending');
    if(pending.length>1 || (pending.length && pending[0]!==journals[0])) throw Error('Conflicting pending journals; manual recovery required');
    const {path,journal}=journals[0];
    function preflight(){
        for(const e of journal.entries){
            const current=ns.fileExists(e.path,'home')?ns.read(e.path):null;
            if(current!==e.before && current!==e.after) throw Error(`Unexpected local content: ${e.path}`);
        }
    }
    preflight();
    if(!apply) return {status:'check',path,files:journal.entries.length,previousStatus:journal.status};
    assertStopped(ns);
    // Keep an interrupted rollback recoverable by the same command.
    async function save(status){
        journal.status=status; const text=JSON.stringify(journal);
        await ns.write(path,text,'w'); if(ns.read(path)!==text) throw Error(`Journal verification failed: ${path}`);
    }
    await save('pending');
    assertStopped(ns); preflight();
    await restoreEntries(ns,journal.entries);
    for(const e of journal.entries){const current=ns.fileExists(e.path,'home')?ns.read(e.path):null;if(current!==e.before) throw Error(`Verification failed: ${e.path}`);}
    await save('restored');
    return {status:'restored',path,files:journal.entries.length};
}
export async function main(ns){
    if(ns.getHostname()!=='home'){ns.tprint('BAF Rollback: run on home');return;}
    if(ns.ps('home').some(p=>p.pid!==ns.pid && /^(Tools\/(Installer|Updater|Rollback)\/)/.test(p.filename.replace(/^\//,'')))){ns.tprint('BAF package operation already running');return;}
    const f=ns.flags([['check',false],['apply',false],['list',false],['yes',false]]);
    if(f._.length || [f.check,f.apply,f.list].filter(Boolean).length>1){ns.tprint('Usage: run /Tools/Rollback/rollback.js [--check | --apply | --list]');return;}
    if(f.apply&&!f.yes&&!await ns.prompt('Restore previous BAF files? Stop BAF first.',{type:'boolean'})){ns.tprint('Rollback cancelled');return;}
    const p=createProgress(ns,'rollback '+(f.list?'history':f.apply?'restore':'check'));
    try {
        if(f.list){for(const x of listJournals(ns))ns.tprint(`${x.journal.status}: ${x.journal.entries.length} files — ${x.path}`);p.done('History listed');return;}
        const r=await rollback(ns,{apply:f.apply});p.done(`${r.status}: ${r.files} files — ${r.path??'no backup'}`);
    }catch(e){p.fail(e);}
}
