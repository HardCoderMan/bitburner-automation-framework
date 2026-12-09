export const BASE = 'https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework';
export function checksum(text) {
    let h = 2166136261;
    for (let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619);
    return (h>>>0).toString(16).padStart(8,'0');
}
export function validateManifest(m) {
    if (m?.schema!==1 || typeof m.version!=='string' || !Array.isArray(m.files) || !m.files.length || m.files.length>500) throw Error('Invalid manifest');
    const seen=new Set();
    for(const f of m.files) {
        if(typeof f?.path!=='string' || !/^(Core|Manager|Booster|Worker|Analyzer)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.js$/.test(f.path) || seen.has(f.path) || !/^[0-9a-f]{8}$/.test(f.checksum)) throw Error('Invalid file entry');
        seen.add(f.path);
    }
    return m;
}
export async function install(ns,{ref='main',check=false,setup=false,onProgress=()=>{}}={}) {
    if(!/^(?:main|[0-9a-f]{40}|v[0-9]+\.[0-9]+\.[0-9]+(?:-(?:alpha|beta|rc)\.[0-9]+)?)$/.test(ref)) throw Error('Invalid ref');
    const tmp=`/BAF/install-${ns.pid}.txt`, base=`${BASE}/${ref}`;
    async function fetch(path) {
        if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');
        if(!await ns.wget(`${base}/${path}`,tmp,'home')) throw Error(`Download failed: ${path}`);
        return ns.read(tmp);
    }
    const created=[];
    const progress=(phase,done,total)=>{try{onProgress({phase,done,total});}catch{/* presentation must not affect the transaction */}};
    try {
        const m=validateManifest(JSON.parse(await fetch('manifest.json')));
        const pending=[];
        const tools=['Tools/Updater/updater.js','Tools/Rollback/rollback.js'];
        if(setup && (!Array.isArray(m.tools) || m.tools.length!==tools.length || tools.some(path=>m.tools.filter(f=>f?.path===path && /^[0-9a-f]{8}$/.test(f.checksum)).length!==1))) throw Error('Missing or invalid release tools');
        const entries=setup?[...m.files,...m.tools]:m.files;
        let verified=0;progress('VERIFYING',0,entries.length);
        for(const f of entries) {
            const path='/'+f.path, text=await fetch(f.path);
            if(checksum(text)!==f.checksum) throw Error(`Checksum mismatch: ${path}`);
            if(ns.fileExists(path,'home')) {
                if(ns.read(path)!==text) throw Error(`Existing file differs: ${path}; use future updater`);
            } else pending.push({path,text});
            verified++;if(verified%10===0||verified===entries.length)progress('VERIFYING',verified,entries.length);
        }
        if(!check)progress('INSTALLING',0,pending.length);
        if(!check) for(const f of pending) {
            if(ns.fileExists(f.path,'home')) throw Error(`File appeared: ${f.path}`);
            created.push(f);
            await ns.write(f.path,f.text,'w');
            if(!ns.fileExists(f.path,'home') || ns.read(f.path)!==f.text) throw Error(`Write verification failed: ${f.path}`);
            if(created.length%10===0||created.length===pending.length)progress('INSTALLING',created.length,pending.length);
        }
        return {version:m.version,files:entries.length,missing:pending.length,check};
    } catch(e) {
        for(const f of created.reverse()) if(ns.fileExists(f.path,'home') && ns.read(f.path)===f.text) ns.rm(f.path,'home');
        throw e;
    } finally {if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');}
}

// An explicit --start only starts a newly installed, idle Home. Spawn
// replaces the installer, so an 8 GB bootstrap need not fit alongside it.
export function setupStartPlan({installed,missing,total,processes,pid,max,used,current,next}){
    if(!installed||!Number.isSafeInteger(total)||total<=0||missing!==total)return 'fresh installation required';
    if(!Array.isArray(processes)||processes.length!==1||processes[0]?.pid!==pid)return 'Home is not idle';
    if(![max,used,current,next].every(Number.isFinite)||max<=0||current<=0||next<=0||used<current-1e-6||used>max+1e-6||max-used+current+1e-6<next)return 'insufficient or unknown RAM';
    return null;
}
export async function main(ns) {
    if(ns.getHostname()!=='home') {ns.tprint('BAF Installer: run on home');return;}
    if(ns.ps('home').some(p=>p.pid!==ns.pid && p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,''))) {ns.tprint('BAF Installer already running');return;}
    const flags=ns.flags([['ref','main'],['check',false],['setup',false],['start',false]]);
    if(flags._.length||flags.start&&(!flags.setup||flags.check)) {ns.tprint('Usage: run /Tools/Installer/installer.js [--setup] [--check OR --start] [--ref main]');return;}
    let r;
    try {
        ns.tprint('BAF SETUP | Fetching manifest and verifying files; no player actions during installation');
        r=await install(ns,{ref:flags.ref,check:flags.check,setup:flags.setup,onProgress:({phase,done,total})=>ns.tprint('BAF SETUP | '+phase+' '+done+'/'+total)});
        ns.tprint('BAF '+r.version+' | '+(r.check?'CHECK PASS':'INSTALLED')+' | '+r.files+' verified | '+r.missing+' '+(r.check?'to install (preview only)':'added')+' | no services started');
        if(flags.setup&&!flags.check){
            for(const [name,value] of Object.entries({baf:"home; run /Core/Commands/commands.js", "find-server":"home; run /Core/Commands/commands.js find-server"})){
                const prior=ns.ui.getAllAliases().get(name);if(!prior)ns.ui.alias(name,value,false);
                const actual=ns.ui.getAllAliases().get(name);ns.tprint(name+': '+(actual?.substitution===value&&!actual.isGlobal?"ready":"alias conflict; use full script path"));
            }
        }
    } catch(e){ns.tprint('BAF INSTALL ERROR | '+String(e));return;}
    if(!flags.setup||flags.check)return;
    const bootstrap='/Core/Bootstrap/bootstrap.js';
    if(!flags.start){ns.tprint('BAF READY | run '+bootstrap+' (no automatic spending)');return;}
    try{
        const reason=setupStartPlan({installed:!r.check,missing:r.missing,total:r.files,processes:ns.ps('home'),pid:ns.pid,max:ns.getServerMaxRam('home'),used:ns.getServerUsedRam('home'),current:ns.getScriptRam(ns.getScriptName(),'home'),next:ns.getScriptRam(bootstrap,'home')});
        if(reason){ns.tprint('BAF INSTALLED | Auto-start skipped: '+reason+'; run '+bootstrap+' when appropriate');return;}
        ns.tprint('BAF READY | Starting bootstrap (no automatic spending). Verify BAF bootstrap active in terminal.');
        return ns.spawn(bootstrap,{threads:1,spawnDelay:0});
    }catch(e){ns.tprint('BAF INSTALLED | Auto-start failed: '+String(e)+'; run '+bootstrap+' when appropriate');}
}
