import {singularityAccess} from '../../Core/Capabilities/access.js';
import {advancedAccess} from '../../Core/Capabilities/advanced-access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {spendingLimit} from '../../Core/Resources/spending.js';
import {PORT_PROGRAMS,TOR_COST} from '../../Core/Resources/program-priority.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const PATH='Manager/Programs/program-create.js';
// Game 3.0.2 create-able utility catalog. BitFlume and NUKE are not progression
// investment targets; DarkscapeNavigator has no create recipe.
export const CREATION_PROGRAMS=Object.freeze([...PORT_PROGRAMS,{id:'Formulas.exe',cost:5e9,level:1000},
 {id:'AutoLink.exe',cost:1e6,level:25},{id:'DeepscanV1.exe',cost:5e5,level:75},
 {id:'ServerProfiler.exe',cost:5e5,level:75},{id:'DeepscanV2.exe',cost:25e6,level:400}].map(Object.freeze));
export function creationCandidate(rows,level){
 if(!Number.isFinite(level)||level<0)return null;
 return rows.find(r=>!r.owned&&Number.isFinite(r.required)&&r.required<=level&&r.canBuy===false)??null;
}
export function creationIdle(work,bladeAccess,bladeMember=false,bladeAction=null){
 return work===null&&(bladeAccess===false||(bladeAccess===true&&(bladeMember===false||bladeAction===null||bladeAction?.type==='Idle')));
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once'||singularityAccess(ns)!==true)return;
 const allowed=()=>{
  const p=readState(ns,'system-profile'),ps=ns.ps('home');
  return p.status==='active'&&p.data?.enabled?.programs===true&&p.data?.enabled?.['program-create']===true&&
   ps.some(x=>x.filename.replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&x.args?.includes('--managed'))&&
   !ps.some(x=>x.pid!==ns.pid&&[PATH,'Manager/Programs/program-manager.js','Manager/Backdoor/backdoor-manager.js'].includes(x.filename.replace(/^\//,'')))&&
   !maintenanceActive(ps)&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 };
 if(!allowed())return;
 try{
  const s=ns.singularity,cfg=loadConfig(ns),idle=()=>{
   const work=s.getCurrentWork();if(work!==null)return false;
   const access=advancedAccess(ns,'bladeburner');if(access===false)return true;if(access!==true)return false;
   const member=ns.bladeburner.inBladeburner();return creationIdle(work,access,member,member?ns.bladeburner.getCurrentAction():null);
  };
  if(!idle())return;
  const available=spendingLimit(ns.getServerMoneyAvailable('home'),cfg),tor=ns.hasTorRouter();
  const rows=CREATION_PROGRAMS.filter(p=>!ns.fileExists(p.id,'home')).map(p=>{
   try{
    const quote=tor?s.getDarkwebProgramCost(p.id):p.cost+TOR_COST;
    return {...p,owned:false,required:s.getHackingLevelRequirementOfProgram(p.id),canBuy:Number.isFinite(quote)&&quote>0?quote<=available:null};
   }catch{return {...p,owned:false,required:null,canBuy:null};}
  });
  const next=creationCandidate(rows,ns.getHackingLevel());
  if(!next||!allowed()||!idle()||ns.fileExists(next.id,'home'))return;
  if(s.createProgram(next.id,false))ns.tprint('BAF PROGRAMS | Creating '+next.id+' for free; existing player work was idle');
  else ns.print('BAF PROGRAMS | Creation rejected: '+next.id);
 }catch(e){ns.print('BAF PROGRAMS | Creation unavailable: '+String(e));}
}
