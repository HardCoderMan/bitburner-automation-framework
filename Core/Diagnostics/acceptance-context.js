import {advancedEntry,sameManagerEntry} from '../Resources/advanced-entrypoints.js';
import {moduleFallback} from '../Resources/module-placement.js';
// A capability or process sample never certifies a module's live strategy.
export function acceptanceModules(modules,profile,caps,rows,processes,free,waiting=[],advanced=false){
 const files=new Map(rows.map(r=>[r.path.replace(/^\//,''),r]));
 return modules.map(m=>{
  const requirements=(m.requires??[]).map(key=>({key,access:caps.flags?.[key]===true?'AVAILABLE':caps.flags?.[key]===false?'LOCKED':'UNKNOWN'}));
  const selected=advanced?m.script:advancedEntry(m.script,m.args),file=files.get(selected),ram=file?.present&&Number.isFinite(file.ram)&&file.ram>0?file.ram:null;
  const enabled=m.kind==='manual'?null:profile.status==='active'&&['watchdog','telemetry'].includes(m.id)?true:profile.status==='active'&&typeof profile.data?.enabled?.[m.id]==='boolean'?profile.data.enabled[m.id]:null;
  const running=processes.filter(p=>p.host==='home'&&sameManagerEntry(p.filename,m.script)).length;
  const broker=moduleFallback(m),fallbackRunning=broker?processes.filter(p=>p.host==='home'&&String(p.filename).replace(/^\//,'')===broker&&p.args?.length===1&&p.args[0]==='--once').length:0;
  const readiness=ram===null?'INVALID_ENTRY':requirements.some(r=>r.access==='LOCKED')?'LOCKED':requirements.some(r=>r.access==='UNKNOWN')?'UNKNOWN':running>0||fallbackRunning>0?'RUNNING':enabled===false?'DISABLED':waiting.includes(m.id)?'WAITING_RAM':!Number.isFinite(free)||free<ram?'INSUFFICIENT_FREE_RAM':m.kind==='manual'?'ON_DEMAND':enabled===null?'PROFILE_UNKNOWN':'ELIGIBLE';
  return {id:m.id,kind:m.kind,enabled,requirements,ram,...(selected!==m.script?{entry:selected,fullRam:files.get(m.script)?.ram??null}:{}),running:running+fallbackRunning,...(fallbackRunning?{placement:'REMOTE_BROKER'}:{}),readiness,liveAcceptance:'NOT_TESTED_BY_SNAPSHOT'};
 });
}
export function acceptanceEpoch(caps){
 const e={currentNode:caps?.currentNode,lastNodeReset:caps?.lastNodeReset,lastAugReset:caps?.lastAugReset};
 return Number.isSafeInteger(e.currentNode)&&e.currentNode>0&&[e.lastNodeReset,e.lastAugReset].every(n=>Number.isFinite(n)&&n>=0)&&e.lastAugReset>=e.lastNodeReset?e:null;
}
export function sameAcceptanceEpoch(a,b){
 const x=acceptanceEpoch(a),y=acceptanceEpoch(b);
 return !!x&&!!y&&x.currentNode===y.currentNode&&x.lastNodeReset===y.lastNodeReset&&x.lastAugReset===y.lastAugReset;
}
export function startupCapacity(rows,max){
 const files=new Map(rows.map(r=>[r.path.replace(/^\//,''),r]));
 const ram=p=>{const r=files.get(p);return r?.present&&Number.isFinite(r.ram)&&r.ram>0?r.ram:null;};
 const bootstrap=ram('Core/Bootstrap/bootstrap.js'),supervisor=ram('Core/Supervisor/supervisor.js'),scheduler=ram('Manager/Hacking/scheduler.js'),root=ram('Manager/Root/root-manager.js'),system=ram('Core/Supervisor/system.js'),cli=ram('Core/Commands/commands.js'),health=ram('Core/Diagnostics/health.js');
 const costs=[supervisor,scheduler,root,system,cli,health];
 // Static minimum estimates only; do not assert that startup fits or succeeds.
 const controlMinimum=costs.every(v=>v!==null)?supervisor+scheduler+root+Math.max(system,cli,health):null;
 return {bootstrap,supervisor,scheduler,root,system,cli,health,controlMinimum,bootstrapFits8Gb:bootstrap===null?null:bootstrap<=8,controlMinimumFitsHome:controlMinimum===null||!Number.isFinite(max)?null:controlMinimum<=max,liveFreshStart:'NOT_TESTED'};
}
