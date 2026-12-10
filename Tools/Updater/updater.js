import {collectCapabilities} from '../../Core/Capabilities/capabilities.js';
import {sameManagerEntry} from '../../Core/Resources/advanced-entrypoints.js';
import {REMOTE_ADVICE_BROKER,REMOTE_ADVICE_JOB} from '../../Core/Resources/module-placement.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {ADMISSION_KEY,waitingRam} from '../../Core/Supervisor/admission-status.js';
function inventory(ns){const q=['home'],seen=new Set(q);for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}try{for(const h of ns.cloud.getServerNames())seen.add(h);}catch{}return [...seen].filter(h=>ns.hasRootAccess(h)).flatMap(host=>ns.ps(host).map(p=>({...p,host,filename:p.filename.replace(/^\//,'')})));}
const SUP='Core/Supervisor/supervisor.js';
const WATCHDOG='Core/Supervisor/watchdog.js';
const workers=['Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Share/share-ram.js','Worker/Contract/contract-job.js',REMOTE_ADVICE_JOB];
const managed=p=>p.filename===SUP||p.filename===REMOTE_ADVICE_BROKER||MODULES.some(m=>m.kind!=='manual'&&sameManagerEntry(m.script,p.filename))||workers.includes(p.filename);
const framework=p=>/^(Core|Manager|Worker|Booster|Analyzer)\//.test(p.filename);
export function planMaintenance(processes,profile){
 const owned=processes.filter(managed), supervisors=owned.filter(p=>p.filename===SUP);
 if(processes.some(p=>framework(p)&&!managed(p)))throw Error('Close manual BAF tools, dashboard, shell and boosters before updating');
 if(processes.some(p=>/^(startup|root-manager|scheduler|cloud-manager|cloud-batch-manager|worker|batch-loop|batch-worker|stock-manager|hacknet-manager|home-share-manager|share-ram|rep-booster|hacker-booster|contract-solver|note-scanner)\.js$/.test(p.filename)))throw Error('Legacy processes active; stop or migrate first');
 if(!owned.length)return {resume:false,groups:[]};
 if(supervisors.length!==1||!supervisors[0].args?.includes('--managed')||profile.status!=='active'||!profile.data?.enabled)throw Error('Unmanaged or incomplete system; stop it manually before updating');
 return {resume:true,groups:[supervisors,owned.filter(p=>p.filename!==SUP&&!workers.includes(p.filename)),owned.filter(p=>p.filename==='Worker/Batch/batch-loop.js'),owned.filter(p=>workers.includes(p.filename)&&p.filename!=='Worker/Batch/batch-loop.js')]};
}
export function pauseForUpdate(ns){
 if(fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))throw Error('Safety lock active');
 const plan=planMaintenance(inventory(ns),readState(ns,'system-profile'));
 if(!plan.resume)return false;
 // Stop the independent recovery process before its protected Supervisor.
 for(const p of inventory(ns).filter(p=>p.filename===WATCHDOG))if(ns.isRunning(p.pid)&&!ns.kill(p.pid))throw Error('Unable to stop Supervisor Watchdog; update not applied');
 for(let i=0;i<4;i++){
  // Re-scan after stopping producers so newly created workers cannot escape.
  const group=inventory(ns).filter(managed).filter(p=>i===0?p.filename===SUP:i===1?p.filename!==SUP&&!workers.includes(p.filename):i===2?p.filename==='Worker/Batch/batch-loop.js':workers.includes(p.filename));
  for(const p of group)if(ns.isRunning(p.pid)&&!ns.kill(p.pid))throw Error(`Unable to stop ${p.filename} (${p.pid}); run baf restart after inspection`);
 }
 if(inventory(ns).some(p=>framework(p)))throw Error('BAF process still active; update not applied');
 return true;
}
export async function resumeAfterUpdate(ns){
 const profile=readState(ns,'system-profile');
 if(profile.status!=='active'||!profile.data?.enabled)throw Error('Saved system profile unavailable; run baf start after inspection');
 if(inventory(ns).some(managed))throw Error('BAF already running; inspect baf status');
 const pid=ns.exec(SUP,'home',1,'--managed');
 if(!pid)throw Error('Update installed; Supervisor launch failed. Run baf start');
 await ns.sleep(5000);
 if(!ns.isRunning(pid))throw Error('Update installed; Supervisor exited. Run baf doctor');
 return pid;
}
// A fresh, PID-bound supervisor admission record can explain optional services
// deferred by RAM. Never excuse missing primary hacking or a real launch failure.
export function classifyResumedServices(profile,caps,running,admission,pid,now=Date.now()){
 if(profile.status!=='active'||!profile.data?.enabled)throw Error('Saved profile unavailable after restart');
 const processes=running.map(p=>({...p,host:'home',filename:p.filename.replace(/^\//,'')}));
 const supervisors=processes.filter(p=>p.filename===SUP);
 if(supervisors.length!==1||supervisors[0].pid!==pid||!supervisors[0].args?.includes('--managed'))throw Error('Managed Supervisor identity mismatch after restart');
 const waiting=waitingRam(admission,processes,now);
 const missing=MODULES.filter(m=>m.kind==='service'&&profile.data.enabled[m.id]&&(m.requires??[]).every(k=>caps.flags[k]===true)&&!processes.some(p=>p.filename===m.script)).map(m=>m.id);
 const duplicates=MODULES.filter(m=>m.kind==='service'&&processes.filter(p=>p.filename===m.script).length>1).map(m=>m.id);
 if(duplicates.length)throw Error('Duplicate services after restart: '+duplicates.join(', '));
 const deferred=missing.filter(id=>id!=='hacking'&&waiting.includes(id));
 const unexpected=missing.filter(id=>!deferred.includes(id));
 if(unexpected.length)throw Error('Supervisor resumed but eligible services missing: '+unexpected.join(', ')+'; inspect baf health');
 return {deferred};
}
export function verifyResumedServices(ns,pid){
 return classifyResumedServices(readState(ns,'system-profile'),collectCapabilities(ns),ns.ps('home'),readState(ns,ADMISSION_KEY),pid);
}


import {colorize} from '../../Core/Logger/colors.js';
import {createProgress} from '../../Core/UI/progress.js';
import { BASE, checksum, validateManifest } from '../Installer/installer.js';
// Avoid stale branch manifests; immutable SHA/tag downloads keep their canonical URL.
export function updateDownloadUrl(ref,path,pid,now=Date.now()){
 return `${BASE}/${ref}/${path}${ref==='main'&&path==='manifest.json'?'?baf='+encodeURIComponent(String(now)+'-'+String(pid)):''}`;
}
export const UPDATE_PREFIX = '/BAF/update-journal-';
const managedPath = p => /^(Core|Manager|Booster|Worker|Analyzer)\//.test(p.replace(/^\//,''));
export function assertStopped(ns) {
    const seen = new Set(['home']), queue = ['home'];
    for (let i=0;i<queue.length;i++) {
        const host=queue[i];
        for(const next of ns.scan(host)) if(!seen.has(next)){seen.add(next);queue.push(next);}
        if(ns.ps(host).some(p=>managedPath(p.filename))) throw Error(`Stop BAF processes first: ${host}`);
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
export async function update(ns,{ref='main',apply=false, progress=()=>{}, beforeApply=()=>{}}={}) {
    if(!/^(?:main|[0-9a-f]{40}|v[0-9]+\.[0-9]+\.[0-9]+(?:-(?:alpha|beta|rc)\.[0-9]+)?)$/.test(ref)) throw Error('Invalid ref');
    for(const path of ns.ls('home','update-journal-').filter(p=>p.replace(/^\//,'').startsWith('BAF/update-journal-'))) {
        let j; try {j=JSON.parse(ns.read(path));}catch {throw Error(`Unreadable journal: ${path}`);}
        if(!['committed','restored'].includes(j.status)) throw Error(`Unfinished update: ${path}`);
    }
    const tmp=`/BAF/update-download-${ns.pid}.txt`;
    async function fetch(path) {
        if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');
        if(!await ns.wget(updateDownloadUrl(ref,path,ns.pid),tmp,'home')) throw Error(`Download failed: ${path}`);
        return ns.read(tmp);
    }
    try {
        progress('Fetching manifest');
        const manifest=validateManifest(JSON.parse(await fetch('manifest.json'))), entries=[],verified=[];
        let done=0;
        for(const f of manifest.files) {
            const path='/'+f.path, after=await fetch(f.path);
            if(checksum(after)!==f.checksum) throw Error(`Checksum mismatch: ${path}`);
            verified.push({path,checksum:f.checksum});
            const before=ns.fileExists(path,'home')?ns.read(path):null;
            if(before!==after) entries.push({path,before,after});
            progress('Downloading and verifying',++done,manifest.files.length);
        }
        const result={version:manifest.version,ref,changed:entries.filter(e=>e.before!==null).length,added:entries.filter(e=>e.before===null).length,paths:entries.map(e=>e.path),files:entries.map(e=>({path:e.path,kind:e.before===null?'added':'changed'}))};
        if(!apply || !entries.length) return result;
        await beforeApply();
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
            for(const f of verified)if(!ns.fileExists(f.path,'home')||checksum(ns.read(f.path))!==f.checksum)throw Error(`Post-update verification failed: ${f.path}`);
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
    const flags=ns.flags([['ref','main'],['apply',false],['check',false],['live',true]]);
    if(flags._.length || (flags.apply&&flags.check)){ns.tprint('Usage: run /Tools/Updater/updater.js [--check | --apply] [--ref main]');return;}
    const p=createProgress(ns,flags.apply?'framework update':'update check',{mutation:flags.apply,live:flags.live});
    let paused=false,committed=null;
    try {
        const r=await update(ns,{ref:flags.ref,apply:flags.apply,progress:p.report,beforeApply:()=>{p.report('Pausing managed services');paused=pauseForUpdate(ns);}});
        if(r.journal){committed=r;ns.tprint('BAF SOURCE COMMITTED | '+r.version+' | '+r.changed+' changed, '+r.added+' added');ns.tprint(colorize('Backup:','mutedCyan')+' '+colorize(r.journal,'mutedGray'));}
        let deferred=[];
        if(paused){
            p.report('Restarting Supervisor');
            const pid=await resumeAfterUpdate(ns);
            ({deferred}=verifyResumedServices(ns,pid));
            ns.tprint('BAF Supervisor resumed (PID '+pid+') with saved profile; '+(deferred.length?'core services verified; WAITING RAM: '+deferred.join(', '):'eligible services verified'));
        }
        p.done(!r.paths.length?'Already up to date ('+r.version+', ref '+r.ref+')':r.version+': '+r.changed+' changed, '+r.added+' added'+(flags.apply?' (applied)':' (available)')+(deferred.length?' | CAPACITY LIMITED':''));
        for(const f of r.files)ns.tprint(formatUpdateFile(f,flags.apply));
    }catch(e){
        p.fail(e);
        if(committed)ns.tprint('BAF SOURCE COMMITTED | '+committed.version+' | resume verification failed; inspect baf health / baf rollback --list. Do not blindly restart or reapply.');
        else if(paused)ns.tprint('BAF maintenance interrupted before source commit; inspect baf status and rollback history before restarting.');
    }
}
