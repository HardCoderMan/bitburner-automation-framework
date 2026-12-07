import {capabilityInfo} from './control.js';
import {MODULES} from '../Registry/modules.js';
const norm=s=>String(s).replace(/^\//,'');
export function moduleRows(processes,profile,caps){
 const running=new Set(processes.filter(p=>p.host==='home').map(p=>norm(p.filename)));
 const supervisor=processes.some(p=>p.host==='home'&&norm(p.filename)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'));
 return MODULES.map(m=>{const requirements=m.requires??[];let status;
 if(running.has(m.script))status='ACTIVE';
 else if(requirements.some(k=>caps?.flags?.[k]===false))status='LOCKED';
 else if(requirements.some(k=>caps?.flags?.[k]!==true))status='UNKNOWN';
 else if(m.kind==='manual')status='ON DEMAND';
 else if(profile?.status!=='active')status='NO PROFILE';
 else if(!profile.data?.enabled?.[m.id])status='DISABLED';
 else status=m.kind==='periodic'&&supervisor?'SCHEDULED':'NOT RUNNING';
 const unavailable=requirements.filter(k=>caps?.flags?.[k]!==true);
 const reason=(status==='LOCKED'||status==='UNKNOWN')?unavailable.map(k=>`${k}: ${caps?.flags?.[k]===false?'LOCKED':'UNKNOWN'}; ${capabilityInfo[k]?.[1]??'verify API access'}`).join('; ') : status==='DISABLED'?'Disabled by saved profile':status==='ON DEMAND'?'Manual command; not automatically scheduled':status==='NO PROFILE'?'No active profile':status==='NOT RUNNING'?'Enabled; inspect Supervisor and RAM':'';
 const profileDisabled=m.kind!=='manual'&&profile?.status==='active'&&!profile.data?.enabled?.[m.id];
 return {...m,status,reason:reason+(profileDisabled&&['LOCKED','UNKNOWN'].includes(status)?' (also disabled in profile)':'')};});
}
export function groupProcesses(rows){const groups=new Map();for(const p of rows){const key=JSON.stringify([p.host,norm(p.filename)]);let g=groups.get(key);if(!g){g={host:p.host,filename:norm(p.filename),count:0,threads:0};groups.set(key,g);}g.count++;g.threads+=p.threads;}return [...groups.values()];}
export function parseConsole(line){const [command,...args]=String(line).trim().split(/\s+/);const rules={help:[],version:[],status:[],capabilities:[],health:[],performance:[],modules:[],clear:[],dashboard:[],exit:[],programs:['--check'],backdoor:['--check'],darknet:['--check'],ipvgo:['--check'],progression:['--check'],infiltration:['--check'],update:['--check'],rollback:['--list','--check']};if(!Object.hasOwn(rules,command)||args.length>1||args.some(a=>!rules[command].includes(a)))return null;return {command,args:args.length?args:rules[command].slice(0,1)};}
