import {statusTone} from './presentation.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
import {theme} from './theme.js';
import {VERSION} from '../Version/version.js';
import {parseConsole,moduleRows} from './console-model.js';
import {readState,isLocked} from '../State/state.js';
import {fullSession} from '../Resources/engine.js';
import {inventory} from '../Supervisor/system.js';
import {inspectHealth} from '../Diagnostics/health.js';
import {capabilityInfo} from './control.js';
export const parseShell=parseConsole;
const local=['version','status','health','performance','modules','capabilities'];
const quick=['status','health','performance','modules','capabilities'];
const help='version · status · health · performance · modules · capabilities · programs · backdoor · darknet · ipvgo · progression · infiltration · update --check · rollback --list · dashboard · clear · exit';
const norm=s=>s.replace(/^\//,'');
function Shell({bridge}){
 const h=React.createElement,[line,setLine]=React.useState(''),[rows,setRows]=React.useState([{kind:'info',message:'BAF control console ready. Type help.'}]);
 const history=React.useRef([]),cursor=React.useRef(0),bottom=React.useRef(null),input=React.useRef(null);
 React.useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[rows]);
 React.useEffect(()=>{bridge.mounted=true;bridge.publish=(kind,message)=>setRows(old=>kind==='clear'?[]:[...old,{kind,message}].slice(-600));return()=>{bridge.mounted=false;bridge.publish=null;};},[bridge]);
 const run=value=>{if(!value.trim())return;history.current.push(value);cursor.current=history.current.length;setLine('');setRows(old=>[...old,{kind:'command',message:value}].slice(-600));bridge.queue.push(value);input.current?.focus();};
 const colors={info:theme.accent,success:theme.success,warning:theme.warning,error:theme.error,command:theme.accent,detail:theme.text};
 const icons={info:'ℹ',success:'✔',warning:'⚠',error:'✖',command:'BAF >',detail:'  '};
 const btn=(label,action)=>h('button',{key:label,onClick:action,type:'button',style:{background:theme.panel,color:theme.accent,border:`1px solid ${theme.border}`,borderRadius:5,padding:'9px 14px',font:'inherit',cursor:'pointer'}},label);
 return h('main',{style:{padding:24,background:theme.background,color:theme.text,fontFamily:'monospace',minHeight:'100%'}},h('header',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}},h('div',null,h('h1',{style:{margin:'0 0 8px',color:theme.accent}},'BAF / Control Console'),h('span',{style:{color:theme.muted}},`v${VERSION} · HOME · Read-only session`)),btn('Dashboard',()=>run('dashboard'))),h('nav',{style:{display:'flex',gap:8,flexWrap:'wrap',margin:'24px 0 12px'}},...quick.map(k=>btn(k,()=>run(k))),btn('Clear',()=>run('clear'))),h('section',{style:{border:`1px solid ${theme.border}`,borderRadius:8,overflow:'hidden',background:'#0b100d'}},h('div',{style:{padding:'10px 14px',background:theme.panel,color:theme.muted}},'● SESSION OUTPUT  /  Local reports'),h('div',{role:'log',style:{whiteSpace:'pre-wrap',height:'48vh',overflowY:'auto',padding:16}},...rows.map((r,i)=>h('div',{key:i,style:{padding:r.kind==='command'?'12px 0 4px':'3px 0',color:colors[r.kind]??theme.text,overflowWrap:'anywhere'}},h('span',{style:{fontWeight:'bold',marginRight:10}},icons[r.kind]),r.message)),h('div',{ref:bottom})),h('form',{onSubmit:e=>{e.preventDefault();run(line);},style:{display:'flex',gap:10,alignItems:'center',padding:14,borderTop:`1px solid ${theme.border}`}},h('label',{htmlFor:'baf-shell-input',style:{color:theme.success,fontWeight:'bold'}},'BAF >'),h('input',{ref:input,id:'baf-shell-input',value:line,autoFocus:true,placeholder:'Enter command…',onChange:e=>setLine(e.target.value),onKeyDown:e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cursor.current=Math.max(0,Math.min(history.current.length,cursor.current+(e.key==='ArrowUp'?-1:1)));setLine(history.current[cursor.current]??'');}if(e.key==='Tab'){const matches=[...local,...quick,'dashboard','help','clear','exit'].filter(k=>k.startsWith(line));const unique=[...new Set(matches)];if(line&&unique.length===1){e.preventDefault();setLine(unique[0]);}}},style:{flex:1,minWidth:0,background:theme.panel,color:theme.text,border:`1px solid ${theme.border}`,padding:10,font:'inherit'}}),h('button',{type:'submit',style:{background:theme.accent,color:theme.background,border:0,borderRadius:4,padding:'10px 22px',font:'inherit',fontWeight:'bold'}},'Run'))),h('p',{style:{color:theme.muted}},'↑ ↓ History · Tab Complete · Enter Run · External checks report to game Terminal.'));
}
export function report(ns,command,emit){
 if(command==='version'){emit('success','BAF v'+VERSION);return;}
 const caps=collectCapabilities(ns);
 if(command==='capabilities'){emit('info',`BitNode ${caps.currentNode??'?'}`);for(const [k,v] of Object.entries(caps.flags))emit(v===true?'success':v===false?'warning':'info',`${k}: ${v===true?'AVAILABLE':v===false?'LOCKED':'UNKNOWN'} — ${capabilityInfo[k]?.join(' / ')??''}`);return;}
 const rows=inventory(ns),profile=readState(ns,'system-profile');
 if(command==='health'){const r=inspectHealth(rows,profile,caps,fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)));emit(r.healthy?'success':'warning',r.healthy?'Process health check passed':'System requires inspection');emit('detail',`Supervisors: ${r.supervisors} · Legacy: ${r.legacy} · Conflict: ${r.conflict?'YES':'NO'} · Paused: ${r.paused?'YES':'NO'}`);if(r.missing.length)emit('warning','Missing: '+r.missing.join(', '));if(r.duplicates.length)emit('warning','Duplicate managed services: '+r.duplicates.join(', '));emit('info','Income throughput not verified.');return;}
 if(command==='performance'){const hosts=ns.cloud.getServerNames();let max=0,used=0;for(const host of hosts){max+=ns.getServerMaxRam(host);used+=ns.getServerUsedRam(host);}emit('info',`${hosts.length} cloud hosts · RAM ${max? (100*used/max).toFixed(2):'0'}% · ${rows.filter(p=>hosts.includes(p.host)&&norm(p.filename)==='Worker/Batch/batch-worker.js').length} batch workers`);for(const host of hosts)emit('detail',`${host}: ${rows.filter(p=>p.host===host).length} processes · RAM ${ns.getServerMaxRam(host)?(100*ns.getServerUsedRam(host)/ns.getServerMaxRam(host)).toFixed(2):'0'}%`);return;}
 emit('info',`Profile: ${profile.status} · Network processes: ${rows.length}`);for(const m of moduleRows(rows,profile,caps).filter(m=>command==='modules'||m.kind!=='manual'))emit(statusTone(m.status)==='success'?'success':statusTone(m.status)==='warning'?'warning':statusTone(m.status)==='accent'?'info':'detail',`${m.id}: ${m.status}${m.reason?' — '+m.reason:''}`);
}
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('BAF Shell requires home');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&norm(p.filename)===norm(ns.getScriptName())))return ns.tprint('BAF Shell already running');
 const bridge={mounted:false,publish:null,queue:[]};ns.ui.renderPage(React.createElement(Shell,{bridge}));for(let i=0;i<20&&!bridge.mounted;i++)await ns.sleep(100);
 while(bridge.mounted){const line=bridge.queue.shift();if(line!==undefined){const p=parseShell(line),emit=(k,m)=>bridge.publish?.(k,m);try{if(!p)emit('error','Unsupported command or unsafe arguments. Type help.');else if(p.command==='help')emit('info',help);else if(p.command==='clear')emit('clear','');else if(p.command==='exit'){emit('info','Session closed. Select Terminal from the game menu.');return;}else if(local.includes(p.command))report(ns,p.command,emit);else{const pid=ns.exec('/Core/Commands/commands.js','home',1,p.command,...p.args);emit(pid?'info':'error',pid?`External command dispatched (PID ${pid}); result in game Terminal.`:'Unable to launch command. Check RAM and running tools.');if(pid&&p.command==='dashboard')return;}}catch(e){emit('error',String(e));}}await ns.sleep(100);}
}
