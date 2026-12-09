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

// The installer is standalone on an empty Home. Do not import the runtime
// logger or UI here. Rendering is optional and never controls installation.
export const SETUP_LOGO=[
 ' ____       _       _____',
 '| __ )     / \\     |  ___|',
 '|  _ \\    / _ \\    | |_',
 '| |_) |  / ___ \\   |  _|',
 '|____/  /_/   \\_\\  |_|'
].join('\n');
const setupColors={accent:'#00afaf',green:'#00af5f',muted:'#94a398',yellow:'#d7af5f',red:'#d75f5f',text:'#c4d0c6'};
export function setupProgress({phase,done,total},elapsedMs=0){
 const known=Number.isSafeInteger(done)&&Number.isSafeInteger(total)&&total>=0&&done>=0&&done<=total;
 const percent=known?(total===0?100:Math.floor(100*done/total)):null;
 return {phase,done:known?done:null,total:known?total:null,percent,elapsedMs:Math.max(0,Number.isFinite(elapsedMs)?elapsedMs:0)};
}
function setupStore(initial){
 let value=initial;const listeners=new Set();
 return {get:()=>value,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},set(next){value=next;for(const fn of listeners){try{fn();}catch{}}}};
}
function SetupPanel({store}){
 const h=React.createElement,c=setupColors;
 const [d,setData]=React.useState(store.get);
 React.useEffect(()=>{const off=store.subscribe(()=>setData(store.get()));setData(store.get());return off;},[store]);
 const bar=(label,entry)=>h('div',{key:label,style:{margin:'12px 0'}},
  h('div',{style:{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}},h('span',null,label),h('span',{style:{color:c.accent}},entry?.percent==null?'Pending':entry.percent+'% · '+entry.done+'/'+entry.total)),
  h('div',{role:'progressbar','aria-label':label,'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':entry?.percent??undefined,style:{height:9,background:'#34453a',borderRadius:3,marginTop:5,overflow:'hidden'}},h('div',{style:{width:(entry?.percent??0)+'%',height:'100%',background:c.green}})));
 return h('div',{style:{boxSizing:'border-box',maxWidth:680,width:'100%',padding:16,margin:'8px 0',border:'1px solid #34453a',borderRadius:6,background:'#101410',color:c.text,fontFamily:'monospace'}},
  h('pre',{style:{color:c.accent,fontWeight:'bold',margin:'0 0 8px',whiteSpace:'pre',overflowX:'auto'}},SETUP_LOGO),
  h('div',{style:{fontSize:15,fontWeight:'bold'}},'BITBURNER AUTOMATION FRAMEWORK'),
  h('div',{style:{color:c.muted,marginBottom:14}},'BAF SETUP  /  by Soner Taşcı'),
  h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}},h('span',{style:{fontWeight:'bold',color:d.status==='error'?c.red:d.status==='done'?c.green:c.yellow}},d.title),h('span',{style:{color:c.muted}},(d.elapsedMs/1000).toFixed(1)+'s')),
  bar('01  Download & verify',d.verify),
  d.check?null:bar('02  Install files',d.install),
  h('div',{style:{borderTop:'1px solid #34453a',paddingTop:12,marginTop:12,overflowWrap:'anywhere'}},d.message),
  ...d.details.map((line,i)=>h('div',{key:i,style:{color:c.muted,marginTop:5,overflowWrap:'anywhere'}},line)));
}
export function createSetupDisplay(ns,{check=false}={}){
 const start=Date.now(),initial={check,status:'running',title:'Preparing setup',message:'Fetching release manifest',details:[],elapsedMs:0,verify:null,install:null};
 const store=setupStore(initial);let raw=false,finished=false,lastPhase='',lastQuarter=-1;
 const plain=(s,code='36')=>{try{ns.tprint('\x1b['+code+'m'+s+'\x1b[0m');}catch{}};
 const update=patch=>store.set({...store.get(),...patch,elapsedMs:Date.now()-start});
 try{
  if(typeof React==='undefined'||typeof React.useState!=='function'||typeof React.useEffect!=='function'||typeof ns.tprintRaw!=='function')throw Error('terminal UI unavailable');
  ns.tprintRaw(React.createElement(SetupPanel,{store}));raw=true;
 }catch{plain(SETUP_LOGO+'\nBITBURNER AUTOMATION FRAMEWORK | BAF SETUP\nby Soner Taşcı');}
 const finish=(status,title,message,details=[])=>{
  if(finished)return;finished=true;update({status,title,message,details});
  if(!raw){plain(title+' | '+message,status==='error'?'31':'32');for(const line of details)plain(line,'90');}
 };
 if(raw&&typeof ns.atExit==='function'){try{ns.atExit(()=>{if(!finished)finish('error','INTERRUPTED','Setup stopped before completion. Inspect files before retrying.');});}catch{}}
 return {
  report(event){
   if(finished)return;const entry=setupProgress(event,Date.now()-start),verify=entry.phase==='VERIFYING';
   update({title:verify?'VERIFYING RELEASE':'INSTALLING FILES',message:verify?'Downloading and checking file integrity':'Writing verified files',...(verify?{verify:entry}:{install:entry})});
   const quarter=entry.percent===null?-1:Math.floor(entry.percent/25);
   if(!raw&&(lastPhase!==entry.phase||quarter!==lastQuarter||entry.percent===100)){
    lastPhase=entry.phase;lastQuarter=quarter;
    const n=entry.percent===null?0:Math.floor(entry.percent/5);
    plain(entry.phase+' ['+'='.repeat(n)+'.'.repeat(20-n)+'] '+(entry.percent??'?')+'% ('+entry.done+'/'+entry.total+')');
   }
  },
  done(title,message,details){finish('done',title,message,details);},
  fail(message,details){finish('error','SETUP ERROR',String(message),details);}
 };
}
export async function main(ns) {
    if(ns.getHostname()!=='home') {ns.tprint('BAF Installer: run on home');return;}
    if(ns.ps('home').some(p=>p.pid!==ns.pid && /^(Tools\/(?:Installer|Updater|Rollback)\/)/.test(p.filename.replace(/^\//,'')))) {ns.tprint('BAF package operation already running');return;}
    const flags=ns.flags([['ref','main'],['check',false],['setup',false],['start',false]]);
    if(flags._.length||flags.start&&(!flags.setup||flags.check)) {ns.tprint('Usage: run /Tools/Installer/installer.js [--setup] [--check OR --start] [--ref main]');return;}
    const display=createSetupDisplay(ns,{check:flags.check}),details=[];
    let r;
    try{r=await install(ns,{ref:flags.ref,check:flags.check,setup:flags.setup,onProgress:display.report});}
    catch(e){display.fail(e);return;}
    const summary='BAF '+r.version+' | '+r.files+' verified | '+r.missing+' '+(r.check?'to install':'added');
    if(r.check){display.done('CHECK PASS',summary,['Preview only — no files installed or services started.']);return;}
    if(!flags.setup){display.done('INSTALLED',summary,['Runtime only — no services started.']);return;}
    try{
     for(const [name,value] of Object.entries({baf:"home; run /Core/Commands/commands.js", "find-server":"home; run /Core/Commands/commands.js find-server"})){
      const prior=ns.ui.getAllAliases().get(name);if(!prior)ns.ui.alias(name,value,false);
      const actual=ns.ui.getAllAliases().get(name);details.push(name+': '+(actual?.substitution===value&&!actual.isGlobal?"ready":"alias conflict; use full script path"));
     }
    }catch(e){display.done('INSTALLED — ALIAS WARNING',summary,['Alias setup failed: '+String(e),'No services started; use full script path.']);return;}
    const bootstrap='/Core/Bootstrap/bootstrap.js';
    if(!flags.start){display.done('INSTALLATION COMPLETE',summary,[...details,'Next: run '+bootstrap,'No automatic spending.']);return;}
    try{
        const reason=setupStartPlan({installed:!r.check,missing:r.missing,total:r.files,processes:ns.ps('home'),pid:ns.pid,max:ns.getServerMaxRam('home'),used:ns.getServerUsedRam('home'),current:ns.getScriptRam(ns.getScriptName(),'home'),next:ns.getScriptRam(bootstrap,'home')});
        if(reason){display.done('INSTALLED — AUTO-START SKIPPED',summary,[...details,reason,'Next: run '+bootstrap+' when safe']);return;}
        display.done('INSTALLATION COMPLETE',summary,[...details,'Starting bootstrap — no automatic spending.','Verify BAF bootstrap active in terminal.']);
        return ns.spawn(bootstrap,{threads:1,spawnDelay:0});
    }catch(e){ns.tprint('BAF INSTALLED | Auto-start failed: '+String(e)+'; run '+bootstrap+' when appropriate');}
}
