import {collectCapabilities} from '../Capabilities/capabilities.js';
import {theme} from './theme.js';
import {VERSION} from '../Version/version.js';
export function parseShell(line){
 const [command,...args]=String(line).trim().split(/\s+/);
 const allowed={status:[],capabilities:[],version:[],programs:['--check'],backdoor:['--check'],darknet:['--check'],ipvgo:['--check'],update:['--check'],rollback:['--list','--check']};
 if(command==='help'||command==='dashboard'||command==='exit')return args.length?null:{command,args};
 if(!Object.hasOwn(allowed,command)||args.length>1||args.some(a=>!allowed[command].includes(a)))return null;
 return {command,args:args.length?args:allowed[command].slice(0,1)};
}
function Shell({bridge}){
 const h=React.createElement,[line,setLine]=React.useState(''),[rows,setRows]=React.useState(['BAF Shell — read-only commands. Type help.']);
 const history=React.useRef([]),cursor=React.useRef(0),bottom=React.useRef(null);
 React.useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[rows]);
 React.useEffect(()=>{bridge.mounted=true;bridge.publish=s=>setRows(old=>[...old,s].slice(-100));return()=>{bridge.mounted=false;bridge.publish=null;};},[bridge]);
 const submit=e=>{e.preventDefault();if(!line.trim())return;const value=line;history.current.push(value);cursor.current=history.current.length;setLine('');setRows(old=>[...old,`BAF > ${value}`].slice(-100));bridge.queue.push(value);};
 return h('div',{style:{padding:24,background:theme.background,color:theme.text,fontFamily:'monospace',minHeight:'100%'}},h('h1',{style:{color:theme.accent}},`BAF Shell v${VERSION}`),h('p',null,'Reports from launched scripts appear in the game Terminal.'),h('div',{role:'log',style:{whiteSpace:'pre-wrap',minHeight:'30vh',maxHeight:'55vh',overflowY:'auto',padding:12,background:theme.panel}},...rows.map((r,i)=>h('div',{key:i,style:{padding:'3px 0',color:r.startsWith('BAF >')?theme.accent:r.startsWith('✔')?theme.success:r.startsWith('◷')?theme.warning:r.startsWith('✖')?theme.error:theme.text}},r)),h('div',{ref:bottom})),h('form',{onSubmit:submit,style:{display:'flex',gap:8,marginTop:12}},h('label',{htmlFor:'baf-shell-input'},'BAF >'),h('input',{id:'baf-shell-input',value:line,autoFocus:true,onChange:e=>setLine(e.target.value),onKeyDown:e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cursor.current=Math.max(0,Math.min(history.current.length,cursor.current+(e.key==='ArrowUp'?-1:1)));setLine(history.current[cursor.current]??'');}},style:{flex:1,background:theme.panel,color:theme.text,border:`1px solid ${theme.border}`,font:'inherit'}}),h('button',{type:'submit',style:{background:theme.accent,color:theme.background,border:0,borderRadius:4,padding:'8px 20px',font:'inherit',fontWeight:'bold'}},'Run')));
}
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('BAF Shell requires home');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return ns.tprint('BAF Shell already running');
 const bridge={mounted:false,publish:null,queue:[]};
 ns.ui.renderPage(React.createElement(Shell,{bridge}));
 for(let i=0;i<20&&!bridge.mounted;i++)await ns.sleep(100);
 while(bridge.mounted){
  const line=bridge.queue.shift();
  if(line!==undefined){const parsed=parseShell(line);if(!parsed)bridge.publish?.('Unsupported command or unsafe arguments. Type help.');
   else if(parsed.command==='help')bridge.publish?.('help, version, status, capabilities, programs, backdoor, darknet, ipvgo, update --check, rollback --list, dashboard, exit');
   else if(parsed.command==='version')bridge.publish?.('✔ BAF v'+VERSION);
   else if(parsed.command==='status'){const ps=ns.ps('home');bridge.publish?.('✔ Home processes: '+ps.length+' · Supervisor '+(ps.some(p=>p.filename.endsWith('Core/Supervisor/supervisor.js'))?'active':'not running'));for(const p of ps.filter(p=>p.filename.includes('Manager/')))bridge.publish?.('✔ '+p.filename+' · PID '+p.pid);}
   else if(parsed.command==='capabilities'){const c=collectCapabilities(ns);bridge.publish?.('BitNode '+c.currentNode);for(const [k,v] of Object.entries(c.flags))bridge.publish?.((v===true?'✔ AVAILABLE ':v===false?'◷ LOCKED ':'? UNKNOWN ')+k);}
   else if(parsed.command==='exit'){bridge.publish?.('Shell closed. Select Terminal from the game menu.');return;}
   else {const path='/Core/Commands/commands.js';const pid=ns.exec(path,'home',1,parsed.command,...parsed.args);bridge.publish?.(pid?`Dispatched PID ${pid}; see game Terminal for results.`:'Unable to launch command (RAM or duplicate process).');if(pid&&parsed.command==='dashboard')return;}
  }
  await ns.sleep(100);
 }
}
