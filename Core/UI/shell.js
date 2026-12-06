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
 React.useEffect(()=>{bridge.mounted=true;bridge.publish=s=>setRows(old=>[...old,s].slice(-100));return()=>{bridge.mounted=false;bridge.publish=null;};},[bridge]);
 const submit=e=>{e.preventDefault();if(!line.trim())return;const value=line;setLine('');setRows(old=>[...old,`BAF > ${value}`].slice(-100));bridge.queue.push(value);};
 return h('div',{style:{padding:24,background:theme.background,color:theme.text,fontFamily:'monospace',minHeight:'100%'}},h('h1',{style:{color:theme.accent}},`BAF Shell v${VERSION}`),h('p',null,'Reports from launched scripts appear in the game Terminal.'),h('div',{role:'log',style:{whiteSpace:'pre-wrap',maxHeight:'55vh',overflowY:'auto',padding:12,background:theme.panel}},rows.join('\n')),h('form',{onSubmit:submit,style:{display:'flex',gap:8,marginTop:12}},h('label',{htmlFor:'baf-shell-input'},'BAF >'),h('input',{id:'baf-shell-input',value:line,onChange:e=>setLine(e.target.value),style:{flex:1,background:theme.panel,color:theme.text,border:`1px solid ${theme.border}`,font:'inherit'}}),h('button',{type:'submit'},'Run')));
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
   else if(parsed.command==='exit'){bridge.publish?.('Shell closed. Select Terminal from the game menu.');return;}
   else {const path='/Core/Commands/commands.js';const pid=ns.exec(path,'home',1,parsed.command,...parsed.args);bridge.publish?.(pid?`Dispatched PID ${pid}; see game Terminal for results.`:'Unable to launch command (RAM or duplicate process).');if(pid&&parsed.command==='dashboard')return;}
  }
  await ns.sleep(100);
 }
}
