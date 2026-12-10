import {capabilityInfo} from './control.js';
import {sameManagerEntry} from '../Resources/advanced-entrypoints.js';
import {REMOTE_ADVICE_BROKER} from '../Resources/module-placement.js';
import {MODULES} from '../Registry/modules.js';
const norm=s=>String(s).replace(/^\//,'');
export function moduleRows(processes,profile,caps,waiting=[],queue=[]){
 const queued=new Map(queue.map(q=>[q.id,q]));
 const running=new Set(processes.filter(p=>p.host==='home').map(p=>norm(p.filename)));
 const supervisor=processes.some(p=>p.host==='home'&&norm(p.filename)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'));
 return MODULES.map(m=>{const requirements=m.requires??[];let status;
 if([...running].some(p=>sameManagerEntry(p,m.script))||(m.id==='faction-advice'&&running.has(REMOTE_ADVICE_BROKER)))status='ACTIVE';
 else if(requirements.some(k=>caps?.flags?.[k]===false))status='LOCKED';
 else if(requirements.some(k=>caps?.flags?.[k]!==true))status='UNKNOWN';
 else if(m.kind==='manual')status='ON DEMAND';
 else if(profile?.status!=='active')status='NO PROFILE';
 else if(!['watchdog','telemetry'].includes(m.id)&&!profile.data?.enabled?.[m.id])status='DISABLED';
 else if(supervisor&&waiting.includes(m.id))status='WAITING RAM';
 else if(supervisor&&queued.has(m.id)&&['buyer','burst','fallback','player-work'].includes(queued.get(m.id).reason))status='QUEUED';
 else status=m.kind==='periodic'&&supervisor?'SCHEDULED':'NOT RUNNING';
 const unavailable=requirements.filter(k=>caps?.flags?.[k]!==true);
 const reason=status==='ACTIVE'&&m.id==='faction-advice'&&!running.has(m.script)&&running.has(REMOTE_ADVICE_BROKER)?'Remote advice broker; read-only snapshot':(status==='LOCKED'||status==='UNKNOWN')?unavailable.map(k=>`${k}: ${caps?.flags?.[k]===false?'LOCKED':'UNKNOWN'}; ${capabilityInfo[k]?.[1]??'verify API access'}`).join('; ') : status==='DISABLED'?'Disabled by saved profile':status==='ON DEMAND'?'Manual command; not automatically scheduled':status==='NO PROFILE'?'No active profile':status==='NOT RUNNING'?'Enabled; inspect Supervisor and RAM':status==='WAITING RAM'?'Supervisor deferred launch to preserve RAM reserve':status==='QUEUED'?({buyer:'Another investment pass has priority; due interval preserved',burst:'Periodic launch limit; due interval preserved',fallback:'Full manager recently launched; fallback not needed','player-work':'Another player-work manager active; due interval preserved'})[queued.get(m.id).reason]:'';
 const profileDisabled=m.kind!=='manual'&&profile?.status==='active'&&!profile.data?.enabled?.[m.id];
 return {...m,status,reason:reason+(profileDisabled&&['LOCKED','UNKNOWN'].includes(status)?' (also disabled in profile)':'')};});
}
export function groupProcesses(rows){const groups=new Map();for(const p of rows){const key=JSON.stringify([p.host,norm(p.filename)]);let g=groups.get(key);if(!g){g={host:p.host,filename:norm(p.filename),count:0,threads:0};groups.set(key,g);}g.count++;g.threads+=p.threads;}return [...groups.values()];}

// Shared read-only command catalog for admission, help and completion.
export const SHELL_COMMANDS=Object.freeze([
{"name":"help","args":[],"usage":"help [command]","description":"List commands, or show detailed help for one command."},
{"name":"version","args":[],"usage":"version","description":"Display the installed BAF version."},
{"name":"status","args":[],"usage":"status","description":"Show saved profile, network processes and managed service status."},
{"name":"health","args":[],"usage":"health","description":"Check Supervisor, conflicts, missing services and safety pause."},
{"name":"performance","args":[],"usage":"performance","description":"Show a sampled Cloud RAM and process report; not an income benchmark."},
{"name":"modules","args":[],"usage":"modules","description":"List managed and on-demand modules with eligibility reasons."},
{"name":"capabilities","args":[],"usage":"capabilities","description":"List API availability and unlock requirements."},
{"name":"programs","args":["--check"],"usage":"programs [--check]","description":"Preview program acquisition; requires Singularity access."},
{"name":"backdoor","args":["--check"],"usage":"backdoor [--check]","description":"Inspect backdoor eligibility without installing one."},
{"name":"darknet","args":["--check"],"usage":"darknet [--check]","description":"Inspect Darknet availability without attempting access."},
{"name":"ipvgo","args":["--check"],"usage":"ipvgo [--check]","description":"Inspect the current IPvGO board; no moves played."},
{"name":"progression","args":["--check"],"usage":"progression [--check]","description":"Report BitNode and Source-File progression; no reset."},
{"name":"infiltration","args":["--check"],"usage":"infiltration [--check]","description":"Inspect infiltration information; gameplay remains manual."},
{"name":"update","args":["--check"],"usage":"update [--check]","description":"Preview framework file changes; never applies an update from Shell."},
{"name":"rollback","args":["--list","--check"],"usage":"rollback [--list|--check]","description":"List recovery journals (default), or preview the latest rollback; no restore."},
{"name":"dashboard","args":[],"usage":"dashboard","description":"Return to the BAF Dashboard."},
{"name":"about","args":[],"usage":"about","description":"Show project information, version and developer links."},
{"name":"clear","args":[],"usage":"clear","description":"Clear only the current Shell output."},
{"name":"exit","args":[],"usage":"exit","description":"Close the Shell session."}
].map(c=>Object.freeze({...c,args:Object.freeze(c.args)})));

export function shellHelp(command){
 return command===undefined?SHELL_COMMANDS:SHELL_COMMANDS.filter(c=>c.name===command);
}
export function parseConsole(line){
 const [command,...args]=String(line).trim().split(/\s+/);
 const rule=SHELL_COMMANDS.find(c=>c.name===command);
 if(!rule||args.length>1)return null;
 if(command==='help')return args.length&&!SHELL_COMMANDS.some(c=>c.name===args[0])?null:{command,args};
 if(args.some(a=>!rule.args.includes(a)))return null;
 return {command,args:args.length?args:rule.args.slice(0,1)};
}

const PARAMETER_HELP=Object.freeze({
 help:{command:'Optional command name. Omit to list all supported Shell commands.'},
 programs:{'--check':'Preview program acquisition without buying or creating programs.'},
 backdoor:{'--check':'Preview eligible servers without installing a backdoor.'},
 darknet:{'--check':'Inspect Darknet without attempting access or collecting caches.'},
 ipvgo:{'--check':'Inspect the board without playing moves.'},
 progression:{'--check':'Show progression advice without changing BitNode.'},
 infiltration:{'--check':'Inspect locations and rewards without starting gameplay.'},
 update:{'--check':'Preview changes without modifying installed files.'},
 rollback:{'--list':'List available recovery journals without restoring files.','--check':'Preview the latest rollback without restoring files.'}
});
export function shellHelpDetails(command){
 return shellHelp(command).map(c=>({...c,title:c.name,parameters:Object.entries(PARAMETER_HELP[c.name]??{}).map(([name,description])=>({name,description,default:c.args[0]===name,label:name+(c.args[0]===name?' (default)':'')})),examples:c.name==='help'?['help','help rollback']:c.args.length?c.args.map(a=>c.name+' '+a):[c.name]}));
}
