export const BASE = 'https://raw.githubusercontent.com/HardCoderMan/bitburner-automation-framework';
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
export async function install(ns,{ref='main',check=false,setup=false}={}) {
    if(!/^(?:main|[0-9a-f]{40}|v[0-9]+\.[0-9]+\.[0-9]+(?:-(?:alpha|beta|rc)\.[0-9]+)?)$/.test(ref)) throw Error('Invalid ref');
    const tmp=`/BAF/install-${ns.pid}.txt`, base=`${BASE}/${ref}`;
    async function fetch(path) {
        if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');
        if(!await ns.wget(`${base}/${path}`,tmp,'home')) throw Error(`Download failed: ${path}`);
        return ns.read(tmp);
    }
    const created=[];
    try {
        const m=validateManifest(JSON.parse(await fetch('manifest.json')));
        const pending=[];
        const tools=['Tools/Updater/updater.js','Tools/Rollback/rollback.js'];
        if(setup && (!Array.isArray(m.tools) || m.tools.length!==tools.length || tools.some(path=>m.tools.filter(f=>f?.path===path && /^[0-9a-f]{8}$/.test(f.checksum)).length!==1))) throw Error('Missing or invalid release tools');
        const entries=setup?[...m.files,...m.tools]:m.files;
        for(const f of entries) {
            const path='/'+f.path, text=await fetch(f.path);
            if(checksum(text)!==f.checksum) throw Error(`Checksum mismatch: ${path}`);
            if(ns.fileExists(path,'home')) {
                if(ns.read(path)!==text) throw Error(`Existing file differs: ${path}; use future updater`);
            } else pending.push({path,text});
        }
        if(!check) for(const f of pending) {
            if(ns.fileExists(f.path,'home')) throw Error(`File appeared: ${f.path}`);
            created.push(f);
            await ns.write(f.path,f.text,'w');
            if(!ns.fileExists(f.path,'home') || ns.read(f.path)!==f.text) throw Error(`Write verification failed: ${f.path}`);
        }
        return {version:m.version,files:entries.length,missing:pending.length,check};
    } catch(e) {
        for(const f of created.reverse()) if(ns.fileExists(f.path,'home') && ns.read(f.path)===f.text) ns.rm(f.path,'home');
        throw e;
    } finally {if(ns.fileExists(tmp,'home')) ns.rm(tmp,'home');}
}
export async function main(ns) {
    if(ns.getHostname()!=='home') {ns.tprint('BAF Installer: run on home');return;}
    if(ns.ps('home').some(p=>p.pid!==ns.pid && p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,''))) {ns.tprint('BAF Installer already running');return;}
    const flags=ns.flags([['ref','main'],['check',false],['setup',false]]);
    if(flags._.length) {ns.tprint('Usage: run /Tools/Installer/installer.js [--check] [--ref main]');return;}
    try {const r=await install(ns,{ref:flags.ref,check:flags.check,setup:flags.setup});ns.tprint(`BAF ${r.version} | ${r.check?'CHECK':'INSTALLED'} | ${r.files} verified | ${r.missing} ${r.check?'missing':'added'} | no services started`);
        if(flags.setup&&!flags.check){for(const [name,value] of Object.entries({baf:"home; run /Core/Commands/commands.js", "find-server":"home; run /Core/Commands/commands.js find-server"})){const prior=ns.ui.getAllAliases().get(name);if(!prior)ns.ui.alias(name,value,false);const actual=ns.ui.getAllAliases().get(name);ns.tprint(`${name}: ${actual?.substitution===value&&!actual.isGlobal?"ready":"alias conflict; use full script path"}`);}}
    }
    catch(e){ns.tprint(`BAF INSTALL ERROR | ${String(e)}`);}
}
