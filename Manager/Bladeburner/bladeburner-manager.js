import {playerWorkAvailable} from '../../Core/Resources/player-work.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export function bestAction(rows){return rows.filter(r=>Number.isFinite(r.count)&&r.count>=1&&Number.isFinite(r.low)&&r.low>=.9&&r.low<=1&&(r.high===undefined||Number.isFinite(r.high)&&r.high>=r.low&&r.high<=1)&&Number.isFinite(r.rep)&&r.rep>0&&r.time>0&&Number.isFinite(r.time)).sort((a,b)=>b.low*b.rep/b.time-a.low*a.rep/a.time)[0]??null;}
// Field Analysis is useful when uncertainty, rather than a known low
// success chance, prevents an otherwise available productive action.
export function needsFieldAnalysis(rows){
 return rows.some(r=>Number.isFinite(r.count)&&r.count>=1&&Number.isFinite(r.low)&&Number.isFinite(r.high)&&r.low>=0&&r.low<.9&&r.high>=.9&&r.high<=1&&r.high-r.low>=.1&&Number.isFinite(r.rep)&&r.rep>0&&Number.isFinite(r.time)&&r.time>0);
}
export function chooseSkill(rows,points){
 if(!Number.isFinite(points)||points<0)return null;
 const allowed=new Set(["Blade's Intuition",'Blade’s Intuition','Cloak','Short-Circuit','Digital Observer','Overclock']);
 return rows.filter(r=>allowed.has(r.name)&&Number.isFinite(r.cost)&&r.cost>0&&r.cost<=points).sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name))[0]??null;
}
const actionType=type=>({Contracts:'Contract',Operations:'Operation',BlackOps:'BlackOp','Black Operations':'BlackOp'}[type]??type);
export function sameBladeAction(a,b){
 if(a===null||b===null)return a===b;
 return typeof a?.type==='string'&&typeof b?.type==='string'&&actionType(a.type)===actionType(b.type)&&a.name===b.name&&(a.type==='Idle'||typeof a.name==='string');
}
export function startVerifiedBladeAction(b,before,type,name,permitted,eligible=()=>true){
 if(!permitted()||!eligible()||!sameBladeAction(before,b.getCurrentAction()))return false;
 const accepted=b.startAction(type,name),after=b.getCurrentAction();
 if(accepted===true&&sameBladeAction({type,name},after))return true;
 if(accepted===false&&sameBladeAction(before,after))return false;
 throw Error('Bladeburner action result unverified; stop pass');
}
export function investSkill(b,log,permitted=()=>true){
 const next=chooseSkill(b.getSkillNames().map(name=>({name,cost:b.getSkillUpgradeCost(name)})),b.getSkillPoints());
 if(!next)return false;
 const cost=b.getSkillUpgradeCost(next.name);
 if(!Number.isFinite(cost)||cost<=0||cost>b.getSkillPoints())return false;
 const level=b.getSkillLevel(next.name);
 if(!Number.isSafeInteger(level)||level<0||!permitted())return false;
 const accepted=b.upgradeSkill(next.name),after=b.getSkillLevel(next.name);
 if(accepted===true&&after===level+1){log.success('Upgraded '+next.name);return true;}
 if(accepted===false&&after===level)return false;
 throw Error('Bladeburner skill result unverified; stop pass');
}
// Never replace an in-flight operation or an unknown action with recovery.
export function bladeActionReplaceable(action,strategy=false){
 return action===null||action?.type==='Idle'||(action?.type==='General'&&['Hyperbolic Regeneration Chamber','Diplomacy',...(strategy?['Field Analysis']:[])].includes(action.name));
}
export function cityAction(chaos){return Number.isFinite(chaos)&&chaos>=50?'Diplomacy':null;}
export function blackOpReady({rank,requiredRank,stamina,max,hp,maxHp,low,count}){
 return [rank,requiredRank,stamina,max,hp,maxHp,low,count].every(Number.isFinite)&&requiredRank>=0&&rank>=requiredRank&&max>0&&stamina<=max&&stamina/max>=.99&&maxHp>0&&hp===maxHp&&low===1&&count===1;
}
export async function main(ns){const log=createLogger(ns,'BLADEBURNER',{output:'terminal'}),mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--recover','--manage','--blackop'].includes(mode))return log.warn('Usage: baf bladeburner [--check|--recover|--manage|--blackop]');try{if(!advancedReady(ns,'bladeburner',log,mode!=='--check'))return;const b=ns.bladeburner;if(!b.inBladeburner())return log.warn('Bladeburner membership required');const [stamina,max]=b.getStamina();log.info(`Rank ${b.getRank()} · stamina ${stamina.toFixed(1)}/${max.toFixed(1)}`);if(mode==='--check'||![stamina,max].every(Number.isFinite)||!(max>0)||stamina<0||stamina>max)return;
 const permitted=()=>{if(!advancedReady(ns,'bladeburner',log,true)||maintenanceActive(ns.ps('home')))return false;const access=singularityAccess(ns);if(access===false)return true;if(access!==true)return false;const s=ns.singularity;return playerWorkAvailable({work:s.getCurrentWork(),forBladeburner:true,simulacrum:s.getOwnedAugmentations(false).includes("The Blade's Simulacrum")});};
 const freshStamina=()=>{const [s,m]=b.getStamina();return Number.isFinite(s)&&Number.isFinite(m)&&m>0&&s>=0&&s<=m?s/m:null;};
 const current=b.getCurrentAction();if(/black/i.test(current?.type??''))return log.info('BlackOp preserved');const access=singularityAccess(ns);if(access===null)return log.warn('Player work access unknown; action deferred');if(access===true){const s=ns.singularity;if(!playerWorkAvailable({work:s.getCurrentWork(),forBladeburner:true,simulacrum:s.getOwnedAugmentations(false).includes("The Blade's Simulacrum")}))return log.warn('Existing player work preserved');}if(mode==='--blackop'){if(current!==null&&current?.type!=='Idle')return log.warn('Existing action preserved; stop it manually first');const op=b.getNextBlackOp();if(!op)return log.info('No remaining BlackOp');const hp=ns.getPlayer().hp;const [low]=b.getActionEstimatedSuccessChance('BlackOp',op.name);const count=b.getActionCountRemaining('BlackOp',op.name);if(!blackOpReady({rank:b.getRank(),requiredRank:op.rank,stamina,max,hp:hp.current,maxHp:hp.max,low,count}))return log.warn('BlackOp blocked: rank, full health/stamina or 100% lower success estimate required');if(startVerifiedBladeAction(b,current,'BlackOp',op.name,permitted,()=>{const next=b.getNextBlackOp(),[stamina,max]=b.getStamina(),hp=ns.getPlayer().hp,[low]=b.getActionEstimatedSuccessChance('BlackOp',op.name);return next?.name===op.name&&blackOpReady({rank:b.getRank(),requiredRank:next.rank,stamina,max,hp:hp.current,maxHp:hp.max,low,count:b.getActionCountRemaining('BlackOp',op.name)});}))log.success(`Started ${op.name}`);else log.warn('BlackOp start rejected');return;}if(stamina/max<.5){if(!bladeActionReplaceable(current,loadConfig(ns).automation.advancedStrategy))return log.info('Existing action preserved; recovery deferred');if(current?.name!=='Hyperbolic Regeneration Chamber'){if(startVerifiedBladeAction(b,current,'General','Hyperbolic Regeneration Chamber',permitted,()=>{const s=freshStamina();return s!==null&&s<.5;}))log.success('Recovery started');}return;}
 if(mode==='--recover')return log.info('Recovery not required');
 // Do not interrupt an operation or a BlackOp; resume only from idle or recovered state.
 const strategy=loadConfig(ns).automation.advancedStrategy;
 if(!bladeActionReplaceable(current,strategy)){if(['Contract','Contracts','Operation','Operations'].includes(current.type))investSkill(b,log,permitted);return log.info('Existing action preserved');}
 if(current?.name==='Diplomacy'&&(!strategy||!Number.isFinite(b.getCityChaos(b.getCity()))||b.getCityChaos(b.getCity())>=25))return log.info('Diplomacy preserved');
 if(current?.name==='Hyperbolic Regeneration Chamber'&&stamina/max<.9)return;
 if(strategy&&cityAction(b.getCityChaos(b.getCity()))){if(current?.name!=='Diplomacy'&&startVerifiedBladeAction(b,current,'General','Diplomacy',permitted,()=>loadConfig(ns).automation.advancedStrategy&&Boolean(cityAction(b.getCityChaos(b.getCity())))))log.success('Diplomacy started to reduce city chaos');return;}
 const rows=[];for(const [type,names] of [['Contract',b.getContractNames()],['Operation',b.getOperationNames()]])for(const name of names){const [low,high]=b.getActionEstimatedSuccessChance(type,name);rows.push({type,name,low,high,count:b.getActionCountRemaining(type,name),time:b.getActionTime(type,name),rep:b.getActionRepGain(type,name)});}
 const action=bestAction(rows);
 if(action){const [low,high]=b.getActionEstimatedSuccessChance(action.type,action.name);const fresh={...action,low,high,count:b.getActionCountRemaining(action.type,action.name),time:b.getActionTime(action.type,action.name),rep:b.getActionRepGain(action.type,action.name)};if(!bestAction([fresh])||!bladeActionReplaceable(b.getCurrentAction(),strategy))return log.warn('Action eligibility changed; deferred');if(startVerifiedBladeAction(b,current,action.type,action.name,permitted,()=>{const s=freshStamina(),[low,high]=b.getActionEstimatedSuccessChance(action.type,action.name);return s!==null&&s>=(current?.name==='Hyperbolic Regeneration Chamber'?.9:.5)&&Boolean(bestAction([{...action,low,high,count:b.getActionCountRemaining(action.type,action.name),time:b.getActionTime(action.type,action.name),rep:b.getActionRepGain(action.type,action.name)}]));}))log.success(`Started ${action.name}`);else log.warn('Productive action rejected');}
 else if(strategy&&needsFieldAnalysis(rows)){
  if(current?.name==='Field Analysis')log.info('Field Analysis continuing; success estimates remain uncertain');
  else if(startVerifiedBladeAction(b,current,'General','Field Analysis',permitted,()=>loadConfig(ns).automation.advancedStrategy&&needsFieldAnalysis(rows.map(r=>{const [low,high]=b.getActionEstimatedSuccessChance(r.type,r.name);return {...r,low,high,count:b.getActionCountRemaining(r.type,r.name)};}))))log.success('Field Analysis started to refine success estimates');
  else log.warn('Field Analysis rejected');
 }else log.info('No safe productive action selected');
 investSkill(b,log,permitted);
 }catch(e){log.warn(String(e));}}
