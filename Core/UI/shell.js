import {statusTone,runtimeLabels,usageTone,capacitySummary,hacknetCapacity,HOME_RAM_LIMIT} from './presentation.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
import {ram} from '../Logger/formatter.js';
import {EARLY_HOME_TARGET} from '../Resources/growth-policy.js';
import {theme,focusCss} from './theme.js';
import {About,Attribution} from './about.js';
import {VERSION} from '../Version/version.js';
import {parseConsole,moduleRows,SHELL_COMMANDS,shellHelpDetails} from './console-model.js';
import {readState,isLocked} from '../State/state.js';
import {fullSession} from '../Resources/engine.js';
import {inventory} from '../Supervisor/system.js';
import {ADMISSION_KEY,waitingRam,queuedAdmissions} from '../Supervisor/admission-status.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {RUNTIME_KEY,readRuntimeStatus} from '../Supervisor/runtime-recovery.js';
import {inspectHealth} from '../Diagnostics/health.js';
import {capabilityInfo} from './control.js';
export const parseShell=parseConsole;
const local=['version','status','health','performance','modules','capabilities'];
const quick=['status','health','performance','modules','capabilities'];
const norm=s=>s.replace(/^\//,'');
function Shell({bridge}){
 const h=React.createElement,[line,setLine]=React.useState(''),[rows,setRows]=React.useState([{kind:'info',message:'BAF control console ready. Type help.'}]);
 const [about,setAbout]=React.useState(false);
 const history=React.useRef([]),cursor=React.useRef(0),output=React.useRef(null),input=React.useRef(null);
 React.useEffect(()=>{const el=output.current;if(el)el.scrollTop=rows.at(-1)?.kind==='help'?(el.lastElementChild?.offsetTop??0):el.scrollHeight;},[rows]);
 React.useEffect(()=>{bridge.mounted=true;bridge.publish=(kind,message)=>setRows(old=>kind==='clear'?[]:[...old,{kind,message}].slice(-600));return()=>{bridge.mounted=false;bridge.publish=null;};},[bridge]);
 const run=value=>{if(!value.trim())return;history.current.push(value);cursor.current=history.current.length;setLine('');if(value.trim()==='about'){setAbout(true);return;}setRows(old=>[...old,{kind:'command',message:value}].slice(-600));bridge.queue.push(value);input.current?.focus();};
 const colors={info:theme.accent,success:theme.success,warning:theme.warning,error:theme.error,command:theme.accent,detail:theme.text,capacityHigh:theme.warning,capacityUsed:theme.success,capacityIdle:theme.muted,help:theme.text};
 const icons={info:'ℹ',success:'✔',warning:'⚠',error:'✖',command:'BAF >',detail:'  ',capacityHigh:'  ',capacityUsed:'  ',capacityIdle:'  ',help:''};
 const btn=(label,action)=>h('button',{key:label,onClick:action,type:'button',style:{background:theme.panel,color:theme.accent,border:`1px solid ${theme.border}`,borderRadius:5,padding:'9px 14px',font:'inherit',cursor:'pointer'}},label);
 return h('main',{className:'baf-ui',style:{padding:24,boxSizing:'border-box',height:'calc(100dvh - 16px)',minHeight:320,display:'flex',flexDirection:'column',overflow:'hidden',background:theme.background,color:theme.text,fontFamily:'monospace'}},h('style',null,focusCss),h('header',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}},h('div',null,h('h1',{style:{margin:'0 0 8px',color:theme.accent}},'BAF / Control Console'),h('span',{style:{color:theme.muted}},`v${VERSION} · HOME · Read-only session`)),h('div',{style:{display:'flex',gap:8}},btn('About',()=>setAbout(v=>!v)),btn('Dashboard',()=>run('dashboard')))),about?h('div',{style:{flex:1,minHeight:0,overflowY:'auto',marginTop:16}},h(About,{onClose:()=>setAbout(false)})):h(React.Fragment,null,h('nav',{style:{display:'flex',gap:8,flexWrap:'wrap',margin:'24px 0 12px'}},...quick.map(k=>btn(k,()=>run(k))),btn('Help',()=>run('help')),btn('Clear',()=>run('clear'))),h('section',{style:{border:`1px solid ${theme.border}`,borderRadius:8,overflow:'hidden',background:'#0b100d',display:'flex',flexDirection:'column',flex:1,minHeight:0}},h('div',{style:{padding:'10px 14px',background:theme.panel,color:theme.muted}},'● SESSION OUTPUT  /  Local reports'),h('div',{ref:output,role:'log',style:{position:'relative',whiteSpace:'pre-wrap',flex:1,minHeight:0,overflowY:'auto',padding:16}},...rows.map((r,i)=>h('div',{key:i,style:{padding:r.kind==='command'?'12px 0 4px':'3px 0',color:colors[r.kind]??theme.text,overflowWrap:'anywhere'}},r.kind==='help'&&Array.isArray(r.message)?r.message.map(c=>h('div',{key:c.name,style:{marginBottom:16}},h('div',{style:{color:theme.accent,fontWeight:'bold'}},'• '+c.title),h('div',{style:{marginLeft:22,color:theme.text}},c.description),...c.parameters.map(p=>h('div',{key:p.name,style:{marginLeft:30,color:theme.text}},h('span',{style:{color:theme.warning}},p.label),': '+p.description)),h('div',{style:{marginLeft:22,color:theme.muted}},'Example: ',h('span',{style:{color:theme.success}},c.examples.join(' / '))))):h(React.Fragment,null,h('span',{style:{fontWeight:'bold',marginRight:10}},icons[r.kind]),r.message)))),h('form',{onSubmit:e=>{e.preventDefault();run(line);},style:{display:'flex',gap:10,alignItems:'center',flexShrink:0,padding:14,borderTop:`1px solid ${theme.border}`}},h('label',{htmlFor:'baf-shell-input',style:{color:theme.success,fontWeight:'bold'}},'BAF >'),h('input',{ref:input,id:'baf-shell-input',value:line,autoFocus:true,placeholder:'Enter command…',onChange:e=>setLine(e.target.value),onKeyDown:e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cursor.current=Math.max(0,Math.min(history.current.length,cursor.current+(e.key==='ArrowUp'?-1:1)));setLine(history.current[cursor.current]??'');}if(e.key==='Tab'){const matches=SHELL_COMMANDS.map(c=>c.name).filter(k=>k.startsWith(line));const unique=[...new Set(matches)];if(line&&unique.length===1){e.preventDefault();setLine(unique[0]);}}},style:{flex:1,minWidth:0,background:theme.panel,color:theme.text,border:`1px solid ${theme.border}`,padding:10,font:'inherit'}}),h('button',{type:'submit',style:{background:theme.accent,color:theme.background,border:0,borderRadius:4,padding:'10px 22px',font:'inherit',fontWeight:'bold'}},'Run')))),h('footer',{style:{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:8,flexShrink:0,marginTop:12,color:theme.muted}},h('small',null,'↑ ↓ History · Tab Complete · Enter Run · External checks report to game Terminal.'),h(Attribution)));
}
export function report(ns,command,emit){
 if(command==='version'){emit('success','BAF v'+VERSION);return;}
 const caps=collectCapabilities(ns);
 if(command==='capabilities'){emit('info',`BitNode ${caps.currentNode??'?'}`);for(const [k,v] of Object.entries(caps.flags))emit(v===true?'success':v===false?'warning':'info',`${k}: ${v===true?'AVAILABLE':v===false?'LOCKED':'UNKNOWN'} — ${capabilityInfo[k]?.join(' / ')??''}`);return;}
 const rows=inventory(ns),profile=readState(ns,'system-profile'),waiting=waitingRam(readState(ns,ADMISSION_KEY),rows);
 if(command==='health'){const r=inspectHealth(rows,profile,caps,maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)),waiting);emit(r.healthy?'success':r.capacityLimited?'info':'warning',r.healthy?'Process health check passed':r.capacityLimited?'Capacity limited; full health pending RAM':'System requires inspection');emit('detail',`Supervisors: ${r.supervisors} · Legacy: ${r.legacy} · Conflict: ${r.conflict?'YES':'NO'} · Paused: ${r.paused?'YES':'NO'}`);if(r.deferred.length)emit('info','WAITING RAM: '+r.deferred.join(', '));if(r.unexpected.length)emit('warning','Missing: '+r.unexpected.join(', '));if(r.duplicates.length)emit('warning','Duplicate managed services: '+r.duplicates.join(', '));const runtime=runtimeLabels(readRuntimeStatus(readState(ns,RUNTIME_KEY),rows));emit(['STALLED','UNAVAILABLE'].includes(runtime.income)?'warning':'info','Income counter: '+runtime.income);emit(['FAILED','BACKOFF'].includes(runtime.admission)?'warning':'info','Admission recovery: '+runtime.admission+' · '+runtime.detail);emit('info','Income throughput not verified.');return;}
 if(command==='performance'){
  const hosts=ns.cloud.getServerNames(),cloud=hosts.map(host=>({host,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host)})),max=cloud.reduce((n,r)=>n+r.max,0),used=cloud.reduce((n,r)=>n+r.used,0);
  const safe=fn=>{try{return fn()??null;}catch{return null;}};
  const summary=capacitySummary(cloud,safe(()=>ns.cloud.getRamLimit()),safe(()=>ns.cloud.getServerLimit()));
  const tone=(u,m)=>({warning:'capacityHigh',success:'capacityUsed',muted:'capacityIdle'})[usageTone(u,m)];
  const ratio=(u,m)=>m>0?(100*u/m).toFixed(2)+'%':'N/A';
  const homeMax=ns.getServerMaxRam('home'),homeUsed=ns.getServerUsedRam('home');
  emit('info',`${hosts.length} cloud hosts · RAM ${ratio(used,max)} · ${rows.filter(p=>hosts.includes(p.host)&&norm(p.filename)==='Worker/Batch/batch-worker.js').length} batch workers`);
  emit('detail',`Cloud slots ${summary.count}/${summary.slots??'N/A'} · min ${ram(summary.min)} · max ${ram(summary.max)} · per-host limit ${ram(summary.limit)} · maxed ${summary.maxed??'N/A'}/${summary.count}${summary.fleetMaxed?' · ALL MAXED':summary.allExistingMaxed?' · All existing maxed':''}`);
  emit(tone(homeUsed,homeMax),`Home: ${ram(homeUsed)} / ${ram(homeMax)} · ${ram(Math.max(0,homeMax-homeUsed))} free · ${homeMax===HOME_RAM_LIMIT?'MAXED':homeMax>=EARLY_HOME_TARGET?'Early target reached':'Early target '+ram(EARLY_HOME_TARGET)} · cap ${ram(HOME_RAM_LIMIT)}`);
  const hn=safe(()=>hacknetCapacity(Array.from({length:ns.hacknet.numNodes()},(_,i)=>ns.hacknet.getNodeStats(i)),safe(()=>ns.hacknet.maxNumNodes())));
  if(hn)emit('detail',`Hacknet: ${hn.count}/${hn.slots===Infinity?'Unlimited':hn.slots??'N/A'} · ${Object.entries(hn.ranges).map(([k,v])=>k+' '+(v?v.join('–'):'N/A')+'/'+(hn.limits?.[k]??'N/A')).join(' · ')} · maxed ${hn.maxed??'N/A'}/${hn.count}${hn.fleetMaxed?' · ALL MAXED':hn.allExistingMaxed?' · All existing maxed':''}`);
  emit('detail','RAM colors indicate capacity pressure: green used, amber >90%, muted idle/unavailable. Not a health verdict.');
  for(const r of cloud)emit(tone(r.used,r.max),`${r.host}: ${rows.filter(p=>p.host===r.host).length} processes · RAM ${ratio(r.used,r.max)} · ${ram(r.used)} / ${ram(r.max)} · ${ram(Math.max(0,r.max-r.used))} free${summary.limit!==null&&r.max===summary.limit?' · MAXED':''}`);
  return;
 }
 emit('info',`Profile: ${profile.status} · Network processes: ${rows.length}`);for(const m of moduleRows(rows,profile,caps,waiting,queuedAdmissions(readState(ns,ADMISSION_KEY),rows)).filter(m=>command==='modules'||m.kind!=='manual'))emit(statusTone(m.status)==='success'?'success':statusTone(m.status)==='warning'?'warning':statusTone(m.status)==='accent'?'info':'detail',`${m.id}: ${m.status}${m.reason?' — '+m.reason:''}`);
}
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('BAF Shell requires home');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&norm(p.filename)===norm(ns.getScriptName())))return ns.tprint('BAF Shell already running');
 const bridge={mounted:false,publish:null,queue:[]};ns.ui.renderPage(React.createElement(Shell,{bridge}));for(let i=0;i<20&&!bridge.mounted;i++)await ns.sleep(100);
 while(bridge.mounted){const line=bridge.queue.shift();if(line!==undefined){const p=parseShell(line),emit=(k,m)=>bridge.publish?.(k,m);try{if(!p)emit('error','Unsupported command or unsafe arguments. Type help.');else if(p.command==='help')emit('help',shellHelpDetails(p.args[0]));else if(p.command==='clear')emit('clear','');else if(p.command==='exit'){emit('info','Session closed. Select Terminal from the game menu.');return;}else if(local.includes(p.command))report(ns,p.command,emit);else{const pid=ns.exec('/Core/Commands/commands.js','home',1,p.command,...p.args);emit(pid?'info':'error',pid?`External command dispatched (PID ${pid}); result in game Terminal.`:'Unable to launch command. Check RAM and running tools.');if(pid&&p.command==='dashboard')return;}}catch(e){emit('error',String(e));}}await ns.sleep(100);}
}
