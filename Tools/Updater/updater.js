import {colorize} from '../../Core/Logger/colors.js';
import {createProgress} from '../../Core/UI/progress.js';
import { BASE, checksum, validateManifest } from '../Installer/installer.js';
export const UPDATE_PREFIX = '/BAF/update-journal-';
const managed = p => /^(Core|Manager|Booster|Worker|Analyzer)\//.test(p.replace(/^\//,''));
export function assertStopped(ns) {
    const seen = new Set(['home']), queue = ['home'];
    for (let i=0;i<queue.length;i++) {
        const host=queue[i];
        for(const next of ns.scan(host)) if(!seen.has(next)){seen.add(next);queue.push(next);}
        if(ns.ps(host).some(p=>managed(p.filename))) throw Error(`Stop BAF processes first: ${host}`);
    }
}
async function save(ns,path,data) {
    const text=JSON.stringify(data);
    await ns.write(path,text,'w');
    if(ns.read(path)!==text) throw Error(`Journal verification failed: ${path}`);
}
export async function restoreEntries(ns, entries) {
    for(const e of [...entries].reverse()) {
        const exists=ns.fileExists(e.path,'home'), current=exists?ns.read(e.path):null;
        if(current===e.before) continue;
        if(current!==e.after) throw Error(`Unexpected local content: ${e.path}`);
        if(e.before===null) {if(!ns.rm(e.path,'home') || ns.fileExists(e.path,'home')) throw Error(`Remove failed: ${e.path}`);}
        else {await ns.write(e.path,e.before,'w');if(ns.read(e.path)!==e.before) throw Error(`Restore failed: ${e.path}`);}
    }
}
export async function update(ns,{ref='main',apply=false, progress=()=>{}}={}) {
    if(!/^(?:main|[0-9a-f]{40}|v[0-9]+\.[0-9]+\.[0-9]+)$/.test(ref)) throw Error('Invalid ref');
    for(const path of ns.ls('home','update-journal-').filter(p=>p.replace(/^\//,'').startsWith('BAF/update-journal-'))) {
        let j; try {j=JSON.parse(ns.read(path));}catch {throw Error(`Unreadable journal: ${path}`);}
        if(!['committed','restored'].includes(j.status)) throw Error(`Unfinished update: ${path}`);
    }
    const tmp=`/BAF/update-download-${ns.pid}.txt`;
    async function fetch(path) {
        if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');
        if(!await ns.wget(`${BASE}/${ref}/${path}`,tmp,'home')) throw Error(`Download failed: ${path}`);
        return ns.read(tmp);
    }
    try {
        progress('Fetching manifest');
        const manifest=validateManifest(JSON.parse(await fetch('manifest.json'))), entries=[];
        let done=0;
        for(const f of manifest.files) {
            const path='/'+f.path, after=await fetch(f.path);
            if(checksum(after)!==f.checksum) throw Error(`Checksum mismatch: ${path}`);
            const before=ns.fileExists(path,'home')?ns.read(path):null;
            if(before!==after) entries.push({path,before,after});
            progress('Downloading and verifying',++done,manifest.files.length);
        }
        const result={version:manifest.version,ref,changed:entries.filter(e=>e.before!==null).length,added:entries.filter(e=>e.before===null).length,paths:entries.map(e=>e.path),files:entries.map(e=>({path:e.path,kind:e.before===null?'added':'changed'}))};
        if(!apply || !entries.length) return result;
        assertStopped(ns);
        const path=`${UPDATE_PREFIX}${Date.now()}-${ns.pid}.txt`;
        if(ns.fileExists(path,'home')) throw Error('Journal already exists');
        const journal={schema:1,status:'pending',version:manifest.version,ref,entries};
        await save(ns,path,journal);
        try {
            let written=0;
            for(const e of entries) {
                assertStopped(ns);
                const current=ns.fileExists(e.path,'home')?ns.read(e.path):null;
                if(current!==e.before) throw Error(`Local file changed: ${e.path}`);
                await ns.write(e.path,e.after,'w');
                if(!ns.fileExists(e.path,'home') || ns.read(e.path)!==e.after) throw Error(`Write failed: ${e.path}`);
                progress('Applying update',++written,entries.length);
            }
            journal.status='committed'; await save(ns,path,journal);
        } catch(error) {
            try {assertStopped(ns);await restoreEntries(ns,entries);journal.status='restored';await save(ns,path,journal);}
            catch(recovery){throw Error(`${error}; recovery required: ${path}: ${recovery}`);}
            throw error;
        }
        return {...result,journal:path};
    } finally {if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');}
}
export function formatUpdateFile(file, applied=false) {
 const added=file.kind==='added';
 return `${colorize(added?'+':'~',added?'mutedGreen':'mutedYellow')} ${colorize(applied?(added?'ADDED':'UPDATED'):(added?'NEW':'CHANGED'),added?'mutedGreen':'mutedYellow')} ${colorize(file.path,'white')}`;
}
export async function main(ns) {
    if(ns.getHostname()!=='home'){ns.tprint('BAF Updater: run on home');return;}
    if(ns.ps('home').some(p=>p.pid!==ns.pid && /^(Tools\/(Installer|Updater|Rollback)\/)/.test(p.filename.replace(/^\//,'')))) {ns.tprint('BAF package operation already running');return;}
    const flags=ns.flags([['ref','main'],['apply',false],['check',false],['live',false]]);
    if(flags._.length || (flags.apply&&flags.check)){ns.tprint('Usage: run /Tools/Updater/updater.js [--check | --apply] [--ref main]');return;}
    const p=createProgress(ns,flags.apply?'framework update':'update check',{mutation:flags.apply,live:flags.live});
    try {const r=await update(ns,{ref:flags.ref,apply:flags.apply,progress:p.report});p.done(!r.paths.length?'Already up to date':`${r.version}: ${r.changed} changed, ${r.added} added${flags.apply?' (applied)':' (available)'}`);for(const f of r.files)ns.tprint(formatUpdateFile(f,flags.apply));if(r.journal)ns.tprint(`${colorize('Backup:','mutedCyan')} ${colorize(r.journal,'mutedGray')}`);}
    catch(e){p.fail(e);}
}
